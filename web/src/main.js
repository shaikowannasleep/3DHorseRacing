// VÓ BÃO — ngựa tự đua, người chơi là khán giả: chọn con để theo, góc máy, thời tiết, tốc độ và đồ trang trí.
import { createWorld, ROSTER, WEATHERS, WINDS, HOURS } from './world.js';
import { createUI, store, RATES } from './ui.js';
import { createCameras, VIEWS } from './cameras.js';
import { createAudio, renderIntroScore } from './audio.js';
import { createDirector, CUES, DURATION } from './director.js';
import { CATALOG, wearDefault } from './decor.js';
import { COATS, SILKS } from './horse.js';
import { createStudio, startRecorder, saveFile, ANGLES, POSES, RATIOS } from './studio.js';
import { PERSONAS } from './sim.js';
import { frame, toWorld, MAPS } from './course.js';

const Q = new URLSearchParams(location.search), MANUAL = Q.has('manual'), FILM = Q.has('film');
const audio = createAudio(), $ = (id) => document.getElementById(id), mobile = matchMedia('(pointer:coarse)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const SKINS = [0, '#f2efe6', '#e3cfa6', '#c98d4b', '#8a4b22', '#4a2a18', '#1a1618', '#8f959c', '#f3a6c0', '#e0353f', '#f08a24', '#e9c832', '#4fae54', '#2a8fd0', '#5b46c9', '#28d3c4'];
const hex = (h) => '#' + h.toString(16).padStart(6, '0'), pairs = (o) => Object.entries(o).map(([k, v]) => [k, v.name ?? v[0]]), parse = (k, d) => { try { return JSON.parse(store.get(k, '')) ?? d; } catch { return d; } };
let studio, ratio = 'wide', shotFile = null, W, cams, mode = 'load', seed = 3 + (Date.now() % 9973), count = 0, auto = true, scale = 1, stopScore = null, introT = 0, lastCount = -1, director, slow = 1, rate = 1, rateWas = 1, fin = '', finT = 0, titleCut = 0, titleShot = -1, titleTo = 8;
let fav = clamp(+store.get('fav', 0) || 0, 0, 11), wins = parse('wins', []), looks = parse('looks', {}); let homeMap = MAPS[store.get('map', '')] ? store.get('map', '') : 'valley'; const env = { weather: 'storm', wind: 'tail', hour: 'dusk', ...parse('env', {}) };

const ui = createUI({ roster: ROSTER, maps: pairs(MAPS), weathers: pairs(WEATHERS), winds: pairs(WINDS), hours: pairs(HOURS), views: VIEWS, catalog: CATALOG, angles: [...Object.entries(ANGLES).map(([k, v]) => [k, v.n]), ['spin', 'Tự xoay']], poses: pairs(POSES), ratios: pairs(RATIOS), skins: SKINS, swatches: SILKS.map((s) => [hex(s.a), hex(s.b)]) }, {
  start: () => { audio.unlock(); race(); }, restart: () => race(), title: () => title(), stable: () => stable(), intro: () => playIntro(), skipIntro: () => endIntro(),
  pause: () => { if (mode === 'race') { mode = 'pause'; audio.pause(true); } }, resume: () => { if (mode === 'pause') { mode = 'race'; audio.pause(false); last = performance.now(); } },
  closeup: (k) => studio?.on && studio.angle(k), photo: () => photo(), record: () => record(), save: () => shotFile && saveFile(shotFile.blob, shotFile.name).then(() => ui.shot(null, 'Đã lưu.'), () => ui.shot(null, 'Chưa lưu được. Hãy bấm lại và đồng ý tải về.')),mute: (b) => audio.mute(b), quality: (q) => setQuality(q), tick: (k) => audio.tick(k), pick, follow, drag: (x, y) => { if (mode === 'stable') studio.drag(x, y); else cams.drag(x, y); },
  zoom: (k) => { if (mode === 'stable') studio.zoom(k); else cams.zoom(k); },
  random: () => dress({ ...Object.fromEntries(CATALOG.map(([k, , l]) => [k, Math.random() * l.length | 0])), mask: Math.random() < .8 ? 0 : 1 + (Math.random() * 2 | 0), skin: Math.random() < .6 ? 0 : SKINS[1 + Math.random() * (SKINS.length - 1) | 0], ht: .7 + Math.random(), hm: .7 + Math.random(), sw: Math.random() * SILKS.length | 0 }), plain: () => { delete looks[fav]; dress(); }, swatch: (i) => dress({ sw: i }),
});

// ---------- lựa chọn của người xem
function pick(k, v) {
  if (k === 'map') return changeMap(v);
  if (k in env) { env[k] = v; store.set('env', JSON.stringify(env)); ui.mark(k, v); W.setEnv({ [k]: v }); }
  else if (k === 'view') { cams.set(v); ui.mark('view', v); }
  else if (k === 'rate') { const L = RATES.map((r) => +r[0]); setRate(v === 'toggle' ? (rate ? 0 : rateWas || 1) : v === 'up' || v === 'down' ? L[clamp(L.indexOf(rate) + (v === 'up' ? 1 : -1), 0, L.length - 1)] : +v); }
  else if (k === 'st-view') { studio.angle(v); ui.mark(k, v); } else if (k === 'st-pose') { studio.setPose(v); ui.mark(k, v); } else if (k === 'st-ratio') { ratio = v; ui.mark(k, v); }
  else if (k.startsWith('w-')) dress({ [k.slice(2)]: String(v)[0] === '#' ? v : +v });
}
/** Đổi bản đồ: dựng lại cảnh sau màn hình chờ rồi trở về đúng chỗ đang xem. */
async function changeMap(id, keep) {
  if (!MAPS[id] || mode === 'load' || W.map === id) return; const back = mode; mode = 'load'; stopScore?.(); stopScore = null; ui.loading(.03, `Đang dựng ${MAPS[id].name.toLowerCase()}: ${MAPS[id].note}.`); await new Promise((r) => setTimeout(r, 60));
  await W.setMap(id, (p) => ui.loading(p)); if (!keep) { homeMap = id; store.set('map', id); } ui.mark('map', id); W.setup(seed); W.setEnv(env, true); ui.loading(1); if (keep) mode = 'wait'; else if (back === 'race' || back === 'pause') race(); else title(); last = performance.now();
}
function setRate(r) { if (rate) rateWas = rate; rate = r; ui.mark('rate', r); }
function follow(i) { fav = i; store.set('fav', i); W.sim.follow(i); ui.follow(i, PERSONAS[W.sim.horses[i].persona]); if (mode === 'stable') dress(null); }

// ---------- trang trí: mỗi con nhớ bộ đồ riêng
const wearOf = (i) => { const o = looks[i] || {}, s = SILKS[o.sw ?? i]; return { ...wearDefault(i, SILKS[i]), ...o, a: s.a, b: s.b, c: s.c }; };
function dress(o) { if (o) { looks[fav] = { ...looks[fav], ...o }; } if (o !== null) store.set('looks', JSON.stringify(looks)); const w = wearOf(fav); if (o !== null) W.horses.wear(fav, w); ui.stable(fav, w, wins[fav] ? `Đã thắng ${wins[fav]} cuộc` : COATS[fav].desc || 'Chưa thắng cuộc nào', looks[fav]?.sw ?? fav); }
function stable() {
  mode = 'stable'; stopScore?.(); stopScore = null; audio.pause(false); audio.music('title'); studio ??= createStudio(W); W.sim.follow(fav); dress(null); studio.enter(fav); ui.mark('st-pose', studio.pose); ui.mark('st-ratio', ratio); last = performance.now();
}
function stableTick(dt) { studio.enter(fav); const tall = innerHeight > innerWidth, plain = studio.busy; studio.tick(dt, plain || tall ? 0 : -.17, !plain && tall ? -.13 : 0); }
/** Đổi khung hình của canvas sang tỉ lệ xuất, chạy fn rồi trả lại như cũ. */
function framed(k = 1) { const [, w, h] = RATIOS[ratio], cv = $('gl'); cv.style.objectFit = 'contain'; cv.style.background = '#0a1d45'; W.resize(w, h, k); W.post.cut(); }
function unframe() { $('gl').style.objectFit = $('gl').style.background = ''; resize(); W.post.cut(); }
const stamp = (ext) => `vo-bao-${name(fav).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-')}-${Date.now() % 1e6}.${ext}`;
function photo() {
  if (studio.busy) return; framed(1.5); studio.tick(0); $('gl').toBlob((b) => { unframe(); if (b) { shotFile = { blob: b, name: stamp('png') }; ui.shot(b, ''); } }, 'image/png');
}
function record() {
  if (studio.busy) return; framed(1); studio.tick(0); const R = startRecorder($('gl')); if (!R) { unframe(); ui.shot(null, 'Trình duyệt này không quay được video. Hãy dùng Chrome, Edge hoặc Safari bản mới.'); return; }
  ui.recording(0); studio.record((p) => ui.recording(p), async () => { const b = await R.stop(); unframe(); ui.recording(-1); shotFile = { blob: b, name: stamp(b.type.includes('mp4') ? 'mp4' : 'webm') }; ui.shot(b, ''); });
}

// ---------- chất lượng hình
const autoQ = () => (mobile ? ((navigator.hardwareConcurrency || 4) >= 6 ? 1 : 0) : (navigator.hardwareConcurrency || 4) >= 8 ? 2 : 1);
function setQuality(q) { auto = q === 'auto'; scale = 1; W?.setQuality(auto ? autoQ() : q); resize(); }
function resize() { if (!W || FILM || studio?.busy) return; const cap = [1, 1.5, 2, 2][W.ctx.quality]; W.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, cap) * scale); }

