// Yên cương + kỵ sĩ + đèn than hồng. Đo bề mặt ngựa (SDF) -> viết models/tack.sculta -> sculta dựng khối -> đóng gói public/models/tack.glb
// node models/tack.mjs     (cần sculta CLI; mọi khối đều do sculta tạo)
import fs from 'fs'; import { execFileSync } from 'child_process'; import * as T from 'three';
process.env.VOX ??= '.006'; const S = await import('../tools/horse_sculpt.mjs');
const SCULTA = process.env.SCULTA || '/home/user/tools/sculta/target/release/sculta', RAW = '/tmp/horse/tack_raw.glb';
S.build(); fs.mkdirSync('/tmp/horse', { recursive: true });
// ---- công cụ: toạ độ ngựa (x phải-trái, y lên, z trước) -> sculta (x, -z, y)
const L = [], f = (v) => v.toFixed(4), V = (p) => `(${f(p[0])},${f(-p[2])},${f(p[1])})`, vs = (a) => '[' + a.map(V).join(',') + ']', mir = (p) => [-p[0], ...p.slice(1)];
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), len = (a) => Math.hypot(...a), nor = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const marchTo = (p, c) => { if (S.sample(...p) < .02) return [...p]; const d = sub(c, p), l = len(d), n = Math.ceil(l / .002); for (let i = 0; i <= n; i++) { const q = add(p, d, i / n); if (S.sample(...q) < .004) return q; } return [...p]; };
const axisOf = (p) => { if (p[2] > 1.15 && p[1] > 1.6) { const c = Math.cos(S.HEAD.a), s = Math.sin(S.HEAD.a), t = (p[1] - S.HEAD.o[0]) * s + (p[2] - S.HEAD.o[1]) * c; const v = -.085; return [0, S.HEAD.o[0] + t * s + v * c, S.HEAD.o[1] + t * c - v * s]; } return [0, 1.25, p[2]]; };
const proj = (p, off, c) => { let q = marchTo(p, c || axisOf(p)); for (let i = 0; i < 12; i++) { const s = q[0] < 0 ? -1 : 1, g = S.grad(Math.abs(q[0]), q[1], q[2], .008), d = Math.max(-.02, Math.min(.02, S.sample(...q))); q = [q[0] - s * g[0] * d * .8, q[1] - g[1] * d * .8, q[2] - g[2] * d * .8]; } const n = nrmAt(q); return add(q, n, off); };
const nrmAt = (q) => { const s = q[0] < 0 ? -1 : 1, g = S.grad(Math.abs(q[0]), q[1], q[2], .01); return [s * g[0], g[1], g[2]]; };
const resamp = (P, n, closed) => { const Q = closed ? [...P, P[0]] : P, c = new T.CatmullRomCurve3(Q.map((p) => new T.Vector3(...p)), false, 'centripetal'); return Array.from({ length: n }, (_, i) => c.getPointAt(i / (closed ? n : n - 1)).toArray()); };
const hp = (x, t, v) => { const c = Math.cos(S.HEAD.a), s = Math.sin(S.HEAD.a); return [x, S.HEAD.o[0] + t * s + v * c, S.HEAD.o[1] + t * c - v * s]; };
const out = (n, e, m, sm = 50) => L.push(`${n} = ${e} | mat("${m}") | smooth(${sm})`);
// dây da: dải phẳng áp sát mặt
const strap = (n, P, w, off, t, m, seg, closed = false, raw = false) => { let c = resamp(P, seg, closed); if (!raw) c = c.map((p) => proj(p, off)); const N = c.length, A = [[], [], []]; c.forEach((p, i) => { const a = c[closed ? (i + N - 1) % N : Math.max(0, i - 1)], b = c[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], s = nor(cross(nor(sub(b, a)), nrmAt(p))); [-.5, 0, .5].forEach((u, k) => A[k].push(raw ? add(p, s, u * w) : proj(add(p, s, u * w), off + (u ? 0 : t * .3)))); }); const rows = closed ? c.map((_, i) => A.map((r) => r[i])) : c.map((_, i) => A.map((r) => r[i])); if (closed) rows.push(rows[0].map((p) => add(p, [0, 0, 1e-4]))); out(n, `sheet([${rows.map(vs).join(',')}],t=${f(t)})`, m); };
const tubeS = (n, P, r, m, segs = 8, extra = '') => out(n, `sweep(circle2d(1,segs=${segs}),${vs(P)},scales=[${P.map((_, i) => f(Array.isArray(r) ? r[i] : r)).join(',')}],cap="round")${extra}`, m, 80);
const both = (fn) => { fn('L', (p) => p); fn('R', mir); };
// khối hữu cơ: elip + ống thon, trộn mượt
const E = (c, r, pitch = 0, yaw = 0) => `sphere(1,segs=24)|scale(${f(r[0])},${f(r[2])},${f(r[1])})|rot(${f(-pitch)},0,${f(yaw)})|move(${f(c[0])},${f(-c[2])},${f(c[1])})`;
const Tb = (P) => `sweep(circle2d(1,segs=12),${vs(P)},scales=[${P.map((p) => f(p[3])).join(',')}],cap="round")`;
let uid = 0; const organic = (n, list, vox, ratio, m) => { let e = ''; list.forEach(([s, k], i) => { const id = `_s${uid++}`; L.push(`${id} = ${s}`); e = i ? (k < 0 ? `${e} | smooth_cut(${id},${f(-k)},voxel_size=${vox})` : `${e} | smooth_add(${id},${f(k)},voxel_size=${vox})`) : id; }); out(n, `${e}${ratio < 1 ? ` | decimate(ratio=${ratio})` : ''}`, m, 180); };
const LOD = +(process.env.TACK_LOD || 1);

