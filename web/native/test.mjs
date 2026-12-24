// Kiểm tra lõi vật lý không cần trình duyệt: node native/test.mjs [số cuộc đua mỗi kiểu thời tiết]
import fs from 'fs'; import esbuild from 'esbuild';
const r = await esbuild.build({ entryPoints: ['src/sim.js'], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'node', loader: { '.wasm': 'binary' } }); fs.writeFileSync('/tmp/_sim.mjs', r.outputFiles[0].text);
const { createSim, PERSONAS } = await import('/tmp/_sim.mjs?' + Date.now()), sim = await createSim(1), N = +process.argv[2] || 60; let bad = 0; const ck = (c, m) => { if (!c) { bad++; if (bad < 20) console.log('  HỎNG', m); } };
const W = { 'nắng khô': { wet: 0, wind: 4, cross: 0, storm: true }, 'mưa': { wet: .8, wind: 1, cross: 3, storm: false }, 'giông': { wet: .6, wind: 7, cross: -4, storm: true }, 'ngược gió': { wet: 0, wind: -9, cross: 0, storm: false } };
for (const [name, env] of Object.entries(W)) {
  const win = Array(12).fill(0), pw = Array(12).fill(0), T = [], G = [], ev = {}; let leads = 0, vmax = 0, minGap = 9, stam = [], jumpOk = 0, worst = 0;
  for (let q = 0; q < N; q++) {
    sim.reset(q * 7 + 11); sim.env(env); sim.go(); const fin = []; let n = 0; const prev = sim.horses.map((h) => h.s);
    while (!sim.allDone && n++ < 60 * 400) { sim.step(1 / 60); for (const e of sim.drain()) { ev[e.type] = (ev[e.type] || 0) + 1; if (e.type === 'LEAD') leads++; if (e.type === 'FINISH') fin.push(e); }
      sim.horses.forEach((h, i) => { ck(Number.isFinite(h.s + h.d + h.speed), 'số hỏng'); ck(h.s >= prev[i] - 1e-6, `con ${i} chạy lùi`); ck(Math.abs(h.d) <= 10.41, 'ra khỏi đường'); prev[i] = h.s; vmax = Math.max(vmax, h.speed); if (sim.horses[i].state === 'race') worst = Math.max(worst, h.h); });
      if (n % 30 === 0) for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const a = sim.horses[i], b = sim.horses[j]; if (a.s > 60 && Math.abs(a.s - b.s) < 1.6) minGap = Math.min(minGap, Math.abs(a.d - b.d)); if (env.storm && sim.horses[i].state === 'race') ck(sim.stormS < sim.horses[i].s, 'bão nuốt ngựa'); } }
    ck(fin.length === 12, `chỉ ${fin.length} con về đích`); ck(fin.every((e, i) => e.place === i + 1 && (!i || e.time >= fin[i - 1].time - 1e-9)), 'sai thứ tự về đích'); for (let k = 0; k < 900; k++) sim.step(1 / 60); ck(sim.horses.every((h) => h.speed < .1 && h.s < 2041), 'chưa dừng sau vạch'); sim.drain();
    win[fin[0].horse]++; pw[sim.horses[fin[0].horse].persona]++; T.push(fin[0].time); G.push(fin[11].time - fin[0].time); stam.push(sim.horses.reduce((a, h) => a + h.stamina, 0) / 12);
  }
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length; console.log(`\n${name}: ${N} cuộc, nhất ${avg(T).toFixed(1)} s (${Math.min(...T).toFixed(1)}..${Math.max(...T).toFixed(1)}), chênh đầu-cuối ${avg(G).toFixed(1)} s, tốc độ cao nhất ${(vmax * 3.6).toFixed(1)} km/h, đổi ngôi đầu ${(leads / N).toFixed(1)} lần/cuộc, sức còn ${avg(stam).toFixed(2)}, khe hẹp nhất ${minGap.toFixed(2)} m`);
  console.log('  thắng theo con', win.join(' '), '| theo nết', pw.join(' ')); console.log('  sự kiện mỗi cuộc', Object.entries(ev).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(', '));
}
{ const run = () => { sim.reset(5); sim.env(W['giông']); sim.go(); for (let i = 0; i < 3000; i++) sim.step(1 / 60); sim.drain(); return sim.horses.map((h) => h.s).join(); }; ck(run() === run(), 'không tất định'); }
console.log(bad ? `\n${bad} lỗi` : '\nĐạt hết'); process.exit(bad ? 1 : 0);
