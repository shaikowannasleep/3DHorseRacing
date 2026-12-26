// Những thứ làm nên con dê mà lưới ngựa không có: sừng, tai (sculta, models/gear.mjs), râu, mấu cổ, lông dài. Gộp chung một lưới với đồ đang mặc nên không tốn thêm lần vẽ.
export const HORNS = { cong: 'gcong', ibex: 'gibex', ngan: 'gngan', xoan: 'gxoan', markhor: 'gmarkhor', ngang: 'gngang', lyre: 'glyre', boer: 'gboer', cuon: 'gcuon', bon: 'gbon' }, EARS = { venh: 'tvenh', ngang: 'tngang', cup: 'tcup', dai: 'tdai', cut: 'tcut' };
export const WOOL = 68;
/** Màu lông dài: màu gần màu da nhất nằm trên cùng để lớp lông mọc ra từ thân không lộ viền. */
const topFirst = (f, b) => { const d = (x) => [16, 8, 0].reduce((s, k) => s + Math.abs((x >> k & 255) - (b >> k & 255)), 0); return d(f[0]) <= d(f[1]) ? f : [f[1], f[0]]; };
const mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, hex = (c) => (typeof c === 'string' ? parseInt(c.slice(1), 16) : c), dim = (c, k) => [16, 8, 0].reduce((o, s) => o | Math.min(255, ((c >> s) & 255) * k) << s, 0);
const CA = Math.cos(-.395), SA = Math.sin(-.395), rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Gom số đo của giống b (breeds.js) thành lựa chọn dựng hình. c: bảng lông, w: bộ đồ. */
export function goatLook(b, c, w) {
  if (w.solo) return null; const g = b?.g || {}, skin = w.skin ? hex(w.skin) : 0, coat = skin || c.b, dressed = w.armor || (w.top && w.pants);
  return { h: g.h === 0 ? 0 : g.h || 'cong', hs: g.hs ?? 1, hc: g.hc || [0x6e6254, 0x2c2722], e: g.e || 'venh', es: g.es ?? 1, ec: skin ? [skin, 0xb08478] : [g.ec ?? (c.pa > .45 ? c.pt : c.b), g.ei ?? 0xa87c70], bd: w.mask ? 0 : g.bd ?? .17, bc: skin ? dim(skin, .8) : g.bc ?? c.m, wa: g.wa ? 1 : 0, wc: coat, fl: dressed || b?.bare ? 0 : g.fl || 0, len: g.len ?? .30, fc: skin ? [skin, dim(skin, .85)] : topFirst(g.fc || [c.b, c.d], c.b), ...(g.split !== undefined && b.a !== undefined ? { split: g.split, fcA: [b.a, dim(b.a, 1.5)] } : {}), up: w.top ? 1 : w.pants ? 2 : 0 };
}
/** k: bộ dụng cụ của gear/build.js */
export function goatParts({ S, skull, one, place, tint, add, nor, cross }) {
  /** một lọn lông thuôn qua các điểm P, bề ngang wd */
  const lock = (g, P, wt, wd, id, flex = .3, ao = .55) => { const n = P.length - 1, b = g.p.length / 3, K = 5; for (let i = 0; i <= n; i++) { const t = i / n, T = nor(add(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)], -1)), X = nor(cross(T, Math.abs(T[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), Y = cross(T, X), r = wd * .5 * (mix(.75, 1, sm(0, .25, t)) * Math.pow(1 - t, .6) + .03); for (let a = 0; a < K; a++) { const q = a / K * 6.2832, n_ = [0, 1, 2].map((e) => X[e] * Math.cos(q) + Y[e] * Math.sin(q)); g.v(add(P[i], n_, r), n_, WOOL, wt, { ao: mix(ao, 1, sm(0, .4, t)), flex: t * t * flex, ph: id, uv: [a / K, t, id, 0] }); } } for (let i = 0; i < n; i++) for (let a = 0; a < K; a++) { const p = b + i * K + a, q = b + i * K + (a + 1) % K; g.i.push(p, q, q + K, p, q + K, p + K); } };
  return (g) => {
    const head = one('Head'), r = rng(77);
    if (g.h) { const h = skull.ray([.030, 2.7, 1.325], [0, -1, 0]), o = [0, (h?.p[1] ?? 2.16) - .006, 1.325]; g.a = [...o, .86]; place(g, HORNS[g.h], o, nor([0, 1, -.10]), head, [g.hc[0], g.hc[1], g.hc[1]], { s: g.hs }); }
    for (const s of [1, -1]) { const h = skull.ray([s * 1.2, 2.060, 1.258], [-s, 0, 0]), o = h ? add(h.p, [-s * .012, 0, 0]) : [s * .08, 2.075, 1.262]; g.a = [...o, 1.1]; const n0 = g.p.length / 3, i0 = g.i.length; place(g, EARS[g.e], o, nor([0, 1, -.15]), one(s > 0 ? 'EarBaseL' : 'EarBaseR'), [g.ec[0], g.ec[1], g.ec[1]], { s: g.es }); half(g, n0, i0, s, o[0]); }
    g.a = [0, 0, 0, 0];
    if (g.bd) { tint(g, dim(g.bc, .7), g.bc); const jaw = one('Jaw'), c = S.ray([.001, 1.2, 1.640], [0, 1, 0]); if (c) g.a = [...c.p, 1]; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 26), x = Math.cos(a) * q * .028, z = 1.685 + Math.sin(a) * q * .045, h = S.ray([x, 1.2, z], [0, 1, 0]); if (!h) continue; const L = g.bd * (1.15 - .5 * q) * (.85 + .3 * r()), P = []; for (let k = 0; k <= 5; k++) { const t = k / 5; P.push([h.p[0] * (1 - .6 * t * t), h.p[1] + .020 - L * t, h.p[2] - .20 * L * t + .10 * L * t * t]); } lock(g, P, jaw, .030, r(), .12); } g.a = [0, 0, 0, 0]; }
    if (g.wa) { tint(g, dim(g.wc, .8), g.wc); for (const s of [1, -1]) { const h = S.ray([s * .040, 1.3, 1.27], [0, 1, 0]); if (h) lock(g, [0, .25, .5, .75, 1].map((t) => add(h.p, [s * .010 * t, .01 - .10 * t, 0])), h, .026, .5, .4); } }
    if (g.fl) fleece(g, r);
    tail(g, r);
  };
  /** đuôi: gốc bẹt, vểnh lên, lông toả ra hai bên rồi túm lại ở chót */
  function tail(g, r) { const wt = one('Tail_Base'); for (let i = 0; i < 40; i++) { const out = i < 30, a = i * 2.4, q = Math.sqrt((out ? i + .5 : i - 29.5) / (out ? 30 : 10)), e = Math.cos(a) * q, h = Math.sin(a) * q, L = (.27 - .06 * q * q) * (.85 + .3 * r()), P = [], K = 6; tint(g, dim(g.tc[0], .82 + .14 * h), dim(g.tc[1], .92 + .12 * h)); for (let k = 0; k <= K; k++) { const t = k / K, s = .55 + .75 * Math.sin(t * 2.3) - .35 * t; P.push([e * .042 * s, 1.572 + L * (.92 * t - .34 * t * t) + h * .022 * s, -.925 - L * .74 * t + h * .020 * s]); } lock(g, P, wt, .044, r(), .10, .88); } }
  /** mỗi mảnh tai có cả hai bên: chỉ giữ bên s */
  function half(g, n0, i0, s, x0) { const K = []; for (let i = i0; i < g.i.length; i += 3) if ((g.p[g.i[i] * 3] + g.p[g.i[i + 1] * 3] + g.p[g.i[i + 2] * 3] - x0 * 3) * s > 0) K.push(g.i[i], g.i[i + 1], g.i[i + 2]); g.i.length = i0; g.i.push(...K); }
  /** một mảng lông dẹt ôm theo da: chân chìm dưới da, ngọn nhọn, giữa phồng nhẹ */
  function tuft(g, P, N, wt, wd, id, flex, kind) { const n = P.length - 1, b = g.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, T = nor(add(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)], -1)), X = nor(cross(T, N[i])), w = wd * .62 * (1 - .30 * t); for (let a = -1; a <= 1; a++) g.v(add(add(P[i], X, a * w), N[i], a ? -.004 : .007 * (1 - t)), nor(add(N[i], X, a * .16)), WOOL, wt, { ao: 1, flex: t * t * flex, ph: id, uv: [a * .5 + .5, t, id, kind] }); } for (let i = 0; i < n; i++) for (let a = 0; a < 2; a++) { const p = b + i * 3 + a; g.i.push(p, p + 1, p + 4, p, p + 4, p + 3); } }
  /** lông dài phủ thành từng lớp như mái ngói: 1 = váy lông hai bên, 2 = lọn xoăn kín thân (Angora) */
  function fleece(g, r) {
    const curl = g.fl === 2, z1 = g.up === 1 ? -.30 : .98, top = curl ? 1.70 : g.len > .25 ? 1.56 : 1.38, rows = curl ? 9 : Math.max(3, Math.round((top - 1.04) / .085)), wd = curl ? .070 : .100, dz = wd * .62;
    for (let j = 0; j < rows; j++) { const y = 1.04 + (top - 1.04) * j / (rows - 1); for (const s of [1, -1]) for (let z = -1.0 + (j % 2) * dz / 2; z < z1; z += dz) {
      const zz = z + (r() - .5) * dz * .5, up = curl && zz > .62 ? (zz - .62) * .75 : 0, h = S.ray([s * 1.2, y + up + (r() - .5) * .04, zz], [-s, 0, 0]); if (!h || Math.abs(h.p[0]) < .03) continue;
      const c = zz > (g.split ?? 9) ? g.fcA : g.fc; tint(g, c[0], c[1]); const L = Math.max(g.len * (curl ? .62 : .80), curl ? .16 : .20) * (.85 + .4 * r()) * (1 - .15 * j / rows), n = curl ? 6 : 4, P = [], N = [], ph = r() * 6; let x = Math.abs(h.p[0]), nn = h.n;
      for (let k = 0; k <= n; k++) { const t = k / n, yy = h.p[1] - L * t, q = yy > .97 ? S.ray([s * 1.2, yy, zz - .10 * L * t], [-s, 0, 0]) : null; if (q) { x = Math.max(Math.abs(q.p[0]), x - .035); nn = q.n; } else { x -= .006; nn = [s, 0, 0]; } const wv = curl ? sm(0, .3, t) * .013 : .003; P.push([s * (x + (k ? .008 + .016 * t : -.006) + wv * Math.sin(t * 14 + ph)), yy, zz - .16 * L * t + wv * Math.cos(t * 14 + ph)]); N.push(nor(add(nn, [s, 0, 0], .6))); }
      tuft(g, P, N, h, wd * (.85 + .4 * r()), r(), .16, curl ? 2 : 1); } }
  }
}