// ================= KỴ SĨ (tư thế "hai điểm": đứng trên bàn đạp, lưng gần ngang) =================
export const J = { hip: [.09, 1.85, .14], knee: [.205, 1.575, .415], ankle: [.292, 1.285, .185], toe: [.292, 1.235, .345], pelvis: [0, 1.85, .14], chest: [0, 1.945, .38], neck: [0, 2.04, .59], head: [0, 2.155, .73], sho: [.165, 1.99, .555], elb: [.222, 1.745, .515], wri: [.088, 1.838, .722], hand: [.066, 1.848, .772] };
const seg = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), P4 = (p, r) => [...p, r];
{ // áo lụa: thân, vai, tay áo phồng
  const a = [[E([0, 1.955, .40], [.158, .112, .19], 22), 0], [E([0, 1.885, .22], [.142, .108, .16], 14), .06], [E([0, 2.0, .535], [.165, .078, .085], 20), .05], [E([0, 2.018, .45], [.10, .072, .16], 20), .05]];
  both((s, m) => { a.push([Tb([P4(m(J.sho), .060), P4(m(seg(J.sho, J.elb, .35)), .058), P4(m(seg(J.sho, J.elb, .75)), .053), P4(m(add(J.elb, [0, .012, .004])), .047)]), .04]); a.push([Tb([P4(m(add(J.elb, [0, .012, .004])), .047), P4(m(seg(J.elb, J.wri, .4)), .050), P4(m(seg(J.elb, J.wri, .8)), .041), P4(m(J.wri), .030)]), .02]); });
  a.push([Tb([[0, 2.03, .585, .062], [0, 2.065, .625, .054]]), .02]);
  // nếp vải lớn
  both((s, m) => { a.push([Tb([P4(m([.13, 1.93, .30]), .006), P4(m([.165, 1.965, .44]), .011), P4(m([.168, 1.985, .52]), .006)]), .025]); a.push([Tb([P4(m([.10, 1.985, .28]), .005), P4(m([.115, 2.03, .42]), .010), P4(m([.13, 2.045, .52]), .005)]), .022]); a.push([Tb([P4(m([.145, 1.86, .24]), .005), P4(m([.150, 1.885, .36]), .010), P4(m([.150, 1.92, .47]), .005)]), .022]); });
  organic('silk', a, .0085, .11 * LOD, 'silk');
}
{ // quần trắng
  const a = [[E([0, 1.845, .125], [.142, .108, .13], 8), 0]];
  both((s, m) => { a.push([E(m([.072, 1.845, .055]), [.074, .090, .088], 10), .04]); a.push([Tb([P4(m(add(J.hip, [.006, -.010, .015])), .092), P4(m(seg(J.hip, J.knee, .4)), .083), P4(m(seg(J.hip, J.knee, .8)), .063), P4(m(J.knee), .056)]), .04]); a.push([E(m(add(J.knee, [.004, .006, .012])), [.050, .050, .052]), .02]); a.push([Tb([P4(m(J.knee), .053), P4(m(seg(J.knee, J.ankle, .18)), .053), P4(m(seg(J.knee, J.ankle, .34)), .052)]), .025]); });
  organic('breeches', a, .0085, .10 * LOD, 'breeches');
}
both((s, m) => {
  const a = [[Tb([P4(m(seg(J.knee, J.ankle, .22)), .056), P4(m(seg(J.knee, J.ankle, .45)), .0565), P4(m(seg(J.knee, J.ankle, .75)), .046), P4(m(J.ankle), .040)]), 0], [Tb([P4(m(add(J.ankle, [0, -.012, -.012])), .037), P4(m(seg(J.ankle, J.toe, .5)), .036), P4(m(J.toe), .034), P4(m(add(J.toe, [0, -.008, .035])), .024)]), .022], [E(m(add(J.ankle, [0, -.042, -.012])), [.028, .018, .032], -14), .012]];
  organic('boot' + s, a, .0065, .11 * LOD, 'boot');
  // cổ ủng nâu
  // găng: nắm tay cầm cương
  const h = J.hand, g = [[E(m(h), [.026, .038, .036], 15), 0], [Tb([P4(m(J.wri), .031), P4(m(seg(J.wri, h, .5)), .030)]), .015]];
  for (let i = 0; i < 4; i++) g.push([Tb([P4(m(add(h, [.020, .026 - i * .0175, .018])), .0088), P4(m(add(h, [.006, .025 - i * .0175, .040])), .0095), P4(m(add(h, [-.018, .022 - i * .0175, .030])), .0085)]), .006]);
  g.push([Tb([P4(m(add(h, [.004, .038, -.004])), .011), P4(m(add(h, [-.006, .045, .024])), .0095)]), .007]);
  organic('glove' + s, g, .0055, .22 * LOD, 'glove');
});
{ // đầu: mặt thật dưới mũ
  const h = J.head, p = (x, y, z) => [x, h[1] + y, h[2] + z];
  const a = [[E(p(0, .012, -.008), [.071, .098, .084]), 0], [E(p(0, -.050, .040), [.050, .052, .044], -10), .03], [E(p(0, -.096, .066), [.021, .016, .018]), .016], [E(p(0, .012, .068), [.050, .012, .016]), .016],
    [Tb([[...p(0, .000, .082), .0085], [...p(0, -.022, .097), .0098], [...p(0, -.039, .108), .0125]]), .008], [E(p(0, -.0655, .088), [.023, .0062, .011]), .006], [E(p(0, -.0790, .085), [.020, .0068, .011]), .006], [Tb([[...p(-.026, -.0715, .088), .0024], [...p(0, -.0722, .101), .0024], [...p(.026, -.0715, .088), .0024]]), -.003]];
  both((s, m) => { a.push([E(m(p(.044, -.026, .058)), [.019, .015, .019]), .018]); a.push([E(m(p(.0125, -.0425, .095)), [.0085, .0075, .010]), .004]); a.push([E(m(p(.071, -.018, -.006)), [.007, .027, .017], 10), .005]); a.push([Tb([P4(m(p(.058, -.050, -.008)), .015), P4(m(p(.034, -.086, .050)), .013)]), .018]); a.push([Tb([P4(m(p(.024, -.052, .086)), .003), P4(m(p(.034, -.078, .070)), .002)]), -.008]); });
  a.push([Tb([[0, 2.035, .595, .050], [0, 2.085, .665, .049], [...p(0, -.03, -.02), .052]]), .03]);
  organic('face', a, .0048, .20 * LOD, 'skin');
  organic('helmet', [[E(p(0, .045, -.012), [.094, .092, .118], 6), 0], [E(p(0, .012, -.045), [.088, .070, .080]), .03], [E(p(0, -.085, .06), [.12, .085, .16], 12), -.012], [E(p(0, -.10, -.02), [.13, .075, .2], 10), -.012]], .0068, .13 * LOD, 'cap');
  // lưỡi trai
  const R = []; for (let j = 0; j < 4; j++) { const r = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1, an = u * 1.15, k = j / 3; r.push(p(Math.sin(an) * (.092 + .012 * k), .038 - .010 * u * u - k * (.012 + .012 * u * u) + .006 * k, .012 + Math.cos(an) * (.094 + k * .062))); } R.push(r); } out('peak', `sheet([${R.map(vs).join(',')}],t=0.005)`, 'peak');
  // kính bảo hộ
  const G = []; for (let j = 0; j < 5; j++) { const r = [], v = j / 4 * 2 - 1; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, an = u * 1.12, nose = Math.exp(-u * u * 40) * (v < 0 ? .012 : 0), b = (1 - v * v) * .007; r.push(p(Math.sin(an) * (.079 + b), .004 + v * .024 * (1 - .35 * u ** 4) + nose, -.002 + Math.cos(an) * (.104 + b))); } G.push(r); } out('lens', `sheet([${G.map(vs).join(',')}],t=0.003)`, 'lens', 80);
  const rim = (v) => Array.from({ length: 13 }, (_, i) => { const u = i / 12 * 2 - 1, an = u * 1.12, nose = Math.exp(-u * u * 40) * (v < 0 ? .012 : 0); return p(Math.sin(an) * .080, .004 + v * .025 * (1 - .35 * u ** 4) + nose, -.001 + Math.cos(an) * .105); }); tubeS('rimT', rim(1), .0042, 'rubber', 6); tubeS('rimB', rim(-1), .0042, 'rubber', 6);
  const st = (y0, w) => Array.from({ length: 13 }, (_, i) => { const an = 1.12 + i / 12 * (2 * Math.PI - 2.24); return p(Math.sin(an) * (.107), .010 + y0 + .018 * (1 - Math.cos(an)) / 2, -.010 + Math.cos(an) * .134); }); out('gstrap', `sheet([${vs(st(-.010))},${vs(st(.010))}],t=0.003)`, 'rubber');
  strapChin(p);
}
function strapChin(p) { tubeS('chin', [p(.086, .0, .0), p(.066, -.055, .025), p(.03, -.108, .05), p(0, -.114, .054), p(-.03, -.108, .05), p(-.066, -.055, .025), p(-.086, .0, .0)], .0045, 'rubber', 6); }

