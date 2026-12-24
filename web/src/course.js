// Đường chạy VÓ BÃO: nguồn sự thật duy nhất về hình học. s = mét dọc đường (0..2000), d = mét ngang (+ = bên PHẢI hướng chạy).
// Hướng chạy là +Z, Y lên, đơn vị mét. Vì +Z là trước và +Y là trên nên "bên phải" là -X.
export const LENGTH = 2000, HALF_W = 11, GATES = [500, 1000, 1500, 2000], GATE_PASS = [9, 6, 3];
export const S_MIN = -160, S_MAX = 2260;
export const BRIDGE = { s0: 912, s1: 1008, water: -9 };           // cầu gỗ qua sông
export const ZONES = [                                            // vùng cảnh
  { id: 'farm', s0: -160, s1: 400 }, { id: 'forest', s0: 400, s1: 900 }, { id: 'river', s0: 900, s1: 1020 },
  { id: 'meadow', s0: 1020, s1: 1600 }, { id: 'arena', s0: 1600, s1: 2260 }];
/** Bản đồ đua: tên, phần đường nhựa phẳng mỗi chặng (share), mực nước dưới cầu. idx dùng trong shader. */
export const MAPS = {
  valley: { idx: 0, name: 'Thung lũng', share: .30, water: -9, note: 'cánh đồng, rừng thông và triền núi' },
  beach: { idx: 1, name: 'Bãi biển', share: .38, water: -1.5, note: 'chạy sát mép nước, đường ven biển' },
  suburb: { idx: 2, name: 'Ngoại ô', share: .70, water: -4.6, note: 'nhà ống, cột điện, cao tốc mới' },
  paddy: { idx: 3, name: 'Đồng lúa', share: .22, water: -3.6, note: 'ruộng nước, đường làng nhiều ổ gà' } };
