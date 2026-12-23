// Kiểm tra không cần trình duyệt: node native/test.mjs [số hạt giống] [dt]
import { build } from 'esbuild'; import { fileURLToPath } from 'node:url'; import { dirname, join, resolve } from 'node:path'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = await build({ entryPoints: [join(root, 'src/sim.js')], bundle: true, format: 'esm', outfile: join(mkdtempSync(join(tmpdir(), 'vobao-')), 'sim.mjs'), metafile: true, target: 'es2022', loader: { '.wasm': 'binary' }, platform: 'node' });
const { createSim } = await import(resolve(Object.keys(out.metafile.outputs)[0]));
const SEEDS = +(process.argv[2] || 200), DT = +(process.argv[3] || 1 / 60); let fails = 0;
const fail = (m) => { if (fails++ < 25) console.log('  FAIL', m); };
const rng = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());

// Người chơi giả lập: skill = {sd gõ nhịp, tỉ lệ bỏ nhịp, theo gió, bứt tốc, nhảy, trễ phản xạ}
const BOTS = {
  idle: { tap: 0, gust: 0, burst: 0, jump: 0, think: .5 },
  average: { tap: 1, sd: .085, skip: .12, gust: .6, burst: 1, jump: .8, think: .45 },
  perfect: { tap: 1, sd: .015, skip: 0, gust: 1, burst: 2, jump: 1, think: .15 },
};
function bot(cfg, seed) {
  const r = rng(seed * 7919 + 13), inp = { steer: 0, burst: false, tap: false, jump: false }; let target = null, tk = 0, lastB = -1, plan = null, useGust = true, seg = -1, jumpPlan = new Map();
  return (sim, dt) => {
    const p = sim.player; inp.tap = inp.jump = false; if (p.state !== 'race') { inp.steer = 0; inp.burst = false; return inp; }
    if ((tk -= dt) < 0) {
      tk = cfg.think * (.7 + .6 * r()); const k = Math.min(19, Math.max(0, Math.floor((p.s + p.speed * 1.1) / 100))); if (k !== seg) { seg = k; useGust = r() < cfg.gust; }
      let best = 1e9; if (target === null) target = p.d;
      for (let d = -9.6; d <= 9.6; d += .6) {
        let c = .06 * Math.abs(d - p.d) + .05 * Math.abs(d - target); if (useGust && cfg.gust) c -= 1.6 * Math.max(0, 1 - Math.max(0, Math.abs(d - sim.gusts[k].d) - 1.2));
        for (const o of sim.obstacles) { const x = o.s - p.s; if (x > 0 && x < 45 && Math.abs(d - o.d) < o.hw + .7) c += o.type === 'puddle' ? 2 : cfg.jump ? .1 : 4; }
        for (const h of sim.horses) { if (h === p) continue; const x = h.s - p.s; if (x > -2.5 && x < 13 && Math.abs(d - h.d) < 1.3 && h.speed < p.speed + 1) c += x > 3 ? 1.6 * (1 - x / 16) - (cfg.burst > 1 && p.ember < .7 ? .6 : 0) : 1.5; }
        if (c < best) { best = c; target = d; }
      }
    }
    inp.steer = Math.max(-1, Math.min(1, (target - p.d) * .5));
    if (cfg.tap && sim.beat.active) {
      const B = p.strides / 2; if (plan === null || B > plan + 1.5) plan = Math.ceil(B) + (cfg.sd * gauss(r)) / sim.beat.period;
      if (B >= plan) { inp.tap = r() >= cfg.skip; const n = Math.round(B) + 1; plan = n + cfg.sd * gauss(r) / sim.beat.period; if (plan < B + .15) plan = B + .15; }
    }
    if (cfg.jump) for (const o of sim.obstacles) { const x = o.s - p.s; if (o.type !== 'hurdle' || x < 0 || x > 30 || Math.abs(p.d - o.d) > o.hw + .5) continue; if (!jumpPlan.has(o.i)) jumpPlan.set(o.i, r() < cfg.jump ? .375 + (1 - cfg.jump) * .3 * gauss(r) : -1); if (x < p.speed * jumpPlan.get(o.i)) inp.jump = true; }
    const dist = [500, 1000, 1500, 2000][sim.gate] - p.s;
    if (cfg.burst === 1) inp.burst = p.ember > (inp.burst ? .15 : .75) && p.s > 60 || dist < 150 && p.ember > .1;
    if (cfg.burst === 2) inp.burst = sim.gate < 3 ? (p.ember > (inp.burst ? .5 : .9) && p.s > 20 || dist < 200 && p.rank > sim.gatePass - 2 && p.ember > .05) : p.ember > (inp.burst ? .7 : .95) || dist < 30 + p.ember / .16 * 19;
    return inp;
  };
}
function race(sim, seed, kind) {
  sim.reset(seed); sim.autopilot(kind === 'autopilot'); const b = kind === 'chaos' ? chaos(seed) : BOTS[kind] ? bot(BOTS[kind], seed) : () => null, st = { spread: [], ov: {}, ev: {}, maxOv: 0, minStorm: 1e9, maxStorm: 0, maxV: 0, jerk: 0, lat: 0 }; const last = sim.horses.map((h) => ({ s: h.s, d: h.d, vd: 0, v: 0 }));
  for (let i = 0; i < 30; i++) sim.step(DT, null); if (sim.time !== 0 || sim.horses.some((h) => h.s !== 0)) fail('di chuyển trước go()');
  sim.go(); let t = 0, prevStorm = -1e9, bounced = 0;
  let tail = 8; while ((!sim.allDone || (tail -= DT) > 0) && t < 200) {
    sim.step(DT, b(sim, DT)); t += DT; for (const e of sim.drain()) { st.ev[e.type] = (st.ev[e.type] || 0) + 1; if (e.type === 'FINISH') (st.fin ||= []).push(e); if (e.type === 'PLAYER_OUT') st.out = e.gate; if (e.type === 'GATE_SHUT') { (st.shut ||= []).push(t); const n = sim.horses.filter((h) => h.state !== 'out').length; if (n !== e.pass) fail(`seed ${seed}: qua cổng ${e.gate} còn ${n}`); } }
    const R = sim.horses.filter((h) => h.state === 'race');
    for (const h of sim.horses) { const l = last[h.i]; for (const k of ['s', 'd', 'h', 'speed', 'vd', 'stride', 'ember']) if (!Number.isFinite(h[k])) { fail(`${kind} ${seed}: ${k} NaN`); return st; }
      if (Math.abs(h.d) > 10.4001) fail(`${kind} ${seed}: |d|=${h.d}`); if (h.s < l.s - 1e-9 || h.s - l.s > 24 * DT) fail(`${kind} ${seed}: nhảy s ${h.s - l.s}`); if (Math.abs(h.d - l.d) > 7 * DT + .002) fail(`${kind} ${seed}: nhảy d ${(h.d - l.d) / DT} m/s ngựa ${h.i} s=${h.s | 0}`);
      if (Math.sign(h.vd) !== Math.sign(l.vd) && Math.abs(h.vd - l.vd) > .25) bounced++; st.maxV = Math.max(st.maxV, h.speed); if (h.s > 2030) fail('quá 2030'); l.s = h.s; l.d = h.d; l.vd = h.vd; l.v = h.speed; }
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const a = sim.horses[i], c = sim.horses[j], x = (a.s - c.s) / 2.6, key = i * 12 + j; if (Math.abs(x) < 1) { const pen = .9 * Math.sqrt(1 - x * x) - Math.abs(a.d - c.d); if (pen > .35) { st.ov[key] = (st.ov[key] || 0) + DT; st.maxOv = Math.max(st.maxOv, st.ov[key]); if (st.ov[key] > .35 && st.ov[key] - DT <= .35) fail(`${kind} ${seed}: ${i}/${j} (${a.state}/${c.state}) chồng ${pen.toFixed(2)} m s=${a.s | 0}`); continue; } } if (st.ov[key]) st.ov[key] = 0; }
    if (R.length > 2 && t > 12) { const s = R.map((h) => h.s); if (R.length >= 6 && t > 20) st.spread.push(Math.max(...s) - Math.min(...s)); const g = Math.min(...s) - sim.stormS; st.minStorm = Math.min(st.minStorm, g); st.maxStorm = Math.max(st.maxStorm, g); }
    if (sim.stormS < prevStorm) fail('bão lùi'); prevStorm = sim.stormS;
  }
  if (!sim.allDone) fail(`${kind} ${seed}: không kết thúc`); if (sim.horses.some((h) => h.speed > .3)) fail(`${kind} ${seed}: chưa dừng hẳn sau 8 s`); if (sim.finished !== true) fail('finished sai');
  st.place = sim.player.place; st.time = sim.player.finishTime; st.win = st.fin?.[0]?.time; st.margin = st.fin?.length > 1 ? st.fin[1].time - st.fin[0].time : 0; st.bounced = bounced; return st;
}
const sim = await createSim(1), pct = (x, n) => (100 * x / n).toFixed(0).padStart(3) + '%', q = (a, f) => { a = [...a].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, a.length * f | 0)] : NaN; };
if (process.env.TUNE) process.env.TUNE.split(',').forEach((v, i) => v !== '' && sim._tune(i, +v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
{ race(sim, 5, 'average'); const a = structuredClone(sim.horses); race(sim, 5, 'average'); if (!same(a, sim.horses)) fail('không tất định'); }
for (let s = 1; s <= SEEDS; s++) { sim.reset(s); let prev = 0, g0 = null; for (const o of sim.obstacles) { if (o.s < 150 || o.s > 1900 || (o.s > 905 && o.s < 1015) || [500, 1000, 1500].some((g) => Math.abs(g - o.s) < 40)) fail(`rào sai chỗ ${o.s}`); if (o.s - prev < 44) fail('rào quá gần'); prev = o.s; } if (sim.obstacles.length !== 14) fail('số rào'); for (const g of sim.gusts) { if (g0 !== null && Math.abs(g.d - g0) > 9) fail('làn gió xa'); g0 = g.d; } }
// bấm loạn: vẫn phải giữ mọi bất biến
BOTS.chaos = { chaos: 1 }; const chaos = (seed) => { const r = rng(seed); let steer = 0, burst = false; return () => { if (r() < .04) steer = [-1, 1, 0, 3][r() * 4 | 0]; if (r() < .02) burst = !burst; return { steer, burst, tap: r() < .1, jump: r() < .03 }; }; };
const T = {};
for (const kind of ['idle', 'average', 'perfect', 'autopilot', 'chaos']) {
  const R = []; const t0 = performance.now(); for (let s = 1; s <= SEEDS; s++) R.push(race(sim, s, kind)); const n = R.length, c = (f) => R.filter(f).length, avg = (f) => (R.reduce((a, x) => a + (f(x) || 0), 0) / n).toFixed(1);
  const done = R.filter((x) => x.place <= 3); T[kind] = { win: c((x) => x.place === 1) / n, top3: done.length / n, g1: c((x) => x.out === 0) / n };
  console.log(`${kind.padEnd(9)} loại cổng1/2/3 ${pct(c((x) => x.out === 0), n)}${pct(c((x) => x.out === 1), n)}${pct(c((x) => x.out === 2), n)} | top3 ${pct(done.length, n)} thắng ${pct(c((x) => x.place === 1), n)} | giờ người chơi ${q(done.map((x) => x.time), .1)?.toFixed(1)}..${q(done.map((x) => x.time), .9)?.toFixed(1)} s, con nhất ${q(R.map((x) => x.win), .5).toFixed(1)} | cách nhì ${q(R.map((x) => x.margin), .5).toFixed(2)} s | đoàn dài (>=6 con) p50 ${q(R.flatMap((x) => x.spread.filter((_, i) => i % 30 === 0)), .5).toFixed(0)} p95 ${q(R.flatMap((x) => x.spread.filter((_, i) => i % 30 === 0)), .95).toFixed(0)} max ${Math.max(...R.map((x) => q(x.spread, 1))).toFixed(0)} m`);
  console.log(`          bão sau con chót ${Math.min(...R.map((x) => x.minStorm)).toFixed(0)}..${Math.max(...R.map((x) => x.maxStorm)).toFixed(0)} m | vmax ${Math.max(...R.map((x) => x.maxV)).toFixed(1)} | vấp ${avg((x) => x.ev.STUMBLE)} nhảy sạch ${avg((x) => x.ev.CLEAN_JUMP)} vũng ${avg((x) => x.ev.SPLASH)} vượt ${avg((x) => x.ev.OVERTAKE)} gió ${avg((x) => x.ev.GUST_IN)} núp ${avg((x) => x.ev.DRAFT_IN)} nhịp ${avg((x) => x.ev.BEAT_PERFECT)}/${avg((x) => x.ev.BEAT_GOOD)}/${avg((x) => x.ev.BEAT_MISS)} | giật ngang ${avg((x) => x.bounced)} | chồng lâu nhất ${Math.max(...R.map((x) => x.maxOv)).toFixed(2)} s | ${((performance.now() - t0) / n).toFixed(0)} ms/cuộc`);
}
if (SEEDS >= 100) { const ok = (c, m) => { if (!c) fail('cân bằng: ' + m); }; ok(T.idle.top3 < .15 && T.idle.g1 < .4, 'idle'); ok(T.average.win >= .3 && T.average.win <= .55 && T.average.top3 > .55, 'average'); ok(T.perfect.win >= .7 && T.perfect.win < .97, 'perfect'); }
console.log(fails ? `HỎNG ${fails} lỗi` : 'ĐẠT'); process.exit(fails ? 1 : 0);