// ================= YÊN CƯƠNG =================
const ring = (z, yb, off, n) => { const C = [0, 1.25, z], hit = (th) => proj([Math.sin(th) * .46, 1.25 + Math.cos(th) * .52, z], off, C); let lo = .1, hi = 2.4; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (hit(m)[1] > yb) lo = m; else hi = m; } return Array.from({ length: n + 1 }, (_, i) => { const q = hit(lo * (i / n * 2 - 1)); q[2] = z; return q; }); };
{ const R = []; for (let j = 0; j <= 8; j++) { const z = -.33 + j / 8 * .60; R.push(ring(z, 1.10 + .05 * (j / 8), .015, 18)); } out('cloth', `sheet([${R.map(vs).join(',')}],t=0.005)`, 'cloth', 60); }
{ // yên đua: tấm da ôm lưng, vạt trước, gờ trước/sau
  const R = []; for (let j = 0; j <= 9; j++) { const k = j / 9, z = -.17 + k * .46, dn = 1.50 - .20 * Math.sin(Math.min(1, k * 1.25) * Math.PI * .62) ** 2; const r = ring(z, dn, .027, 14); r.forEach((q, i) => { const u = i / 14 * 2 - 1, c = Math.exp(-u * u * 7); q[1] += c * (.014 * Math.exp(-((k - 0) ** 2) * 28) + .022 * Math.exp(-((k - .93) ** 2) * 40) + .012); }); R.push(r); } out('saddle', `sheet([${R.map(vs).join(',')}],t=0.011)`, 'saddle', 60);
  organic('pad', [[E(add(proj([0, 1.8, -.10], .035), [0, .008, 0]), [.10, .022, .075], 6), 0], [E(add(proj([0, 1.8, .06], .03), [0, .0, 0]), [.075, .02, .13], -2), .03]], .008, .12 * LOD, 'saddle'); }
