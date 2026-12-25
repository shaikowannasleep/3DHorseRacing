// Đạo diễn phim intro "Sét gọi dê": sét đánh vào Rương Bão, mỗi tiếng sét gọi ra một con dê ở một bản đồ khác, cả đoạn phi là một vòng máy và một nhịp vó liền mạch; rồi tới đồ trang trí, cuộc đua và tên phim.
// Mọi cảnh quay trong đúng thế giới của game. Trong game phim chạy trực tiếp trên bản đồ đang mở; tools/film.mjs quay từng cảnh ở bản đồ ghi trong `map` rồi ghép thành video.
import { LOGO } from './ui.js';
import { strideLen } from './horse.js';
import { MAPS, toWorld } from './course.js';
import { BREEDS, breedLook } from './breeds.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
export const DURATION = 40.5;
const DROP = 9, TITLE = 33;                                           // nhạc: ô nhịp .75 giây tính từ DROP tới TITLE, mọi điểm cắt rơi đúng phách
/** Bảng cảnh: [tên, giây bắt đầu]. */
export const CUTS = [['ring', 0], ['chest', 3.84], ['open', 7.28], ['valais', DROP], ['markhor', 10.5], ['bachthao', 12], ['street', 13.5], ['unicorn', 15], ['fire', 16.5], ['hair', 18], ['shoe', 18.75], ['ink', 19.5], ['armor', 20.25], ['wing', 21], ['burst', 21.75], ['pack', 24.75], ['splash', 27], ['drone', 28.5], ['duel', 30.75], ['title', TITLE], ['end', DURATION]];
const at = Object.fromEntries(CUTS), HITS = [4.7, 5.56, 6.42];
export const CUES = [
  { t: .1, type: 'gallopStart', speed: 5, n: 1, g: .8 }, { t: 1.1, type: 'thunder', dist: 2600 }, { t: 2.7, type: 'bleat', v: 2, g: 1.4, wet: .6 }, { t: 3.7, type: 'gallopStop' }, { t: 3.9, type: 'heartbeat', n: 1, g: .8 },
  ...HITS.flatMap((t, i) => [{ t, type: 'thunder', dist: 60, g: .7 + .15 * i }, { t: t + .01, type: 'hit', g: .45 + .2 * i }]), { t: at.open, type: 'riser', dur: 1.32 }, { t: at.open + .15, type: 'fire', dur: 1.4 }, { t: 8.62, type: 'silence', dur: .36 },
  { t: DROP, type: 'drop' }, { t: DROP + .02, type: 'thunder', dist: 60 }, { t: DROP + .04, type: 'gallopStart', speed: 17, n: 1, g: .9 },
  ...['markhor', 'bachthao', 'street', 'unicorn', 'fire'].flatMap((n, i) => [{ t: at[n], type: 'thunder', dist: 100, g: .6 }, { t: at[n], type: 'whoosh', pan: i & 1 ? .5 : -.5 }]), { t: at.hair - .05, type: 'gallopStop' },
  ...['hair', 'shoe', 'ink', 'armor', 'wing'].map((n, i) => ({ t: at[n], type: 'hit', g: .4 + .06 * i })), { t: at.burst - .02, type: 'silence', dur: .7, music: true }, { t: at.burst + .02, type: 'heartbeat', n: 1 }, { t: at.burst + .2, type: 'bleat', v: 0, g: 1.6 },
  { t: at.burst + .7, type: 'bell' }, { t: at.burst + .75, type: 'hit', g: 1.1 }, { t: at.burst + .76, type: 'gallopStart', speed: 17, n: 7 }, { t: at.burst + .8, type: 'crowd', dur: 3 }, { t: at.pack, type: 'whoosh', pan: .5 }, { t: at.splash, type: 'whoosh', pan: -.4 }, { t: at.drone, type: 'thunder', dist: 1200 },
  { t: at.duel, type: 'crowd', dur: 5, g: 1.2 }, { t: TITLE - .06, type: 'gallopStop' }, { t: TITLE, type: 'title' }, { t: TITLE + .02, type: 'thunder', dist: 60 }, { t: TITLE + 1.5, type: 'thunder', dist: 300, g: .8 }, { t: TITLE + 3.6, type: 'bleat', v: 1, g: 1.5, wet: .5 }].sort((a, b) => a.t - b.t);