// ---------- màn hình chính: một cuộc đua đang chạy làm nền
function title() {
  mode = 'title'; studio?.leave(); stopScore?.(); stopScore = null; audio.pause(false); ui.hideAll(); W.seek(seed, 24); W.setEnv(env, true); W.sim.follow(fav); audio.music('title'); titleCut = 9; ui.title(); Object.assign(W.post.params, { letterbox: 0, fade: 0, aperture: 0 }); last = performance.now();
}
function titleTick(dt) {
  const sim = W.sim; sim.step(dt); for (const e of sim.drain()) W.event(e); if (sim.time > 88) { W.seek(seed, 12); W.setEnv(env); W.post.cut(); }
  titleCut += dt; if (titleCut > titleTo) { const L = ['head', 'side', 'drone', 'hoof']; titleShot = (titleShot + 1) % L.length; titleCut = 0; cams.set(L[titleShot]); titleTo = titleShot === 3 ? 5 : 8; }
  W.pose(dt); cams.update(dt, sim.player, ''); const C = W.camera; if (innerWidth > innerHeight) C.rotateY(.13);
}
// ---------- cuộc đua
function race() {
  stopScore?.(); stopScore = null; mode = 'race'; studio?.leave(); slow = 1; fin = ''; finT = 0; count = 3.6; lastCount = -1; W.setup(++seed); W.setEnv(env, true); W.snap(); W.pose(0, false); W.sim.follow(fav); ui.follow(fav, PERSONAS[W.sim.horses[fav].persona]); setRate(1); ui.mark('view', cams.view); ui.race(); audio.pause(false); audio.music('race'); cams.set(cams.view === 'free' ? 'free' : 'auto'); ui.mark('view', cams.view); Object.assign(W.post.params, { fade: 0, speed: 0, aperture: 0 }); last = performance.now();
}
const name = (i) => ROSTER[i].name, F = {};
function raceTick(dt) {
  const sim = W.sim, L = sim.leader;
  if (count > 0 && rate) { count -= dt; const n = Math.max(0, Math.ceil(count / .9)); if (n !== lastCount && n < 4) { lastCount = n; ui.countdown(n); audio.event({ type: n ? 'COUNT' : 'GO' }); if (!n) W.go(); } }
  // quay chậm khi con đầu chạm vạch, giống bản Unity gốc
  const near = !sim.finished && L.s > 1984 && L.state === 'race'; if (near && !fin) fin = 'finish'; if (fin) finT += dt; const hold = near || (sim.finished > 0 && finT < 5.5); slow = damp(slow, hold && rate <= 1 && cams.view !== 'free' ? .2 : 1, near ? 9 : 3, dt);
  if (fin === 'finish' && !hold) { fin = 'arrive'; } if (fin === 'arrive' && sim.allDone) { fin = 'tower'; finT = 0; audio.music('win'); }
  const sdt = dt * rate * slow; if (sdt) sim.step(sdt);
  for (const e of sim.drain()) {
    W.event(e); audio.event(e); if (e.type === 'STUMBLE' && e.horse === fav) cams.shake(1); if (e.type === 'POT' && e.horse === fav) cams.shake(.35); if (e.type === 'SINK' && e.horse === fav) cams.shake(.6); if (e.type === 'BUMP' && (e.horse === fav || e.other === fav)) cams.shake(.7);
    if (e.type === 'GATE_SHUT' && WEATHERS[env.weather].wall) audio.event({ type: 'LIGHTNING', dist: 60 + Math.abs(sim.player.s - (e.gate + 1) * 500) });
    if (e.type === 'SPLIT') ui.caption(name(e.horse) + ' dẫn đầu', `mốc ${(e.gate + 1) * 500} m`, { ms: 2400 }); if (e.type === 'FINISH' && e.place === 1) ui.caption(name(e.horse) + ' về nhất', '', { ms: 3000 });
  }
  const P = fin === 'finish' ? (sim.finished ? sim.horses.find((h) => h.place === 1) : L) : sim.player, f = frame(sim.player.s, F), u = W.ctx.U.uWind.value; W.pose(sdt);
  ui.update(sim, dt, { wind: u.x * Math.sin(f.yaw) + u.z * Math.cos(f.yaw), slope: -Math.tan(f.pitch) * 100, wall: WEATHERS[env.weather].wall, shut: W.shut });
  audio.update(sim, W.st, sdt); cams.update(dt, P, cams.view === 'free' ? '' : fin);
  if (fin === 'tower' && finT > (cams.view === 'free' ? 1.5 : 4.2)) finish();
  return sdt;
}
function finish() {
  mode = 'res'; const l = [...W.sim.horses].sort((a, b) => a.place - b.place), w = l[0], me = W.sim.player; wins[w.i] = (wins[w.i] || 0) + 1; store.set('wins', JSON.stringify(wins)); const g = (l[1].finishTime - w.finishTime).toFixed(2).replace('.', ',');
  ui.results(l, `${name(w.i)} về nhất`, me === w ? `Con bạn chọn thắng, cách ${name(l[1].i)} ${g} giây.` : `Hơn ${name(l[1].i)} ${g} giây. ${name(me.i)}, con bạn theo dõi, về thứ ${me.place}.`);
}
// ---------- phim intro chạy trực tiếp trong game
let score = null;
async function playIntro() {
  audio.unlock(); if (W.map !== 'valley') await changeMap('valley', true); ui.hideAll(); ui.intro(); mode = 'wait'; W.post.params.fade = 1; W.render(.016);
  try { score ??= await renderIntroScore(DURATION, CUES); } catch { score = null; }
  if (mode !== 'wait') return; audio.music('intro'); director ??= createDirector(W); director.start(); introT = 0; mode = 'intro'; last = performance.now(); if (score) stopScore = audio.playBuffer(score, 0);
}
function endIntro() { director?.stop(); if (homeMap !== W.map) { mode = 'wait'; changeMap(homeMap); } else title(); }