strap('girth', Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * Math.PI; return [Math.sin(a) * .3, 1.24 + Math.cos(a) * .4, .245]; }), .085, .019, .007, 'web', 40, true);
if (0) strap('surcingle', Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * Math.PI; return [Math.sin(a) * .3, 1.24 + Math.cos(a) * .4, .20]; }), .045, .036, .004, 'web', 30, true);
both((s, m) => {
  const bar = m(proj([.2, 1.50, .155], .030)), ey = m([.300, 1.335, .262]);
  strap('leather' + s, [bar, m([.262, 1.42, .205]), ey], .022, 0, .004, 'leather', 7, false, true);
  // bàn đạp: vòm + bệ
  const c = m([.292, 1.21, .30]), A = []; for (let i = 0; i <= 10; i++) { const a = -.35 + i / 10 * (Math.PI + .7); A.push([c[0] + Math.cos(a) * .052, c[1] + .035 + Math.sin(a) * .075, c[2] - .022 * Math.max(0, Math.sin(a))]); } tubeS('iron' + s, A, .0052, 'steel', 6);
  out('tread' + s, `box(0.108,0.034,0.010)|move(${f(c[0])},${f(-c[2])},${f(c[1] + .006)})`, 'steel', 30);
  // dây cương: vòng khớp -> tay
  const bit = m(hp(.056, .545, -.094)), h = m(J.hand); A.length = 0; const n = 14; for (let i = 0; i <= n; i++) { const u = i / n, q = seg(bit, h, u); q[1] -= Math.sin(u * Math.PI) * .035; q[0] += (s === 'L' ? 1 : -1) * Math.sin(u * Math.PI) * .045; A.push(q); }
  const R = A.map((q) => [add(q, [0, .009, 0]), add(q, [0, -.009, 0])]); out('rein' + s, `sheet([${R.map(vs).join(',')}],t=0.0035)`, 'rein');
  out('bit' + s, `torus(0.031,0.0042,segs=18,rings=8)|rot(0,90,0)|move(${f(bit[0])},${f(-bit[2])},${f(bit[1])})`, 'steel', 80);
  strap('cheek' + s, [m(hp(.056, .525, -.075)), m(hp(.07, .42, -.055)), m(hp(.09, .30, -.045)), m(hp(.10, .15, -.045)), m(hp(.08, .055, -.01)), m(hp(.062, .0, -.01))], .017, .005, .004, 'leather', 14);
  strap('throat' + s, [m(hp(.085, .075, .0)), m(hp(.09, .065, -.10)), m(hp(.055, .055, -.20)), m(hp(.0, .055, -.235))], .013, .006, .004, 'leather', 9);
  if (0) tubeS('buckle' + s, resamp([[.012, 0], [.012, .014], [-.012, .014], [-.012, -.014], [.012, -.014], [.012, 0]].map(([a, b]) => { const q = m(proj(hp(.08, .20 + b, -.045 + a), .011)); return q; }), 9), .0022, 'brass', 5);
});
strap('poll', [hp(.062, .0, -.01), hp(.05, -.02, .03), hp(.0, -.04, .06), hp(-.05, -.02, .03), hp(-.062, .0, -.01)], .022, .006, .004, 'leather', 9);
strap('brow', [hp(.082, .085, .005), hp(.05, .105, .055), hp(0, .115, .065), hp(-.05, .105, .055), hp(-.082, .085, .005)], .020, .006, .005, 'silkband', 13);
strap('nose', Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * Math.PI; return hp(Math.sin(a) * .1, .40 + .02 * Math.cos(a), -.065 + Math.cos(a) * .12); }), .026, .006, .006, 'fleece', 22, true);
tubeS('reinloop', [J.hand, [.05, 1.80, .75], [.03, 1.775, .70], [0, 1.785, .665], [-.03, 1.775, .70], [-.05, 1.80, .75], mir(J.hand)], .006, 'rein', 6);
// ---- đèn than hồng: treo bên hông phải sau yên
export const LAN = { hook: [-.318, 1.600, -.285], c: [-.318, 1.450, -.285] };
{ const [x, y, z] = LAN.c, at = (dy) => `move(${f(x)},${f(-z)},${f(y + dy)})`, a0 = proj([-.16, 1.56, -.15], .03);
  tubeS('lhook', [a0, [-.21, 1.645, -.20], [-.285, 1.655, -.262], LAN.hook], [.007, .0065, .006, .005], 'brass', 7);
  out('lbase', `revolve([(0,-0.062),(0.046,-0.062),(0.049,-0.056),(0.047,-0.046),(0.036,-0.041),(0.034,-0.034),(0,-0.034)],segs=20)|${at(0)}`, 'brass', 40);
  out('ltop', `revolve([(0,0.050),(0.040,0.050),(0.044,0.056),(0.036,0.066),(0.020,0.080),(0.018,0.094),(0.010,0.100),(0,0.102)],segs=20)|${at(0)}`, 'brass', 40);
  out('lglass', `revolve([(0,-0.036),(0.032,-0.036),(0.037,-0.015),(0.038,0.010),(0.034,0.035),(0.030,0.051),(0,0.051)],segs=18)|${at(0)}`, 'glass', 80);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * Math.PI + .78; tubeS('lbar' + i, [-.05, -.02, .02, .056].map((h) => [x + Math.cos(a) * .043, y + h, z + Math.sin(a) * .043]), .0032, 'brass', 5); }
  out('lring', `torus(0.043,0.003,segs=20,rings=6)|${at(.004)}`, 'brass', 80);
  tubeS('lbail', Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [x + Math.cos(a) * .030, y + .085 + Math.sin(a) * .062, z]; }), .0028, 'brass', 5); }