const LINES = [[.8, 3.5, 'Mỗi mùa bão, sét chỉ đánh một chỗ.'], [at.open + .1, 8.55, 'Mỗi tiếng sét gọi ra một con dê.'], [at.pack + .25, 26.8, 'Mười hai con. Hai nghìn mét.'], [at.duel + .2, 32.8, 'Không ai cầm cương.']];
/** Tên giống dê hiện ở góc trong đoạn phi, chữ lớn đập theo nhịp trong đoạn trang trí. */
const CARD = { valais: ['Dê Valais', 'Thuỵ Sĩ'], markhor: ['Dê Markhor', 'Pakistan'], bachthao: ['Dê Bách Thảo', 'Việt Nam'], street: ['Dân chơi phố'], unicorn: ['Dê một sừng'], fire: ['Dê lửa'] }, SLAM = { hair: 'Tóc', shoe: 'Giày', ink: 'Hình xăm', armor: 'Giáp', wing: 'Cánh' };
/** Mười hai diễn viên, mặc sẵn từ đầu nên cắt cảnh không phải thay đồ. */
const giong = (n) => { const i = BREEDS.findIndex((b) => b.n.split(' · ')[0] === n); if (i < 0) throw Error('thiếu giống ' + n); return i + 1; };
const CAST = [['Dê thiên thần'], ['Dê cổ đen Valais'], ['Dê sừng xoắn Markhor'], ['Dê Bách Thảo'], ['Dê Alpine', { hair: 18, dye: 3, ht: 1.1, top: 6, pants: 3, shoes: 5, neck: 34 }], ['Dê lửa địa ngục'], ['Dê một sừng trắng'], ['Dê Girgentana'], ['Dê Nera Verzasca', { armor: 19, bridle: 11, back: 27 }], ['Dê Boer', { head: 3, neck: 32, back: 10 }], ['Dê Kiko', { paint: 6 }], ['Dê Angora']].map(([n, o]) => ({ breed: giong(n), ...o }));
const HERO = 0, V0 = 17;