// ---------- vòng lặp
let last = 0, acc = 0, frames = 0;
function step(dt) {
  if (mode === 'intro') { introT += dt; if (introT >= DURATION) { endIntro(); return; } director.frame(introT, dt); W.render(dt); return; }
  if (mode === 'stable') return stableTick(dt);
  if (mode === 'pause' || mode === 'load' || mode === 'wait') return;
  let sdt = dt; if (mode === 'title') titleTick(dt); else if (mode === 'res') { W.sim.step(dt); W.sim.drain(); W.pose(dt); cams.update(dt, W.sim.player, cams.view === 'free' ? '' : 'tower'); } else sdt = raceTick(dt);
  W.update(sdt, W.sim.player.s); W.render(sdt || 1);                    // dừng hình: coi như phơi sáng dài để không nhoè chuyển động
}
function adapt(ms) { if (studio?.busy) return;                         // giữ khung hình mượt: hạ độ phân giải trước, hạ chất lượng sau
  if (!auto || document.hidden) return; acc += ms; if (++frames < 45) return; const m = acc / frames; acc = frames = 0;
  if (m > 22 && scale > .6) { scale = Math.max(.6, scale * (m > 34 ? .75 : .88)); resize(); } else if (m > 27 && W.ctx.quality > 0) { W.setQuality(W.ctx.quality - 1); scale = .8; resize(); } else if (m < 12.5 && scale < 1) { scale = Math.min(1, scale * 1.08); resize(); }
}
function loop(now) { requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0) return; if (ms < 250 && mode !== 'pause') adapt(ms); step(Math.min(.05, ms / 1000)); }