// ================= dựng 3 mức chi tiết bằng sculta =================
const run = (k, skip) => { const src = L.filter((l) => !skip.test(l.split(' =')[0])).map((l) => l.replace(/decimate\(ratio=([\d.]+)\)/, (_, r) => (r * k > .06 ? `decimate(ratio=${(r * k).toFixed(4)})` : `decimate(ratio=0.1)|decimate(ratio=${(r * k / .1).toFixed(4)})`))).join('\n') + '\n', fn = k > .5 ? 'models/tack.sculta' : `/tmp/horse/tack_${k}.sculta`; fs.writeFileSync(fn, src);
  const log = execFileSync(SCULTA, ['eval', '--scene', '--no-strict', '--out', RAW, fn], { encoding: 'utf8', maxBuffer: 1e8 }); fs.writeFileSync('/tmp/horse/tack.log', log); const w = log.split('\n').filter((l) => /^WARN/.test(l)); if (w.length) console.log(w.join('\n').slice(0, 400));
  const b = fs.readFileSync(RAW), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bo = 28 + jl, rd = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new C(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * C.BYTES_PER_ELEMENT)); };
  const parts = []; const go = (i, M) => { const n = j.nodes[i], m = M.clone().multiply(n.matrix ? new T.Matrix4().fromArray(n.matrix) : new T.Matrix4().compose(new T.Vector3(...(n.translation || [0, 0, 0])), new T.Quaternion(...(n.rotation || [0, 0, 0, 1])), new T.Vector3(...(n.scale || [1, 1, 1])))); if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) { const P = rd(p.attributes.POSITION), N = rd(p.attributes.NORMAL), nm = new T.Matrix3().getNormalMatrix(m), a = new T.Vector3(); for (let q = 0; q < P.length; q += 3) { a.fromArray(P, q).applyMatrix4(m).toArray(P, q); a.fromArray(N, q).applyMatrix3(nm).normalize().toArray(N, q); } const I = rd(p.indices); if (m.determinant() < 0) for (let q = 0; q < I.length; q += 3) { const t = I[q]; I[q] = I[q + 1]; I[q + 1] = t; } parts.push({ name: n.name, mat: j.materials[p.material].name, P, N, I }); } (n.children || []).forEach((c) => go(c, m)); }; j.scenes[0].nodes.forEach((i) => go(i, new T.Matrix4())); return parts; };
