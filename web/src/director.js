// Đạo diễn phim intro VÓ BÃO: mọi cảnh quay trong đúng thế giới của game. Dùng để chiếu trong game và để render video.
import { LOGO } from './ui.js';
import { strideLen } from './horse.js';
import { toWorld, GATES } from './course.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
export const DURATION = 36;
// Bảng cảnh: [tên, bắt đầu]
const CUT = [['barn', 0], ['eye', 4.4], ['valley', 7.6], ['stalls', 10.4], ['burst', 12.8], ['side', 15.4], ['hooves', 17.8], ['forest', 19.6], ['gate', 22], ['bridge', 25], ['jump', 27.2], ['sprint', 29.4], ['tower', 31.8], ['end', DURATION]];
const at = Object.fromEntries(CUT);
export const CUES = [
  { t: .2, type: 'fire', dur: 7 }, { t: 1.6, type: 'thunder', dist: 2600 }, { t: 3.2, type: 'snort' }, { t: 5.2, type: 'heartbeat', n: 3 }, { t: at.valley + .9, type: 'thunder', dist: 900 },
  { t: at.stalls - .2, type: 'riser', dur: 2.3 }, { t: 12.2, type: 'silence', dur: .5 }, { t: 12.72, type: 'bell' }, { t: at.burst, type: 'drop' }, { t: at.burst + .1, type: 'gallopStart', speed: 17, n: 7 },
  { t: at.side, type: 'whoosh', pan: -.5 }, { t: at.hooves, type: 'hit' }, { t: at.forest + .1, type: 'whoosh', pan: .5 }, { t: at.gate + 1.15, type: 'thunder', dist: 60 }, { t: at.gate + 1.7, type: 'hit' },
  { t: at.jump + .5, type: 'fire', dur: 1.6 }, { t: at.jump + 1.1, type: 'whoosh' }, { t: at.sprint, type: 'crowd', dur: 5 }, { t: at.tower - .1, type: 'gallopStop' }, { t: at.tower + 1, type: 'title' }];
const TEXT = [[.9, 4.1, 'Mỗi năm một chiều, cơn giông già trở về.'], [4.8, 7.4, 'Mười hai con ngựa tự do chạy trước nó.'], [7.9, 10.2, 'Hai nghìn mét đất, bùn và gió.'], [10.6, 12.2, 'Không ai cầm cương.']];
const TITLE = at.tower + 1.15;