(async () => {
  try {
    if (!FILM) await Promise.race([ui.ready, new Promise((r) => setTimeout(r, 1500))]);
    if (!FILM) ui.loading(.02, 'Đang thả ngựa ra đồng cỏ.');
    const sq = ui.settings.quality; auto = sq === 'auto' || sq === undefined; const q = FILM ? +(Q.get('q') ?? 3) : Q.has('q') ? +Q.get('q') : auto ? autoQ() : +sq; if (Q.has('q')) auto = false;
    W = await createWorld($('gl'), q, (p) => FILM || ui.loading(p), FILM ? Q.get('map') ?? 'valley' : Q.get('map') ?? homeMap); cams = createCameras(W);
    if (FILM) { ui.hideAll(); $('ui').style.display = 'none'; director = createDirector(W); window.film = director; window.W = W; window.READY = true; return; }
    for (const i in looks) W.horses.wear(+i, wearOf(+i)); for (const k in env) ui.mark(k, env[k]); ui.mark('map', W.map); ui.mark('view', 'auto'); ui.mark('rate', 1); ui.follow(fav);
    audio.mute(!!ui.settings.mute); resize(); addEventListener('resize', resize);
    title(); ui.loading(.96); titleTick(.016); W.update(.016); W.render(.016); await audio.prepare(); ui.loading(1);
    window.toWorld = toWorld; window.game = { W, ui, cams, step, race, title, stable, playIntro, pick, follow, get mode() { return mode; } }; title(); window.READY = true;
    if (!MANUAL) requestAnimationFrame((n) => { last = n; loop(n); });
  } catch (e) { console.error(e.stack || e); ui.loading(1, 'Trình duyệt này không chạy được WebGL 2. Hãy thử Chrome hoặc Safari bản mới.'); }
})();