export const MATS = ['silk', 'breeches', 'boot', 'glove', 'skin', 'cap', 'peak', 'lens', 'rubber', 'cloth', 'saddle', 'web', 'leather', 'steel', 'brass', 'glass', 'rein', 'silkband', 'fleece'];
// trọng số: xương ngựa lấy theo đỉnh gần nhất của horse.glb; xương kỵ sĩ theo khoảng cách tới đoạn chi
const { readGLB, writeSkinned } = await import('../tools/glbpack.mjs'), H = readGLB('public/models/horse.glb'), HB = H.bones.length;
const RB = [['R_Pelvis', J.pelvis], ['R_Chest', J.chest], ['R_Head', J.head], ...['L', 'R'].flatMap((s) => { const m = s === 'L' ? (p) => p : mir; return [['R_UArm' + s, m(J.sho)], ['R_FArm' + s, m(J.elb)], ['R_Hand' + s, m(J.wri)], ['R_Thigh' + s, m(J.hip)], ['R_Shin' + s, m(J.knee)], ['R_Foot' + s, m(J.ankle)]]; }), ['Lantern', LAN.hook]];
const id = (n) => { const i = H.bones.findIndex((b) => b.name === n); if (i >= 0) return i; const k = RB.findIndex((b) => b[0] === n); if (k < 0) throw n; return HB + k; };
const near = (p) => { let bd = 1e9, bi = 0; const P = H.lods[0].P; for (let i = 0; i < P.length; i += 3) { const d = (P[i] - p[0]) ** 2 + (P[i + 1] - p[1]) ** 2 + (P[i + 2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i / 3; } } const w = {}; for (let k = 0; k < 4; k++) { const v = H.lods[0].W[bi * 4 + k]; if (v) w[H.lods[0].J[bi * 4 + k]] = (w[H.lods[0].J[bi * 4 + k]] || 0) + v; } return w; };
const sd = (p, a, b) => { const ab = sub(b, a), ap = sub(p, a), t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1))); return len(sub(ap, ab.map((v) => v * t))); };
const chain = (p, C, sg) => { const D = C.map(([n, a, b, r]) => [n, sd(p, a, b) / r]), m = Math.min(...D.map((d) => d[1])), w = {}; for (const [n, d] of D) { const v = Math.exp(-(d - m) / sg); if (v > .02) w[id(n)] = v; } return w; };
const mid = [0, 1.89, .24], lim = (p) => { const s = p[0] < 0 ? 'R' : 'L', m = s === 'L' ? (q) => q : mir; return { s, m }; };
const wf = { silk: (p) => { const { s, m } = lim(p); return chain(p, [['R_Pelvis', [0, 1.85, .10], [0, 1.87, .20], .13], ['R_Chest', [0, 1.92, .33], [0, 1.99, .50], .125], ['R_Chest', [0, 2.0, .53], m([.11, 2.0, .54]), .07], ['R_UArm' + s, m(seg(J.sho, J.elb, .12)), m(J.elb), .056], ['R_FArm' + s, m(J.elb), m(J.wri), .046]], .16); },
  breeches: (p) => { const { s, m } = lim(p); return chain(p, [['R_Pelvis', m([.03, 1.85, .03]), m([.03, 1.87, .17]), .12], ['R_Thigh' + s, m(seg(J.hip, J.knee, .15)), m(J.knee), .078], ['R_Shin' + s, m(J.knee), m(J.ankle), .054]], .14); },
  boot: (p) => { const { s, m } = lim(p); return chain(p, [['R_Shin' + s, m(J.knee), m(J.ankle), .05], ['R_Foot' + s, m(add(J.ankle, [0, -.02, 0])), m(J.toe), .036]], .12); },
  glove: (p) => { const { s, m } = lim(p); return chain(p, [['R_FArm' + s, m(J.elb), m(J.wri), .034], ['R_Hand' + s, m(seg(J.wri, J.hand, .3)), m(J.hand), .036]], .1); },
  skin: (p) => chain(p, [['R_Head', [0, 2.10, .70], [0, 2.18, .74], .07], ['R_Chest', [0, 2.0, .56], [0, 2.05, .61], .055]], .18) };