/** G: rương gacha đã dựng sẵn (cảnh mắt bão dùng chung). undress(): trả dê về đúng bộ đồ của người chơi khi phim dừng. */
export function createDirector(W, G, undress = () => { }) {
  const { THREE, camera, horses, atm, fx, post, sim } = W, H = sim.horses, V = () => new THREE.Vector3(), a = [], b = [], tA = V(), tB = V(), blank = Object.fromEntries(Object.keys(G.none).map((k) => [k, 0]));
  let cur = '', local = 0, T = 0; const pp = post.params, wear = CAST.map((c) => ({ ...blank, ink: 0, free: null, ...(c.breed ? breedLook(c.breed) : {}), ...c }));
  const overlay = document.createElement('canvas'), g = overlay.getContext('2d'); overlay.id = 'film'; overlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none';
  document.body.insertBefore(overlay, document.getElementById('ui'));
  const logo = new Image(); logo.src = 'data:image/svg+xml,' + encodeURIComponent(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1980" height="888" color="#f3ece0" ').replace(/class="[^"]*"/, '').replace(/var\(--ember\)/g, '#ff8a3c').replace(/currentColor/g, '#f3ece0'));
  /** Góc máy tính cho khung 16:9 cắt còn 2.39:1; khung rộng sẵn thì thu góc lại cho cùng cỡ hình, khung dọc thì mở ra. */
  const lens = (fov) => { camera.fov = camera.aspect > 2.2 ? 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.7778 / camera.aspect) * 180 / Math.PI : fov * (camera.aspect < 1 ? 1.45 : 1); };
  const look = (p, q, fov, roll = 0) => { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(q); if (roll) camera.rotateZ(roll); lens(fov); };
  const cam = (s, d, h, s2, d2, h2, fov, roll = 0) => look(tA.fromArray(toWorld(s, d, h, a)), tB.fromArray(toWorld(s2, d2, h2, b)), fov, roll);
  const near = (i, f, r, h, f2, r2, h2, fov, roll) => cam(H[i].s + f, H[i].d + r, h, H[i].s + f2, H[i].d + r2, h2, fov, roll);     // máy gắn theo con i: f trước, r phải, h cao
  const far = (i) => { const h = H[i]; Object.assign(h, { state: 'race', s: -145 + i * .1, d: 60 + i * 3, speed: 0, vd: 0, h: 0, air: 0, burst: false, stumble: 0, strides: i, stride: 0, gait: 0 }); };
  const put = (i, s, d, v, strides, vd = 0) => Object.assign(H[i], { state: 'race', s, d, speed: v, vd, h: 0, air: 0, burst: false, stumble: 0, mud: .06, strides, stride: strides % 1, gait: v > 9 ? 4 : v > 5 ? 3 : v > 0 ? 1 : 0 });
  const empty = () => { for (let i = 0; i < 12; i++) far(i); };
  /** Cả đoàn quanh S. L: [con, lệch dọc, lệch ngang]. */
  const pack = (L, S, v) => { empty(); L.forEach(([i, ds, d], j) => put(i, S + ds + .5 * Math.sin(local * .9 + j * 2.1), d + .2 * Math.sin(local * .7 + j), v, (S + ds + 200) / strideLen(v) + j * .37, .14 * Math.cos(local * .7 + j))); };
  const PACK = [[1, 0, -1.1], [6, -.7, 1.2], [3, -1.9, 3.7], [5, -1.5, -3.6], [2, -3.9, .1], [7, -4.6, 2.6], [8, -5.2, -2.4], [0, -7.2, -5], [4, -7.6, 5.1], [9, -8.6, 1.2], [10, -9.4, -1.6], [11, -11.6, 3.4]];
  const box = () => (camera.aspect < 2.2 && camera.aspect > 1 ? 1 : 0), bolt = (s, d, k = 1) => atm.lightning(tA.fromArray(toWorld(s, d, .5, a)).clone(), k);

  /** Đoạn phi: con i chạy một mình, máy quay một vòng liền từ ngang hông ra trước mặt qua cả sáu cảnh, sải vó không đứt. */
  const solo = (i, map, s0, mood, o = {}) => ({ map, mood, storm: o.storm, pre: 1.4, slow: .82, i, run(k, dt) {
    const u = clamp((T - DROP) / 9), th = mix(1.75, .46, u * u * .35 + u * .65), r = mix(6.7, 5.0, u), s = s0 + k * V0; empty(); put(i, s, 0, V0, 60 + (T - DROP) * .82 * V0 / strideLen(V0)); W.pose(dt);
    cam(s + .1 + Math.cos(th) * r, -Math.sin(th) * r, mix(1.55, .95, u), s + .25, 0, 1.34, 41, .015 * Math.sin(T * 1.3)); pp.focus = r; pp.aperture = .10; pp.speed = .28; pp.flash = k < 0 ? 0 : .85 * Math.exp(-k * 24); if (k >= 0 && !this.z) { this.z = 1; bolt(s + (o.bs ?? 30), o.bd ?? 150); } return s; } });
  /** Đoạn trang trí: máy dí sát một món trên con đang phi. */
  const detail = (i, map, s0, mood, c0, c1, o = {}) => ({ map, mood, storm: o.storm, pre: 1.2, slow: .5, i, run(k, dt) { const s = s0 + k * V0, u = ease(k / .38), c = c0.map((x, j) => mix(x, c1[j], u)); empty(); put(i, s, 0, V0, (o.ph ?? 0) + (s + 200) / strideLen(V0)); W.pose(dt); near(i, ...c, o.roll ?? 0); pp.focus = Math.hypot(c[0] - c[3], c[1] - c[4], c[2] - c[5]); pp.aperture = .10; pp.speed = .06; pp.flash = k < 0 ? 0 : .2 * Math.exp(-k * 40); return s; } });
  const lane = (i) => -9.35 + ((i + 5) % 12) * 1.7;

  const S = {
    // ---- mắt bão: rương, sét, lốc
    ring: { g: 1, slow: .55, init() { G.dim = .4; G.reset(); G.ring(-.35); }, run(k) { const u = ease(k / 2.1); look(tA.set(mix(3.6, 3.9, u), mix(.15, .34, u), mix(1.0, 2.0, u)), tB.set(mix(1.0, .5, u), mix(1.12, .84, u), mix(-1.6, -1.1, u)), mix(48, 43, u)); pp.fade = 1 - ease(k / .7); } },
    chest: { g: 1, init() { G.dim = .5; }, run(k) { const t = k + at.chest; for (let i = G.hits; i < 3; i++) if (t >= HITS[i]) G.hit([1, 3, 5][i]); const u = k / 3.44, j = .035 * Math.exp(-((t - (HITS[G.hits - 1] ?? 0)) * 7)); look(tA.set(mix(-1.5, -.6, u) + j * Math.sin(t * 61), mix(.62, .8, u) + j * Math.sin(t * 77), mix(5.2, 3.5, u)), tB.set(0, mix(1.05, .95, u), -.6), 42, -.02); } },
    open: { g: 1, init() { while (G.hits < 3) G.hit(5); G.open(); }, run(k) { const u = ease(k / 1.5); look(tA.set(mix(.9, .5, u), mix(.55, .38, u), mix(3.0, 2.7, u)), tB.set(0, mix(.7, 2.1, u), -.3), mix(46, 58, u), .03); pp.flash = ease((k - .95) / .4) * 1.4; } },
    // ---- một vòng phi qua các bản đồ
    valais: solo(1, 'valley', 1105, { storm: .12, wet: 0, exposure: 1, sunElevation: 14 }),
    markhor: solo(2, 'beach', 632, { storm: .3, wet: 0, exposure: 1.02, sunElevation: 9 }),
    bachthao: solo(3, 'paddy', 1290, { storm: .55, wet: .1, exposure: 1, sunElevation: 7 }),
    street: solo(4, 'suburb', 690, { storm: .08, wet: 0, exposure: 1, sunElevation: 16 }),
    unicorn: solo(6, 'beach', 1190, { storm: .1, wet: 0, exposure: 1, sunElevation: 3.6 }),
    fire: solo(5, 'valley', 1180, { storm: 1, wet: .5, exposure: 1.25, sunElevation: 6 }, { storm: 1110 }),
    // ---- đồ trang trí
    hair: detail(4, 'suburb', 1130, { storm: .08, wet: 0, exposure: 1, sunElevation: 12 }, [2.7, -2.0, 1.95, 1.45, 0, 1.85, 40], [2.2, -2.3, 2.05, 1.45, 0, 1.9, 38]),
    shoe: detail(4, 'suburb', 1210, { storm: .08, wet: 0, exposure: 1, sunElevation: 12 }, [2.4, -1.3, .22, .2, 0, .5, 46], [1.9, -1.5, .22, .2, 0, .5, 42]),
    ink: detail(10, 'beach', 700, { storm: .15, wet: 0, exposure: .95, sunElevation: 9 }, [1.1, -2.5, 1.3, .1, 0, 1.2, 40], [.5, -2.6, 1.35, 0, 0, 1.25, 36]),
    armor: detail(8, 'paddy', 700, { storm: .4, wet: 0, exposure: 1, sunElevation: 9 }, [3.4, -1.5, 1.0, .5, 0, 1.5, 38], [2.9, -1.7, 1.2, .5, 0, 1.55, 36]),
    wing: detail(0, 'valley', 660, { storm: .2, wet: 0, exposure: 1, sunElevation: 9 }, [3.9, -2.4, .55, .2, 0, 1.75, 46], [3.3, -2.9, .7, .1, 0, 1.8, 46]),
    // ---- cuộc đua
    burst: { map: 'valley', mood: { storm: .8, wet: .1, exposure: 1.05, sunElevation: 9 }, storm: -70, pre: 1, init() { W.buildings.openStalls(0); }, run(k, dt) {
      const q0 = k - .78; W.buildings.openStalls(q0 < 0 ? 0 : out(q0 * 5));
      for (let i = 0; i < 12; i++) { const q = Math.max(0, q0 - ((i * 5) % 7) * .025), s = 3.4 * q * q; put(i, s, lane(i), Math.min(15.5, 6.8 * q), 40 + i * .37 + s / 5.2); if (!q) { H[i].state = 'stall'; H[i].gait = 0; } }
      W.pose(dt); const u = ease(k / .78); cam(mix(9.8, 9, u) + Math.max(0, q0) * 1.5, 0, mix(.75, .55, u), 0, 0, mix(1.6, 1.75, u), 58, q0 > .9 ? .010 * Math.sin(k * 80) : 0); pp.speed = q0 > 0 ? .25 : 0; pp.focus = 8; pp.aperture = .05; return 6; } },
    pack: { map: 'beach', mood: { storm: .5, wet: 0, exposure: .88, sunElevation: 9 }, storm: 1010, pre: 1.6, slow: .8, run(k, dt) { const s = 1180 + k * 17.5; pack(PACK, s, 17.5); W.pose(dt); cam(s + mix(14.5, 10.5, k / 1.8), mix(-2.6, .2, k / 1.8), mix(1.5, 1.0, k / 1.8), s - 3, .2, 1.6, 27); pp.speed = .25; pp.focus = 12; pp.aperture = .14; return s; } },
    splash: { map: 'valley', mood: { storm: .9, wet: .9, exposure: 1.3, sunElevation: 8 }, storm: -999, pre: 1.6, slow: .38, init() { this.o = sim.obstacles.filter((o) => o.type === 'puddle').sort((x, y) => Math.abs(x.s - 700) - Math.abs(y.s - 700))[0] ?? { s: 700, d: 0, len: 4 }; this.n = 0; }, run(k, dt) {
      const o = this.o, d = clamp(o.d, -7, 7), s = o.s - 5.2 + k * V0; empty(); [[2, 0, 0], [7, -3.4, 2.1], [1, -5.5, -1.7]].forEach(([i, ds, dd], j) => put(i, s + ds, d + dd, V0, (s + ds + 200) / strideLen(V0) + j * .3)); W.pose(dt);
      if (k >= 0 && Math.floor(k * 24) > this.n) { this.n = Math.floor(k * 24); for (const f of [1.05, -.75]) { const q = H[2].s + f; if (Math.abs(q - o.s) < 4) fx.splash(tA.fromArray(toWorld(q, d + (this.n & 1 ? .22 : -.22), .04, a)), 2.2); } }
      cam(o.s + 4.4, d - 2.1, .34, o.s - 1.2 + k * 3, d + .1, 1.05, 44, .02); pp.speed = .12; pp.focus = 5; pp.aperture = .12; return s; } },
    drone: { map: 'paddy', mood: { storm: .35, wet: 0, exposure: 1, sunElevation: 6 }, storm: 1050, pre: 1.6, run(k, dt) { const s = 1270 + k * 17.5; pack(PACK.map(([i, ds, d]) => [i, ds * 1.5, d * 1.35]), s, 17.5); W.pose(dt); { const u = ease(k / 2.25); cam(s - mix(5, 17, u), mix(-14, -4, u), mix(8.5, 19, u), s + mix(-5, -2, u), .5, 0, 46, .03); } pp.speed = .12; return s; } },
    duel: { map: 'valley', mood: { storm: .6, wet: 0, exposure: .94, sunElevation: 8 }, storm: 1900, pre: 1.6, slow: .46, run(k, dt) {
      const s = 1984 + k * 18, L = mix(-.7, .75, ease(k / 1)); empty(); put(1, s, -1.15, 18, (s + 200) / strideLen(18)); put(6, s + L, 1.0, 18, (s + L + 200) / strideLen(18) + .45); put(5, s - 4.4, 3.4, 18, (s + 195) / strideLen(18)); put(2, s - 5.6, -3.6, 18, (s + 194) / strideLen(18) + .3); H[6].burst = H[1].burst = true; W.pose(dt); W.buildings.lightTower(out((s - 2000) / 6));
      cam(s + mix(7.6, 6.2, k), mix(-3.3, -2.5, k), 1.05, s + .3, .1, 1.6, 33, -.015); pp.speed = .35; pp.focus = 7; pp.aperture = .16; return s; } },
    // ---- tên phim: con dê đầu tiên chồm lên giữa mắt bão
    title: { g: 1, init() { G.dim = .5; G.reset(); G.present({ k: 'breed', i: CAST[HERO].breed, t: 5 }); G.bolt(4, -2.6, -3.4); this.z = 0; }, run(k) {
      const wide = camera.aspect > 1.2, yaw = .85, x = wide ? -2.2 : 0, u = ease(k / 6.5); if (k > 1.5 && !this.z) { this.z = 1; G.bolt(5, wide ? 3 : 1.5, -6); }
      horses.setPose(HERO, { x, y: 0, z: -.4, yaw, pitch: 0, speed: 0, vd: 0, h: 0, strides: 0, state: 'race', stumble: 0, burst: 0, mud: 0, look: .1 * Math.sin(k * .8) }); horses.play(HERO, 'rear', clamp((k - .1) / 3.3) * 3.3, k < 3.3 ? 1 : 1 - ease((k - 3.3) / .35));
      const z = (wide ? mix(6.4, 7.3, u) : mix(8.4, 9.2, u)); look(tA.set(wide ? mix(.35, 0, u) : .3, mix(.5, .75, u), z), tB.set(wide ? 0 : 0, wide ? mix(1.55, 1.45, u) : mix(2.3, 2.2, u), 0), 38); pp.flash = k < 0 ? 0 : 1.1 * Math.exp(-k * 7) + (this.z ? .35 * Math.exp(-(k - 1.5) * 9) : 0); pp.fade = ease((k - 6.7) / .7); } },
  };
  function cutTo(name) {
    const c = S[name]; cur = name; for (let i = 0; i < 12; i++) horses.play(i, 'idle', 0, 0); c.z = 0;
    if (c.g) { if (!G.on) { G.enter(HERO, wear[HERO]); G.film = () => { pp.letterbox = box(); S[cur].run(local); }; } c.init?.(); post.cut(); return; }
    if (G.on) { G.film = null; G.dim = 1; G.leave(); } W.storm = c.storm ?? -999; Object.assign(pp, { speed: 0, aperture: 0, focus: 8, fade: 0, flash: 0, letterbox: box() }); horses.settle(); c.init?.(); atm.setMood({ sun: 1, ...c.mood, now: true }); W.veg.group.visible = true;
    const n = Math.round((c.pre || 0) * 20), T0 = T; for (let i = n; i > 0; i--) { local = -i / 20; T = T0 + local; const fs = c.run(local, 1 / 20); if (post.quality !== 0) W.update(1 / 20, fs); } T = T0; post.cut();   // chạy đà để bụi và mưa đã có sẵn khi cắt cảnh
  }
  // ---------- chữ
  const shade = (blur, c = 'rgba(0,0,0,.75)') => { g.shadowBlur = blur; g.shadowColor = c; }, font = (w, px, f = 'VB Text') => { g.font = `${w} ${px}px "${f}",sans-serif`; }, track = (x) => { if ('letterSpacing' in g) g.letterSpacing = x + 'px'; };
  function draw(t) {
    const w = overlay.width, h = overlay.height, r = w / h, tall = r < 1, u = tall ? w / 1080 * 1.5 : Math.min(w / 1920, h / 804), bar = r < 2.2 && r > 1 ? (h - w / 2.39) / 2 : 0, y1 = h - bar; g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3ece0';
    for (const [a0, a1, s] of LINES) if (t > a0 && t < a1) { g.globalAlpha = ease((t - a0) / .35) * ease((a1 - t) / .25); font(600, 50 * u); shade(18 * u); track(.8 * u); if (tall && s.length > 24) { const m = s.split(' '), c = Math.ceil(m.length / 2); g.fillText(m.slice(0, c).join(' '), w / 2, h * .78); g.fillText(m.slice(c).join(' '), w / 2, h * .78 + 62 * u); } else g.fillText(s, w / 2, tall ? h * .78 : y1 - 84 * u); }
    const k = t - at[cur], card = CARD[cur], slam = SLAM[cur], mx = tall ? 70 * u : 96 * u; g.textAlign = 'left'; track(0);
    if (card) { const q = out(k / .16); g.globalAlpha = clamp(k / .06); shade(26 * u); font(700, 116 * u * mix(1.16, 1, q), 'VB Display'); g.fillText(card[0].toUpperCase(), mx, y1 - (tall ? h * .16 : 142 * u)); font(500, 46 * u); g.globalAlpha = ease((k - .1) / .2); g.fillText(card[1] || MAPS[W.map].name, mx + 4 * u, y1 - (tall ? h * .16 : 142 * u) + 84 * u); }
    if (slam) { const q = out(k / .13); g.globalAlpha = clamp(k / .04); shade(34 * u); font(700, (tall ? 210 : 270) * u * mix(1.22, 1, q), 'VB Display'); g.fillText(slam.toUpperCase(), mx, y1 - (tall ? h * .16 : 170 * u)); }
    if (cur === 'title' && k > 1.5) {
      const q = k - 1.5, z = mix(1.12, 1, out(q / 1.2)), lw = (tall ? w * .84 : 800 * u) * z, lh = lw * 296 / 660, cx = tall ? w / 2 : w * .69, cy = tall ? h * .24 : h * .43; g.textAlign = 'center'; g.globalAlpha = ease(q / .18); shade(44 * u, 'rgba(10,4,0,.7)'); g.drawImage(logo, cx - lw / 2, cy - lh / 2, lw, lh);
      shade(14 * u); font(500, (tall ? 46 : 52) * u); track(1.5 * u); g.globalAlpha = ease((q - .9) / .5); g.fillText('Chọn một con. Chạy trước cơn bão.', cx, cy + lh * .62); const e = 1 - ease((k - 6.7) / .6); if (e < 1) { g.globalCompositeOperation = 'destination-in'; g.globalAlpha = e; g.shadowBlur = 0; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } }
    g.globalAlpha = 1; g.shadowBlur = 0; track(0);
  }
  const api = {
    overlay, cuts: CUTS, get shot() { return cur; }, mapOf: (n) => S[n]?.map,
    start() { W.setup(3); wear.forEach((w, i) => horses.wear(i, w)); cur = ''; overlay.style.display = 'block'; const q = Math.min(2, devicePixelRatio || 1); api.size(innerWidth * q, innerHeight * q); },
    size(w, h) { overlay.width = w; overlay.height = h; },
    stop() { if (G.on) { G.film = null; G.dim = 1; G.leave(); } cur = ''; overlay.style.display = 'none'; W.storm = undefined; for (let i = 0; i < 12; i++) horses.play(i, 'idle', 0, 0); W.buildings.lightTower(0); W.buildings.openStalls(0); atm.breakOpen(0); Object.assign(pp, { letterbox: 0, fade: 0, aperture: 0, speed: 0, flash: 0 }); undress(); W.setEnv({}, true); post.cut(); },
    /** Tính và vẽ khung hình tại giây t; dt là khoảng cách tới khung trước. */
    frame(t, dt) {
      T = t; let n = CUTS[0]; for (const c of CUTS) if (t >= c[1] - 1e-6 && c[0] !== 'end') n = c; if (n[0] !== cur) cutTo(n[0]); const c = S[cur], sl = c.slow || 1; local = (t - n[1]) * sl;
      if (c.g) G.tick(dt * sl); else { const fs = c.run(local, dt * sl); W.update(dt * sl, fs); W.render(dt); } draw(t);
    },
  };
  return api;
}
