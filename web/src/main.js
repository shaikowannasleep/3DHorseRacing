// VÓ BÃO — vòng lặp trò chơi
import { createWorld, ROSTER } from './world.js';
import { createUI } from './ui.js';
import { createAudio, renderIntroScore } from './audio.js';
import { createDirector, CUES, DURATION } from './director.js';
import { frame, toWorld, GATES } from './course.js';

const Q = new URLSearchParams(location.search), MANUAL = Q.has('manual'), FILM = Q.has('film');
const audio = createAudio(), $ = (id) => document.getElementById(id);
const mobile = matchMedia('(pointer:coarse)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let W, mode = 'load', seed = 3 + (Date.now() % 9973), count = 0, over = 0, auto = true, scale = 1, stopScore = null, introT = 0, lastCount = -1, director, slow = 1, bestCombo = 0;

const ui = createUI({
  start: () => { audio.unlock(); race(); }, restart: () => race(), title: () => title(), intro: () => playIntro(), skipIntro: () => endIntro(),
  pause: () => { if (mode === 'race') { mode = 'pause'; audio.pause(true); } }, resume: () => { if (mode === 'pause') { mode = 'race'; audio.pause(false); last = performance.now(); } },
  mute: (b) => audio.mute(b), quality: (q) => setQuality(q), tick: (k) => audio.tick(k),
});
const autoQ = () => (mobile ? ((navigator.hardwareConcurrency || 4) >= 6 ? 1 : 0) : (navigator.hardwareConcurrency || 4) >= 8 ? 2 : 1);
function setQuality(q) { auto = q === 'auto'; scale = 1; W?.setQuality(auto ? autoQ() : q); resize(); }
function resize() { if (!W || FILM) return; const cap = [1, 1.5, 2, 2][W.ctx.quality], w = innerWidth, h = innerHeight; W.resize(w, h, Math.min(devicePixelRatio || 1, cap) * scale); }

// ---------- camera
const cam = { d: 0, s: -8, h: 2.6, fov: 52, shake: 0, look: 0, roll: 0, side: 0 }, a = [], b = [], f = {};
function chase(dt, P) {
  const tall = innerHeight > innerWidth, u = clamp(P.speed / 18, 0, 1.15), back = (tall ? 7.6 : 5.9) + (P.burst ? -.5 : 0) + (1 - u) * .8, C = W.camera;
  cam.d = damp(cam.d, P.d * .93, 6, dt); cam.s = P.s - back; cam.h = damp(cam.h, (tall ? 3.3 : 2.65) + P.h * .45, 7, dt);
  cam.fov = damp(cam.fov, (tall ? 66 : 50) + 9 * u + (P.burst ? 7 : 0), 3, dt); cam.shake *= Math.exp(-6 * dt); cam.look = damp(cam.look, P.d + P.vd * .55, 5, dt); cam.roll = damp(cam.roll, -P.vd * .008, 5, dt);
  const t = W.time, bob = .028 * u * Math.sin(P.strides * Math.PI * 2), j = cam.shake;
  toWorld(cam.s, cam.d + .55, cam.h + bob + j * .16 * Math.sin(t * 71), a); toWorld(P.s + 13, cam.look, 1.5 + j * .12 * Math.sin(t * 53), b);
  C.position.fromArray(a); C.up.set(0, 1, 0); C.lookAt(b[0], b[1], b[2]); C.rotateZ(cam.roll); C.fov = cam.fov;
  const pp = W.post.params; pp.speed = damp(pp.speed, P.burst ? .85 : .42 * u, 4, dt); pp.letterbox = damp(pp.letterbox, 0, 6, dt);
}
function finishCam(dt, P) {                                           // về đích: quay chậm, máy đặt cạnh vạch
  const C = W.camera; toWorld(2006, clamp(P.d, -8, 8) + (P.d > 0 ? -5.2 : 5.2), 1.25, a); toWorld(P.s + .4, P.d, 1.55, b); C.position.fromArray(a); C.up.set(0, 1, 0); C.lookAt(b[0], b[1], b[2]); C.fov = damp(C.fov, innerHeight > innerWidth ? 62 : 38, 3, dt); W.post.params.speed = .15; W.post.params.letterbox = damp(W.post.params.letterbox, .8, 5, dt);
}
function towerCam(dt, k) { const C = W.camera; toWorld(2018 - k * 1.2, 7 - k * .6, 2.2 + k * .5, a); C.position.fromArray(a); toWorld(2066, 0, 13 + 6 * Math.min(1, k / 3), b); C.up.set(0, 1, 0); C.lookAt(b[0], b[1], b[2]); C.fov = innerHeight > innerWidth ? 74 : 52; W.post.params.speed = 0; }
function outCam(dt, P, k) { const C = W.camera; const g = GATES.find((v) => v > P.s && v < P.s + 9.5); toWorld(g ? P.s - 6.5 : P.s + 7.5, clamp(P.d * .8 + (P.d > 0 ? -2.4 : 2.4) * (1 + k * .1), -9, 9), 1.7, a); C.position.fromArray(a); toWorld(P.s - 2, P.d, 2.2, b); C.up.set(0, 1, 0); C.lookAt(b[0], b[1], b[2]); C.fov = innerHeight > innerWidth ? 62 : 44; W.post.params.speed = 0; W.post.params.letterbox = damp(W.post.params.letterbox, .8, 5, dt); }

// ---------- trạng thái
function title() {
  mode = 'title'; ui.hideAll(); W.seek(3, 24); audio.music('title'); titleCut = 9; ui.title(); Object.assign(W.post.params, { letterbox: 0, fade: 0, aperture: 0 });
}
let titleCut = 0, shot = 0;
function titleTick(dt) {                                              // nền tiêu đề: đoàn ngựa chạy thật, đổi góc mỗi 8 giây
  const sim = W.sim; sim.step(dt, null); for (const e of sim.drain()) W.event(e); if (sim.time > 88 || sim.allDone) { W.seek(3, 12); W.post.cut(); }
  titleCut += dt; if (titleCut > 8) { titleCut = 0; shot = (shot + 1) % 3; W.post.cut(); }
  const P = sim.player, C = W.camera, k = titleCut, tall = innerHeight > innerWidth;
  if (shot === 0) { toWorld(P.s + 9 - k * .3, P.d + 4.6, 1.15, a); toWorld(P.s - 1, P.d + .6, 1.9, b); C.fov = tall ? 58 : 38; }
  else if (shot === 1) { toWorld(P.s - 8 + k * .5, P.d - 3.4, 1.0, a); toWorld(P.s + 6, P.d, 2.3, b); C.fov = tall ? 66 : 46; }
  else { toWorld(P.s - 14, 5, 6.5, a); toWorld(P.s + 16, 0, 1.6, b); C.fov = tall ? 62 : 44; }
  W.pose(dt); C.position.fromArray(a); C.up.set(0, 1, 0); C.lookAt(b[0], b[1], b[2]); W.post.params.speed = .25;
}
function race() {
  stopScore?.(); stopScore = null; mode = 'race'; over = 0; slow = 1; bestCombo = 0; count = 2.7; lastCount = -1; W.setup(++seed); W.sim.autopilot(false); W.snap(); W.pose(0, false); ui.consume(); ui.startRace(ROSTER); audio.music('race');
  Object.assign(cam, { d: W.sim.player.d, look: W.sim.player.d, shake: 0, fov: 46, h: 2.6 }); Object.assign(W.post.params, { letterbox: 0, fade: 0, speed: 0, aperture: 0 }); W.post.cut(); audio.pause(false); last = performance.now();
}
function raceTick(dt) {
  const sim = W.sim, P = sim.player;
  if (count > 0) { count -= dt; const n = Math.max(0, Math.ceil(count / .9)); if (n !== lastCount) { lastCount = n; ui.countdown(n); audio.event({ type: n ? 'COUNT' : 'GO' }); if (!n) W.go(); } }
  const done = P.state === 'done' || P.state === 'out', near = P.state === 'race' && P.s > 1968; slow = damp(slow, near || (P.state === 'done' && over < 1.4) ? .32 : 1, near ? 9 : 3, dt);
  const sdt = dt * slow; sim.step(sdt, done ? null : ui.input); ui.consume();
  for (const e of sim.drain()) { W.event(e); ui.event(e); audio.event(e); if (e.type === 'STUMBLE' && e.horse === 0) cam.shake = 1.6; if (e.type === 'LAND' && e.horse === 0) cam.shake = .7; if (e.type === 'GATE_SHUT') { cam.shake = 1.3; audio.event({ type: 'LIGHTNING', dist: 30 + Math.abs(P.s - GATES[e.gate]) }); } }
  bestCombo = Math.max(bestCombo, P.combo); ui.update(sim, dt); W.pose(sdt); audio.update(sim, W.st, sdt);
  if (!done) (near ? finishCam : chase)(dt, P);
  else {
    const was = over; over += dt; const wait = P.state === 'done' ? 5.6 : 4.2;
    if (P.state === 'out') { if (was === 0) W.post.cut(); outCam(dt, P, over); } else if (over < 1.5) finishCam(dt, P); else { if (was < 1.5) { W.post.cut(); audio.music(P.place === 1 ? 'win' : 'lose'); } towerCam(dt, over - 1.5); }
    if (was < wait && over >= wait) { if (P.state === 'out') audio.music('lose'); ui.results({ place: P.state === 'done' ? P.place : 0, gate: P.state === 'out' ? Math.min(3, sim.gate + 1) : 0, time: P.finishTime || sim.time, ember: P.ember, bestCombo }); }
  }
  return sdt;
}
// ---------- phim intro chạy trực tiếp trong game
let score = null;
async function playIntro() {
  if (!CUES.length) return race();
  audio.unlock(); ui.hideAll(); ui.intro(); mode = 'wait'; W.post.params.fade = 1; W.render(.016);
  try { score ??= await renderIntroScore(DURATION, CUES); } catch { score = null; }
  if (mode !== 'wait') return; audio.music('intro'); director ??= createDirector(W); director.start(); introT = 0; mode = 'intro'; last = performance.now(); if (score) stopScore = audio.playBuffer(score, 0);
}
function endIntro() { stopScore?.(); stopScore = null; director?.stop(); title(); }

// ---------- vòng lặp
let last = 0, acc = 0, frames = 0;
function step(dt) {
  if (mode === 'intro') { introT += dt; if (introT >= DURATION) { endIntro(); return; } director.frame(introT, dt); W.render(dt); return; }
  if (mode === 'pause' || mode === 'load' || mode === 'wait') return;
  let sdt = dt; if (mode === 'title') titleTick(dt); else sdt = raceTick(dt); W.update(sdt, W.sim.player.s); W.render(sdt);
}
function adapt(ms) {                                                  // giữ khung hình mượt: hạ độ phân giải trước, hạ chất lượng sau
  if (!auto || document.hidden) return; acc += ms; if (++frames < 45) return; const m = acc / frames; acc = frames = 0;
  if (m > 22 && scale > .6) { scale = Math.max(.6, scale * (m > 34 ? .75 : .88)); resize(); } else if (m > 27 && W.ctx.quality > 0) { W.setQuality(W.ctx.quality - 1); scale = .8; resize(); } else if (m < 12.5 && scale < 1) { scale = Math.min(1, scale * 1.08); resize(); }
}
function loop(now) { requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0) return; if (ms < 250 && mode !== 'pause') adapt(ms); step(Math.min(.05, ms / 1000)); }

