// Đạo cụ riêng của từng bản đồ (models/maps.py dựng bằng sculta). buildings.js gọi dress() khi dựng cảnh; vật liệu, LOD và tầm nhìn dùng chung với công trình.
import * as THREE from 'three';
import { frame, toWorld, height, BRIDGE } from './course.js';

const D90 = Math.PI / 2;
/** Cạnh đường đặt được nhà cửa: tránh trại ngựa, cầu, khán đài. */
const OPEN = (s, m = 0) => (s > 345 + m && s < BRIDGE.s0 - 22 - m) || (s > BRIDGE.s1 + 22 + m && s < 1615 - m);

/** b = { P, at, inst, g1, single, chunks, flame, txt, R, quality, update }: bộ công cụ của buildings.js. */
export function dress(map, b) {
  const { P, at, R, inst, g1, chunks, quality } = b, lists = {}, live = [];
  const put = (n, s, d, yaw = 0, sc = 1, h = null) => { const m = at(s, d, yaw, sc, h); (lists[n] ??= []).push({ s, m }); return m; };
  const flush = (L = 320, far = {}) => { for (const n in lists) { const by = {}; for (const o of lists[n]) (by[Math.floor(o.s / L)] ??= []).push(o.m); for (const k in by) { const lo = P[n + '_lod'] && g1(n + '_lod'); inst(g1(n), by[k], { name: n, s: (+k + .5) * L, r: far[n] || 420, lo, near: quality >= 2 ? 40 : 10, cast: n !== 'wires' && n !== 'hotel' }); chunks[chunks.length - 1].half = L / 2; } delete lists[n]; } };
  const side = (d) => (d > 0 ? D90 : -D90);                             // quay mặt vào đường
  if (map === 'beach') {
    for (let s = 350; s < 1625; s += 7.5) { if (!OPEN(s) || R() < .22) continue; const d = 19.5 + R() * 9, q = (R() * 3) | 0; put('parasol' + q, s, d, R() * 6, .95 + R() * .15); for (const e of [-1, 1]) if (R() < .85) put('lounger', s + e * .95, d + .4, -D90 + (R() - .5) * .25); }
    for (let s = 372; s < 1610; s += 74 + R() * 40) { if (!OPEN(s, 4)) continue; const m = put('boat', s, 33.5 + R() * 3, D90 + Math.PI + (R() - .5) * .9, .85 + R() * .3); m.multiply(new THREE.Matrix4().makeRotationZ((R() < .5 ? -1 : 1) * .14)); for (let i = 0; i < 3; i++) if (R() < .8) put('basket', s + 6 + i * 2.6, 32 + R() * 4, R() * 6, 1, null).multiply(R() < .4 ? new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, .62, 0) : new THREE.Matrix4()); }
    for (const [s, d] of [[430, -23], [560, 25], [742, -24], [1090, 25], [1235, -23], [1385, 26], [1520, -24]]) put('beachbar', s, d, side(d) + (R() - .5) * .3);
    for (const [s, d] of [[486, 27], [812, 27], [1158, 28], [1450, 28]]) put('guard', s, d, side(d) + Math.PI);
    for (const [s, d, y] of [[395, -150, 0], [520, -118, .2], [610, -165, -.1], [765, -130, .1], [1075, -140, .1], [1190, -112, -.2], [1320, -158, 0], [1430, -120, .15], [1570, -150, 0]]) put('hotel', s, d, side(d) + y, .8 + R() * .55);
    for (let i = 0; i < 9; i++) put('lamp', 372 + i * 58, -14.4, -D90); for (let i = 0; i < 9; i++) put('lamp', 1062 + i * 60, -14.4, -D90);
    // ghe neo ngoài khơi, bập bềnh theo sóng
    const sea = []; for (let i = 0; i < 26; i++) { const s = 120 + i * 78 + R() * 40, d = 74 + Math.pow(R(), 1.5) * 260; const [x, , z] = toWorld(s, d); sea.push({ x, z, yaw: R() * 6.28, k: .9 + R() * .5, p: R() * 6.28 }); }
    const far = inst(g1('boat_lod'), sea.map(() => new THREE.Matrix4()), { name: 'sea-boats' }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(); far.frustumCulled = false; far.castShadow = false;
    live.push((t) => { sea.forEach((o, i) => { E.set(.045 * Math.sin(t * .9 + o.p), o.yaw, .06 * Math.sin(t * 1.15 + o.p * 2)); far.setMatrixAt(i, M.compose(V.set(o.x, BRIDGE.water - .55 + .12 * Math.sin(t * .8 + o.p), o.z), Q.setFromEuler(E), S.setScalar(o.k))); }); far.instanceMatrix.needsUpdate = true; });
  } else if (map === 'suburb') {
    for (const e of [-1, 1]) for (let s = 352; s < 1605;) { if (!OPEN(s, 3) || R() < .10) { s += 6 + R() * 7; continue; } const q = (R() * 5) | 0, w = [5, 4.4, 5.6, 4.8, 6][q]; put('tube' + q, s + w / 2, e * 19.2, side(e)); s += w + (R() < .7 ? .06 : 2.6); }
    // dãy nhà phía sau, thưa và to nhỏ khác nhau
    for (let i = 0; i < 230; i++) { const s = 340 + R() * 1290, e = R() < .5 ? -1 : 1, a = 42 + R() * R() * 150; if (!OPEN(s, -8)) continue; put('tube' + ((R() * 5) | 0), s, e * a, side(e) + (R() < .3 ? Math.PI : 0) + (R() - .5) * .2, .95 + R() * .3); }
    for (const [s, d] of [[470, -210], [680, 235], [840, -190], [1120, 220], [1260, -230], [1410, 200], [1540, -215]]) put('hotel', s, d, side(d), 1 + R() * .5);
    { const F = {}, G = {}; for (let s = 320; s < 1620; s += 40) { put('pole', s, -14.2, 0); if (s + 40 > 1620) break; frame(s, F); const a = toWorld(s, -14.2), c = toWorld(s + 40, -14.2), L = Math.hypot(c[0] - a[0], c[2] - a[2]), y0 = height(a[0], a[2]), y1 = height(c[0], c[2]), M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan2(y1 - y0, L), Math.atan2(c[0] - a[0], c[2] - a[2]), 0, 'YXZ')); M.scale(new THREE.Vector3(1, 1, L / 40)).setPosition(a[0], y0, a[2]); (lists.wires ??= []).push({ s, m: M }); } }
    for (let s = 335; s < 1620; s += 36) if (OPEN(s, -10)) put('lamp', s, 14.0, D90);
    for (let s = 350; s < 1610; s += 9) for (const e of [-1, 1]) { if (!OPEN(s, 4)) continue; const r = R(); if (r < .5) { const n = 1 + ((R() * 4) | 0); for (let i = 0; i < n; i++) put('moto' + ((R() * 3) | 0), s + i * .85, e * (17.2 + R() * .3), side(e) + (R() - .5) * .3); } else if (r < .62) put('stall', s + 2, e * 16.9, side(e)); }
  } else if (map === 'paddy') {
    const zone = (s) => s > 350 && s < 1590 && OPEN(s, 2);
    for (let i = 0; i < 46; i++) { const s = 345 + R() * 1240, e = R() < .5 ? -1 : 1, a = 19 + R() * R() * 60; if (!zone(s)) continue; put('haystack', s, e * a, R() * 6, .8 + R() * .45, -.35); }
    for (const [s, d, y] of [[392, -34, .1], [424, 40, -.1], [452, -52, .3], [735, 36, 0], [770, 58, .2], [812, -38, -.2], [1080, -36, 0], [1112, -60, .2], [1340, 38, 0], [1374, 60, -.2], [1498, -40, .1], [1536, -64, 0], [1560, 42, 0]]) put('nha', s, d, side(d) + y, 1, -.45);
    for (const [s, d] of [[408, -17.2], [752, 17.2], [1095, -17.2], [1356, 17.2]]) put('conglang', s, d + Math.sign(d) * 1.2, side(d));
    for (let i = 0; i < 26; i++) { const s = 350 + R() * 1230, e = R() < .5 ? -1 : 1; if (!zone(s)) continue; const a = 20 + R() * 34; put('buffalo', s, e * a, R() * 6.28, .95 + R() * .18, -.52); if (R() < .5) put('farmer0', s + 1.6, e * a + .8, R() * 6.28, 1, -.52); }
    for (let i = 0; i < 90; i++) { const s = 350 + R() * 1230, e = R() < .5 ? -1 : 1; if (!zone(s)) continue; const n = 1 + ((R() * 4) | 0), a = 19.5 + R() * R() * 50, y = R() * 6.28; for (let k = 0; k < n; k++) put(R() < .72 ? 'farmer1' : 'farmer0', s + k * 1.5, e * (a + R() * 1.6), y + (R() - .5) * .5, .94 + R() * .1, -.52); }
    for (let i = 0; i < 16; i++) { const s = 350 + R() * 1230, e = R() < .5 ? -1 : 1; if (zone(s)) put('scarecrow', s, e * (21 + R() * 45), side(e) + R(), 1, -.5); }
    for (let i = 0; i < 70; i++) { const s = 350 + R() * 1230, e = R() < .5 ? -1 : 1; if (!zone(s)) continue; const a = 14.6 + R() * 1.2; for (let k = 0; k < 4 + R() * 5; k++) put('sheaf', s + k * .8, e * a, R() * 6, .8 + R() * .35); }
    for (let s = 340; s < 1610; s += 40) if (OPEN(s, -14)) put('pole', s, 15.4, 0, .92);
  }
  flush(320, { hotel: 1500, wires: 520, pole: 520, tube0: 640, tube1: 640, tube2: 640, tube3: 640, tube4: 640, nha: 620, haystack: 520, boat: 460, moto0: 170, moto1: 170, moto2: 170, stall: 220, lounger: 200, sheaf: 170, farmer0: 260, farmer1: 260, scarecrow: 260 });
  return (t) => { for (const f of live) f(t); };
}