export let MAP = 'valley';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const cx = (z) => (MAP === 'beach' ? 34 * Math.sin((z - 250) * 2 * Math.PI / 1500) : MAP === 'suburb' ? 24 * Math.sin((z - 250) * 2 * Math.PI / 900) : MAP === 'paddy' ? 38 * Math.sin((z - 250) * 2 * Math.PI / 800) : 42 * Math.sin((z - 250) * 2 * Math.PI / 1150)) * smooth(250, 520, z) * (1 - smooth(1450, 1720, z));
const cy = (z) => (MAP !== 'valley' ? 0 : 1) * (5 * smooth(420, 800, z) - 3 * smooth(780, 900, z) + 7 * smooth(1040, 1290, z) - 7 * smooth(1330, 1620, z));
const N = (S_MAX - S_MIN) * 2 + 1, tab = new Float32Array(N * 3);   // bảng mỗi 0.5 m theo cung
function table() { let z = 0; const st = (dir, i0) => { z = 0; for (let i = i0; i >= 0 && i < N; i += dir) { tab.set([cx(z), cy(z), z], i * 3); const e = .01, dx = (cx(z + e) - cx(z - e)) / (2 * e), dy = (cy(z + e) - cy(z - e)) / (2 * e); z += dir * .5 / Math.hypot(1, dx, dy); } }; const i0 = -S_MIN * 2; st(1, i0); st(-1, i0); }
table();
/** Đổi bản đồ: tính lại tim đường. Sau đó phải dựng lại địa hình, cây, nước và công trình. */
export function setMap(id) { MAP = MAPS[id] ? id : 'valley'; BRIDGE.water = MAPS[MAP].water; table(); return MAP; }
const get = (s, k) => { const f = Math.min(N - 1.001, Math.max(0, (s - S_MIN) * 2)), i = f | 0, u = f - i; return tab[i * 3 + k] * (1 - u) + tab[i * 3 + 3 + k] * u; };
/** Tâm đường + hướng tại s: {x,y,z, yaw, pitch}. yaw dùng cho rotation.y của vật nhìn về +Z. */
export function frame(s, o = {}) {
  o.x = get(s, 0); o.y = get(s, 1); o.z = get(s, 2);
  const dx = get(s + 1, 0) - get(s - 1, 0), dy = get(s + 1, 1) - get(s - 1, 1), dz = get(s + 1, 2) - get(s - 1, 2);
  o.yaw = Math.atan2(dx, dz); o.pitch = -Math.atan2(dy, Math.hypot(dx, dz)); return o;
}
const F = {};
/** (s,d,h) -> [x,y,z] thế giới; h cao so với mặt đường. */
export function toWorld(s, d = 0, h = 0, out = []) { const f = frame(s, F); out[0] = f.x - Math.cos(f.yaw) * d; out[1] = f.y + h; out[2] = f.z + Math.sin(f.yaw) * d; return out; }
/** (x,z) -> {s,d} gần đúng (đủ tốt trong ~400 m quanh đường). */
export function toCourse(x, z, o = {}) {
  let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m * 3 + 2] < z) lo = m; else hi = m; }
  let s = S_MIN + lo / 2 + .5 * (z - tab[lo * 3 + 2]) / (tab[hi * 3 + 2] - tab[lo * 3 + 2]);
  for (let k = 0; k < 2; k++) { const f = frame(s, F); s += (x - f.x) * Math.sin(f.yaw) + (z - f.z) * Math.cos(f.yaw); }
  const f = frame(s, F); o.s = s; o.d = -(x - f.x) * Math.cos(f.yaw) + (z - f.z) * Math.sin(f.yaw); return o;
}
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
export const fbm = (x, y, n = 4) => { let a = .5, r = 0; for (let i = 0; i < n; i++) { r += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return r; };
const C = {};
/** Độ cao địa hình tại (x,z). Phẳng quanh đường, nông trại và khán đài; sông cắt ngang ở cầu; đồi rồi núi ở xa. */
export function height(x, z) {
  const c = toCourse(x, z, C), s = c.s, ad = Math.abs(c.d), base = get(Math.min(S_MAX, Math.max(S_MIN, s)), 1);
  const mid = (BRIDGE.s0 + BRIDGE.s1) / 2 + 14 * Math.sin(x * .02), r = Math.abs(z - (get(mid, 2))), v = 1 - smooth(14, 44, r);   // lòng sông
  const flat = MAP === 'beach' && c.d > 0 ? 28 + 30 * smooth(1560, 1680, s) : 28 + 85 * (1 - smooth(330, 460, s)) + 75 * smooth(1560, 1680, s);
  const hill = smooth(flat, flat + 130, ad);
  if (MAP !== 'valley') {
    let y = base;
    if (MAP === 'beach') { const e = flat - 6; y += c.d > 0 ? (fbm(x * .05, z * .05, 3) - .45) * .8 * smooth(15, 26, ad) * (1 - smooth(e, e + 20, ad)) - 2.6 * smooth(e, e + 34, ad) - 9 * smooth(e + 30, e + 240, ad) : (fbm(x * .022, z * .022, 4) - .38) * 7 * smooth(flat, flat + 60, ad) + Math.pow(smooth(200, 1000, ad), 1.4) * 150 * fbm(x * .003 + 8, z * .003 + 5, 4); }
    else if (MAP === 'paddy') y += -.55 * smooth(flat - 11.5, flat - 9.5, ad) + (fbm(x * .02, z * .02, 2) - .5) * .12 * smooth(20, 40, ad);
    else y += (fbm(x * .008 + 3, z * .008, 3) - .45) * 7 * smooth(flat + 50, flat + 260, ad) + Math.pow(smooth(320, 1100, ad), 1.5) * 70 * fbm(x * .003 + 8, z * .003 + 5, 4);
    return y * (1 - v) + Math.min(y, BRIDGE.water - 2.2 + .8 * noise(x * .1, z * .1)) * v;
  }
  let h = base + (fbm(x * .011 + 3, z * .011, 4) - .42) * 26 * hill + (fbm(x * .06, z * .06, 3) - .45) * 1.6 * smooth(16, 40, ad);
  h += Math.pow(smooth(260, 1100, ad), 1.4) * (120 + 330 * fbm(x * .0022 + 8, z * .0022 + 5, 5));
  return h * (1 - v) + Math.min(h, BRIDGE.water - 3.2 + .8 * noise(x * .1, z * .1)) * v;
}
/** true nếu mặt đường ở s là cầu (không có đất bên dưới). */
export const onBridge = (s) => s > BRIDGE.s0 && s < BRIDGE.s1;

/** Độ lún của hố sụt / ổ gà tại (s, d): mét, âm = thấp hơn mặt đường. Cùng công thức với dip() trong native/race.cpp; all = tính cả ổ gà. */
export function dip(list, s, d, all = true) { let h = 0; for (const o of list) { if (o.type === 'puddle' || (!all && o.type !== 'sinkhole') || Math.abs(s - o.s) > o.len / 2 || Math.abs(d - o.d) > o.w / 2) continue; h = Math.min(h, -o.depth * (1 - smooth(.25, 1, Math.hypot((s - o.s) * 2 / o.len, (d - o.d) * 2 / o.w)))); } return h; }