(async () => {
  try {
    if (!FILM) await Promise.race([ui.ready, new Promise((r) => setTimeout(r, 1500))]);
    if (!FILM) ui.loading(.02, 'Mười hai kỵ sĩ đang thắp lửa ở chuồng ngựa dưới chân núi.');
    const sq = ui.settings.quality; auto = sq === 'auto' || sq === undefined; const q = FILM ? +(Q.get('q') ?? 3) : Q.has('q') ? +Q.get('q') : auto ? autoQ() : +sq; if (Q.has('q')) auto = false;
    W = await createWorld($('gl'), q, (p) => FILM || ui.loading(p));
    if (FILM) { ui.hideAll(); $('ui').style.display = 'none'; director = createDirector(W); window.film = director; window.W = W; window.READY = true; return; }
    audio.mute(!!ui.settings.mute); resize(); addEventListener('resize', resize);
    W.seek(3, 24); titleTick(.016); W.update(.016); W.render(.016); ui.loading(.97); await audio.prepare(); ui.loading(1);
    window.game = { W, ui, step, race, title, playIntro, get mode() { return mode; } }; title(); window.READY = true;
    if (!MANUAL) requestAnimationFrame((n) => { last = n; loop(n); });
  } catch (e) { console.error(e.stack || e); ui.loading(1, 'Trình duyệt này không chạy được WebGL 2. Hãy thử Chrome hoặc Safari bản mới.'); }
})();