export function createDirector(W) {
  const { THREE, camera, horses, atm, fx, post, sim, buildings } = W, H = sim.horses, V = () => new THREE.Vector3(), a = [], b = [], tA = V(), tB = V(), f = {};
  let cur = '', local = 0; const pp = post.params, rain0 = fx.params.rain;
  const overlay = document.createElement('canvas'), g = overlay.getContext('2d'); overlay.id = 'film'; overlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none';
  document.body.insertBefore(overlay, document.getElementById('ui'));
  const logo = new Image(); logo.src = 'data:image/svg+xml,' + encodeURIComponent(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1980" height="888" color="#f3ece0" ').replace(/class="[^"]*"/, '').replace(/var\(--ember\)/g, '#ff8a3c').replace(/currentColor/g, '#f3ece0'));
  const local2 = (x, y, z, o) => o.set(x, y, z).applyMatrix4(buildings.barn.matrix);
  const look = (p, q, fov) => { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(q); camera.fov = fov * (camera.aspect < 1 ? 1.45 : 1); };
  const cam = (s, d, h, s2, d2, h2, fov, roll = 0) => { look(tA.fromArray(toWorld(s, d, h, a)), tB.fromArray(toWorld(s2, d2, h2, b)), fov); if (roll) camera.rotateZ(roll); };
  // đội hình: [lệch s, d] cho 12 ngựa, Hạt Dẻ là 0
  const PACK = [[0, .4], [1.1, -1.5], [-1.4, 2.3], [-3.2, -.7], [2.2, 4.1], [-4.6, 3.7], [-5.6, -2.6], [-2.4, -4.2], [-7.4, 1.2], [-8.6, 5.2], [-9.8, -4.6], [-11.4, 2.6]];
  /** Đặt đoàn ngựa quanh S; opt.n = số con còn thấy, v = tốc độ hiển thị */
  function pack(S, v, { n = 12, stretch = 1, wide = 1, d0 = 0 } = {}) {
    for (let i = 0; i < 12; i++) {
      const h = H[i], o = PACK[i], w = Math.sin(local * .9 + i * 2.1) * .55; h.state = 'race'; h.s = i < n ? S + o[0] * stretch + w : -145 + i * .1; h.d = i < n ? d0 + o[1] * wide + .22 * Math.sin(local * .7 + i) : 60 + i * 3; h.vd = i < n ? .15 * Math.cos(local * .7 + i) : 0;
      h.speed = i < n ? v : 0; h.h = 0; h.air = 0; h.burst = false; h.stumble = 0; h.mud = .12; h.strides = i < n ? (h.s + 200) / strideLen(v || 1) + i * .37 : i; h.stride = h.strides % 1; h.gait = v > 9 ? 4 : v > 5 ? 3 : v > 0 ? 1 : 0;
    }
  }
  const reset = () => { for (let i = 0; i < 12; i++) horses.play(i, 'idle', 0, 0); };
  function inBarn(t, x, z) {                                          // Hạt Dẻ đứng trong lối đi giữa chuồng
    pack(0, 0, { n: 0 }); W.pose(0, false); local2(x, 0, z, tA); const ax = buildings.barn.axis; horses.setPose(0, { x: tA.x, y: tA.y, z: tA.z, yaw: Math.atan2(ax.x, ax.z), pitch: 0, speed: 0, vd: 0, stride: 0, h: 0, burst: 0 }); horses.play(0, 'idle', t % 1.3, 1);
  }
  // mỗi cảnh: init() khi cắt tới, run(k, dt) theo giây cục bộ -> trả về s tiêu điểm
  const S = {
    barn: { mood: { storm: .25, wet: 0, exposure: 1 }, pre: .5, run(k) {
      inBarn(k, .25, 4.2); look(local2(mix(-1.5, -1.05, ease(k / 4.4)), mix(.95, 1.5, ease(k / 4.4)), mix(-7.2, -3.6, ease(k / 4.4)), tA).clone(), local2(.35, 1.75, 14, tB).clone(), 40); pp.fade = 1 - ease(k / 1.8); pp.focus = mix(11, 8, k / 4.4); pp.aperture = .22; return -72; } },
    eye: { mood: { storm: .25, wet: 0, exposure: .95 }, pre: .5, run(k) {
      inBarn(k + 1, .1, 14.6); look(local2(mix(1.75, 1.35, ease(k / 3.2)), mix(1.72, 1.82, k / 3.2), mix(17.9, 17.6, k / 3.2), tA).clone(), local2(-.1, 1.86, 15.7, tB).clone(), 34); pp.focus = 2.1; pp.aperture = .3; if (Math.floor(k * 1.1) !== Math.floor((k - .034) * 1.1)) { local2(.1, 1.35, 16.95, tA); fx.breath(tA, buildings.barn.axis); } return -60; } },
    valley: { mood: { storm: .95, wet: .2, exposure: .8 }, storm: -104, pre: 1.5, init: () => reset(), run(k) {
      pack(0, 0, { n: 0 }); W.pose(0, false); cam(mix(64, 48, k / 2.8), mix(23, 18, k / 2.8), mix(5, 8, ease(k / 2.8)), -70, 12, 24, 52); if (k > .75 && !this.z) { this.z = 1; atm.lightning(tA.fromArray(toWorld(-90, 30, .5, a)).clone(), 1); } return 20; } },
    stalls: { mood: { storm: .75, wet: .1, exposure: 1 }, storm: -60, pre: 1, run(k) {
      for (let i = 0; i < 12; i++) { const h = H[i]; pack0(i, h); } W.pose(0, false); cam(mix(-7.6, -5.6, ease(k / 2.4)), mix(-1.9, -1.5, k / 2.4), mix(1.5, 1.75, k / 2.4), 6, -.95, 1.95, 40); pp.focus = 6; pp.aperture = .12; return 0; } },
    burst: { mood: { storm: .8, wet: .1, exposure: 1 }, storm: -55, pre: 0, slow: .77, init() { buildings.openStalls(0); }, run(k, dt) {
      buildings.openStalls(out(k * 5)); const v = Math.min(15.5, 7.5 * Math.max(0, k - .08)), s = k < 2.15 ? 3.75 * Math.max(0, k - .08) ** 2 : 0;
      for (let i = 0; i < 12; i++) { const h = H[i]; pack0(i, h); const q = Math.max(0, k - .08 - ((i * 5) % 7) * .022); h.s = Math.max(0, 3.7 * q * q + (i === 0 ? .4 * q : 0)); h.speed = Math.min(15, 7.4 * q); h.strides = 40 + i * .37 + h.s / 5.2; h.stride = h.strides % 1; h.gait = h.speed > 4 ? 4 : 0; }
      W.pose(dt); cam(13.5 + k * 1.2, 2.55, .55 + k * .08, mix(0, 6.5, ease(k / 2)), .5, 1.55, 42, .02); pp.speed = .3; return 6; } },
    side: { mood: { storm: .6, wet: 0, exposure: 1 }, storm: 175, pre: 1.6, run(k, dt) {
      const s = 232 + k * 17; pack(s, 17, { wide: .92 }); W.pose(dt); cam(s + mix(3.5, -1.5, k / 2.4), 10.4, 1.35, s - 1.6 + mix(1, -1.5, k / 2.4), 0, 1.5, 38); pp.speed = .5; pp.focus = 10; return s; } },
    hooves: { mood: { storm: .5, wet: 0, exposure: 1 }, storm: 300, pre: 1.6, slow: .45, run(k, dt) {
      const s = 348 + k * 17; pack(s, 17, {}); W.pose(dt); cam(s - 5.2, 1.9, .42, s + 2, .1, .95, 34); pp.speed = .35; pp.focus = 4.6; pp.aperture = .22; return s; } },
    forest: { mood: { storm: .55, wet: .1, exposure: 1 }, storm: 520, pre: 1.6, run(k, dt) {
      const s = 612 + k * 17.5; pack(s, 17.5, { stretch: 1.15, wide: 1.15 }); W.pose(dt); cam(s - 17 + k * 2.2, mix(6, -3, ease(k / 2.4)), mix(6.8, 3.2, ease(k / 2.4)), s + 9, 0, 1.4, 46, mix(.05, -.03, k / 2.4)); pp.speed = .55; return s; } },
    gate: { mood: { storm: 1, wet: .45, exposure: 1.12 }, pre: 1.2, init() { this.z = 0; buildings.shutGate(0, 0); }, run(k, dt) {
      const s = 494 + k * 17; pack(s, 17, { n: 12, stretch: 1.05 });
      for (let i = 8; i < 12; i++) { const h = H[i], q = Math.max(0, k - .55); h.s = 494 + PACK[i][0] - 10 + k * 17 - 5.5 * q * q; h.speed = Math.max(3, 17 - 11 * q); h.s = Math.min(h.s, 493.5 - (i - 8) * .8); h.speed = h.s > 492 ? .5 : h.speed; }
      W.storm = 446 + k * 14; W.pose(dt); if (k > 1.15 && !this.z) { this.z = 1; for (const d of [-12.6, 12.6]) atm.lightning(tA.fromArray(toWorld(GATES[0], d, 14, a)).clone(), .9); } buildings.shutGate(0, clamp((k - 1.2) / .42) ** 2);
      cam(mix(525, 541, k / 3), mix(-6.5, -5, k / 3), 1.3, mix(500, 512, ease(k / 3)), 0, mix(4.2, 4.8, k / 3), 44, k > 1.6 && k < 1.9 ? .012 * Math.sin(k * 90) : 0); pp.speed = .15; return 512; } },
    bridge: { mood: { storm: .7, wet: .2, exposure: 1 }, storm: 860, pre: 1.6, run(k, dt) {
      const s = 938 + k * 17; pack(s, 17, { n: 7 }); W.pose(dt); cam(mix(972, 968, k / 2.2), mix(44, 40, k / 2.2), mix(8, 6.6, k / 2.2), s + 1, 0, .2, 25); pp.speed = .15; return s; } },
    jump: { mood: { storm: .7, wet: .05, exposure: 1 }, storm: 1185, pre: 1.6, slow: .62, init() { const o = this.o = sim.obstacles.find((q) => q.type === 'hurdle' && q.s > 1040 && q.s < 1560) || sim.obstacles[0]; W.storm = o.s - 85; }, run(k, dt) {
      const o = this.o, u = k - .62, s = o.s + u * 18.5; pack(s, 18.5, { n: 6, d0: o.d - .4, stretch: 2.6, wide: 1.25 }); H[1].d = o.d + 3.4; H[1].s = s - 2.2; H[3].d = o.d + 1.7; H[3].s = s - 6.5; for (let i = 0; i < 6; i++) { const h = H[i], y = clamp((h.s - o.s) / 18.5 / .76 + .5); h.h = Math.abs(h.d - o.d) < o.hw + .4 ? 4 * y * (1 - y) * 1.05 : 0; h.air = y; } H[0].burst = true;
      W.pose(dt); cam(o.s + 8.5, o.d - 2.7, .7, Math.min(o.s + 4.2, H[0].s), mix(o.d, H[0].d, .6), 1.35 + H[0].h * .7, 40, .02); pp.speed = .2; return s; } },
    sprint: { mood: { storm: .65, wet: 0, exposure: 1 }, storm: 1880, pre: 1.6, slow: .5, run(k, dt) {
      const s = 1940 + k * 18; pack(s, 18, { n: 3, wide: .95 }); H[0].s = s + mix(-1.2, 2.6, ease(k / 1.1)); H[0].strides = (H[0].s + 200) / strideLen(18); H[0].stride = H[0].strides % 1; H[0].burst = true; W.pose(dt); cam(s + 9.5 - k * 1.5, -2.7, 1.05, s - 1, .3, 1.75, 33); pp.speed = .45; pp.focus = 9; pp.aperture = .2; return s; } },
    tower: { mood: { storm: .7, wet: 0, exposure: .92 }, storm: 1930, pre: 1, init() { this.z = 0; buildings.lightTower(0); fx.endBeacon(); }, run(k, dt) {
      pack(2030, 0, { n: 3, stretch: .8 }); for (let i = 0; i < 3; i++) { H[i].s = 2031 - i * 1.4; H[i].d = [0, -2.6, 2.7][i]; } W.pose(dt, false); horses.play(0, 'rear', clamp((k - .55) / 3.4) * 3.3, k > .5 && k < 3.9 ? 1 : 0);
      buildings.lightTower(out((k - .7) / .9)); if (k > 1.05 && !this.z) { this.z = 1; fx.beacon(buildings.towerTop); }
      const u = ease(k / 4.2); cam(mix(2020, 2013, u), mix(4.6, 5.6, u), mix(1.1, 2.4, u), 2052, -1.2, mix(8, 14.5, u), 54); pp.fade = ease((k - 3.55) / .6); return 2040; } },
  };
  function pack0(i, h) { h.state = 'stall'; h.s = 0; h.d = -9.35 + ((i + 5) % 12) * 1.7; h.speed = 0; h.vd = 0; h.h = 0; h.burst = false; h.strides = 40 + i * .37; h.stride = h.strides % 1; h.gait = 0; }
  function cutTo(name) {
    const c = S[name]; cur = name; reset(); Object.assign(pp, { speed: 0, aperture: 0, focus: 8, fade: 0, flash: 0, letterbox: 1 }); W.storm = c.storm ?? -999; c.z = 0; c.init?.(); atm.setMood({ ...c.mood, now: true }); const inside = name === 'barn' || name === 'eye'; W.veg.group.visible = !inside; fx.params.rain = inside ? 0 : rain0; buildings.setObstacles(name === 'jump' ? sim.obstacles : []);
    const n = Math.round((c.pre || 0) * 20); for (let i = n; i > 0; i--) { local = -i / 20; const fs = c.run(local, 1 / 20); if (post.quality !== 0) W.update(1 / 20, fs); } post.cut();   // chạy đà để bụi và mưa đã có sẵn khi cắt cảnh
  }
  function draw(t) {                                                  // phụ đề và tên phim
    const w = overlay.width, h = overlay.height, u = Math.min(w / 1920, h / 900); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [a0, a1, s] of TEXT) if (t > a0 && t < a1) { g.globalAlpha = ease((t - a0) / .5) * ease((a1 - t) / .4); g.font = `600 ${54 * u}px "VB Text",sans-serif`; g.fillStyle = '#f3ece0'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 18 * u; if ('letterSpacing' in g) g.letterSpacing = 1.2 * u + 'px'; if (w / h < .8) { const m = s.split(' '), c = Math.ceil(m.length / 2); g.fillText(m.slice(0, c).join(' '), w / 2, h * .76); g.fillText(m.slice(c).join(' '), w / 2, h * .76 + 66 * u); } else g.fillText(s, w / 2, h * .80); }
    if (t > TITLE) { const k = t - TITLE, z = mix(1.10, 1, out(k / 1.4)), lw = Math.min(w * .82, 900 * u) * z, lh = lw * 296 / 660; g.globalAlpha = ease(k / .45) * (1 - ease((t - (DURATION - .55)) / .5)); g.shadowColor = 'rgba(20,8,0,.6)'; g.shadowBlur = 40 * u; g.drawImage(logo, w / 2 - lw / 2, h * .42 - lh / 2, lw, lh); g.shadowBlur = 14 * u; g.font = `500 ${40 * u}px "VB Text",sans-serif`; g.fillStyle = '#f3ece0'; if ('letterSpacing' in g) g.letterSpacing = 6 * u + 'px'; g.globalAlpha *= ease((k - .7) / .6); g.fillText('Chạy trước cơn giông', w / 2, h * .42 + lh * .60); }
    g.globalAlpha = 1; g.shadowBlur = 0;
  }
  const api = {
    overlay, cuts: CUT, get shot() { return cur; },
    start() { W.setup(3); cur = ''; overlay.style.display = 'block'; api.size(innerWidth * Math.min(2, devicePixelRatio || 1), innerHeight * Math.min(2, devicePixelRatio || 1)); },
    size(w, h) { overlay.width = w; overlay.height = h; },
    stop() { cur = ''; W.veg.group.visible = true; fx.params.rain = rain0; overlay.style.display = 'none'; W.storm = undefined; reset(); buildings.shutGate(0, 0); fx.endBeacon(); atm.breakOpen(0); Object.assign(pp, { letterbox: 0, fade: 0, aperture: 0, speed: 0 }); atm.setMood({ storm: null, wet: 0, exposure: 1, now: true }); post.cut(); },
    /** Tính cảnh tại thời điểm t (giây) với bước dt; chưa vẽ. */
    frame(t, dt) {
      let n = CUT[0]; for (const c of CUT) if (t >= c[1] && c[0] !== 'end') n = c; if (n[0] !== cur) cutTo(n[0]); const c = S[cur], k = (t - n[1]) * (c.slow || 1), d = dt * (c.slow || 1); local = k; const fs = c.run(k, d); W.update(d, fs); draw(t);
    },
  };
  return api;
}