const wOf = (n, mt, p) => { const s = p[0] < 0 ? 'R' : 'L';
  if (wf[mt] && n !== 'pad') return wf[mt](p); if (/^(helmet|peak|lens|rim|gstrap|chin)/.test(n)) return { [id('R_Head')]: 1 }; if (/^(iron|tread)/.test(n)) return { [id('R_Foot' + s)]: 1 };
  if (/^leather/.test(n)) { const u = Math.min(1, Math.max(0, (1.50 - p[1]) / .165)), w = near([p[0] < 0 ? -.2 : .2, 1.5, .155]); for (const k in w) w[k] *= 1 - u; w[id('R_Foot' + s)] = u; return w; }
  if (/^rein[LR]/.test(n)) { const z1 = hp(0, .545, -.094)[2], u = Math.min(1, Math.max(0, (p[2] - J.hand[2]) / (z1 - J.hand[2]))); return { [id('Head')]: u, [id('R_Hand' + s)]: 1 - u }; }
  if (n === 'reinloop') { const u = Math.min(1, Math.max(0, .5 + p[0] / .13)); return { [id('R_HandL')]: u, [id('R_HandR')]: 1 - u }; }
  if (/^(bit|cheek|throat|poll|brow|nose|buckle)/.test(n)) return { [id('Head')]: 1 }; if (/^l(base|top|glass|bar|ring|bail)/.test(n)) return { [id('Lantern')]: 1 }; return near(p); };
const caps = []; for (const m of [(p) => p, mir]) caps.push([J.sho, J.elb, .05], [J.elb, J.wri, .036], [J.hip, J.knee, .07], [J.knee, J.ankle, .045], [J.ankle, J.toe, .03]); caps.forEach((c, i) => { if (i >= 5) { c[0] = mir(c[0]); c[1] = mir(c[1]); } }); caps.push([[0, 1.85, .08], [0, 1.99, .52], .115], [[0, 2.16, .71], [0, 2.18, .74], .09]);
const aoAt = (p, n) => { let o = 0; for (const h of [.02, .05, .1, .17]) { const q = add(p, n, h); let d = S.sample(...q); if (q[0] > -.5 && d > .9) d = 1; for (const [a, b, r] of caps) d = Math.min(d, sd(q, a, b) - r); o += Math.min(1, Math.max(0, d / h * 1.15)); } return Math.max(.12, o / 4); };
const lods = [[.8, /^$/], [.21, /^(buckle|lbar|lring|chin|rim|surcingle|reinloop)/], [.07, /^(buckle|lbar|lring|lbail|chin|rim|surcingle|reinloop|gstrap|throat|poll|bit|cheek|iron|pad|lhook|leather|brow|saddle|girth|tread|nose|peak)/]].map(([k, sk]) => { const V = [], I = []; for (const q of run(k, sk)) { const b = V.length, mt = MATS.indexOf(q.mat); if (mt < 0) throw q.mat; for (let i = 0; i < q.P.length; i += 3) { const p = [...q.P.slice(i, i + 3)], n = [...q.N.slice(i, i + 3)]; V.push({ p, n, w: wOf(q.name, q.mat, p), c: [Math.round(aoAt(p, n) * 255), mt * 8 + 4, 0, 255] }); } const hug = /^(cloth|saddle|girth|surcingle|cheek|throat|poll|brow|nose|leather)/.test(q.name), used = new Map(), base = V.length; const all = V.splice(b);
  for (let t = 0; t < q.I.length; t += 3) { const v = [0, 1, 2].map((e) => all[q.I[t + e]]); if (hug) { const c = [0, 1, 2].map((e) => (v[0].p[e] + v[1].p[e] + v[2].p[e]) / 3), fn = cross(sub(v[1].p, v[0].p), sub(v[2].p, v[0].p)), g = nrmAt(proj(c, 0)); if (nor(fn).reduce((a, x, e) => a + x * g[e], 0) < (k < 1 ? .3 : -.3)) continue; }
    for (let e = 0; e < 3; e++) { const i = q.I[t + e]; if (!used.has(i)) { used.set(i, V.length); V.push(all[i]); } I.push(used.get(i)); } } } return { V, I }; });
writeSkinned('public/models/tack.glb', { root: 'Tack', lods, bones: [...H.bones.map((b) => ({ name: b.name, w: b.w, par: -1 })), ...RB.map(([name, w]) => ({ name, w, par: -1 }))], extras: { J, LAN, mats: MATS } });
console.log('kỵ sĩ + yên', lods.map((l) => `${l.I.length / 3} tam giác/${l.V.length} đỉnh`), (fs.statSync('public/models/tack.glb').size / 1e6).toFixed(2), 'MB');
