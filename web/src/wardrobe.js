// Thời trang và trang điểm cho ngựa. "Hàng hiệu" ở đây là nhà mốt riêng của game (VB - Vó Bão), không chép logo thương hiệu thật.
// Quần áo, giày, túi may theo số đo lấy từ chính lưới ngựa gốc; son phấn vẽ trong shader lông (horse.js).
export const MAKEUP = {
  shadow: [null, '#7a2cc0', '#d8306f', '#1f5fd0', '#0d0a0c', '#d89a22'],
  blush: [null, '#e8556a', '#ff8fa8', '#c2502a'],
  lip: [null, '#b3001b', '#e0457b', '#5a0f2a', '#e06a3c', '#141012'],
};
export const WARDROBE = [
  ['lash', 'Mi giả', ['Không', 'Mi dài', 'Mi cong dày', 'Mi hồng']],
  ['shadow', 'Phấn mắt', ['Không', 'Tím', 'Hồng', 'Xanh', 'Khói', 'Nhũ vàng']],
  ['blush', 'Má hồng', ['Không', 'Đỏ đào', 'Hồng sữa', 'Cam đất']],
  ['lip', 'Son môi', ['Không', 'Đỏ tươi', 'Hồng cánh sen', 'Đỏ mận', 'Cam gạch', 'Đen']],
  ['top', 'Áo', ['Không', 'Khoác da đen', 'Hoodie màu đội', 'Monogram VB', 'Phao hồng']],
  ['pants', 'Quần bò', ['Không', 'Bò xanh', 'Bò đen', 'Bò rách gối']],
  ['shoes', 'Giày', ['Không', 'Sneaker trắng', 'Bốt da', 'Đỏ bóng']],
  ['bag', 'Túi xách', ['Không', 'Monogram VB', 'Trần trám đen', 'Da hồng']]];

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], nor = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, mix = (a, b, t) => a + (b - a) * t;
/** k = bộ dụng cụ của decor.js: {S, M, P, I, ribbon, loop, drape, side}. Trả về các món theo tên khoá + số. */
export function wardrobeItems(k) {
  const { S, M, P, I, ribbon, loop, drape, side } = k;
  // điểm mẫu dày trên bề mặt: lưới gốc ít đa giác, đỉnh thưa
  const pts = []; for (let t = 0; t < I.length; t += 3) { const p = [I[t], I[t + 1], I[t + 2]].map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); if (p.every((q) => q[1] > 1.25 && q[2] < .9)) continue; const e = Math.max(...[0, 1, 2].map((a) => Math.hypot(...[0, 1, 2].map((q) => p[a][q] - p[(a + 1) % 3][q])))), n = Math.max(1, Math.ceil(e / .012));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) pts.push([0, 1, 2].map((q) => p[0][q] + (p[1][q] - p[0][q]) * i / n + (p[2][q] - p[0][q]) * j / n)); }
  const NA = 20;
  /** mặt cắt một chân (sg = trái/phải, front) ở các độ cao ys: tâm + bán kính theo góc */
  const legs = new Map(), leg = (sg, front) => { const key = sg + ':' + front; if (legs.has(key)) return legs.get(key);
    const own = pts.filter((p) => p[0] * sg > .02 && p[0] * sg < .42 && p[1] < 1.16 && (front ? p[2] > .25 && p[2] < 1.15 : p[2] < -.35 && p[2] > -1.5)); const L = []; let prev = null;
    for (let y = .01; y <= 1.1; y += .045) { let n = own.filter((p) => Math.abs(p[1] - y) < .028 && (!prev || Math.abs(p[2] - prev.z) < .2)); if (n.length < 6) { if (prev) L.push({ ...prev, y }); continue; }
      const xs = n.map((p) => p[0]), zs = n.map((p) => p[2]), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2, r = new Array(NA).fill(0);
      for (const p of n) for (let a = 0; a < NA; a++) { const an = a / NA * 6.283185; r[a] = Math.max(r[a], (p[0] - x) * Math.cos(an) + (p[2] - z) * Math.sin(an)); }
      prev = { y, x, z, r }; L.push(prev); }
    legs.set(key, L); return L; };
  const at = (L, y) => { let i = 0; while (i < L.length - 2 && L[i + 1].y < y) i++; const a = L[i], b = L[i + 1], t = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y))); return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), r: a.r.map((v, q) => mix(v, b.r[q], t)) }; };
  /** lưới vòng khép kín qua các hàng {p[], n[]} */
  const skinRows = (g, rows, mat, uv) => { const base = g.p.length / 3, W = rows[0].length; rows.forEach((row, i) => row.forEach((v, a) => g.v(v.p, v.n, mat, S.ray(add(v.p, v.n, .05), v.n.map((q) => -q), false, .22) || S.near(v.p), { uv: uv ? uv(i, a, v) : [a / (W - 1), v.p[1], i / (rows.length - 1), 0] }))); for (let i = 0; i + 1 < rows.length; i++) for (let a = 0; a + 1 < W; a++) { const o = base + i * W + a; g.q(o, o + W, o + W + 1, o + 1); } };
  /** ống bọc chân từ y0 tới y1, nới off; shape(t, góc) cộng thêm */
  const tube = (g, sg, front, y0, y1, off, mat, { n = 14, shape, close } = {}) => { const L = leg(sg, front), rows = [];
    for (let i = 0; i <= n; i++) { const t = i / n, y = mix(y0, y1, t), c = at(L, Math.max(.012, y)); rows.push(Array.from({ length: NA + 1 }, (_, a) => { const q = a % NA, an = q / NA * 6.283185, d = [Math.cos(an), 0, Math.sin(an)], rr = c.r[q] + off + (shape ? shape(t, d) : 0); return { p: [c.x + d[0] * rr, y, c.z + d[2] * rr], n: d }; })); }
    if (close) { const top = rows[0]; const cx = top.reduce((s, v) => s + v.p[0], 0) / top.length, cz = top.reduce((s, v) => s + v.p[2], 0) / top.length; rows.unshift(top.map((v) => ({ p: [cx, v.p[1], cz], n: [0, -1, 0] }))); }
    skinRows(g, rows, mat); return rows; };
  const each = (f) => { for (const sg of [-1, 1]) for (const front of [true, false]) f(sg, front); };

  const shoe = (kind) => (g) => each((sg, front) => {
    const toe = (t, d) => Math.max(0, d[2]) * .035 * (1 - t) + .006 * Math.sin(Math.PI * t);
    if (kind === 1) { tube(g, sg, front, .004, .034, .024, M.sole, { n: 2, shape: (t, d) => toe(0, d), close: true }); const r = tube(g, sg, front, .030, .155, .016, M.sneaker, { n: 7, shape: toe }); ribbon(g, r.at(-1).slice(0, NA).map((v) => ({ ...v, ...S.near(v.p) })), .022, .006, M.silk, { closed: true, lift: .002 }); }
    else if (kind === 2) { tube(g, sg, front, .004, .030, .022, M.strap, { n: 2, shape: (t, d) => toe(0, d), close: true }); const r = tube(g, sg, front, .028, .34, .018, M.boot, { n: 12, shape: (t, d) => toe(t, d) * .7 + (t > .93 ? .008 : 0) }); ribbon(g, r[8].slice(0, NA).map((v) => ({ ...v, ...S.near(v.p) })), .024, .004, M.brass, { closed: true, lift: .004 }); }
    else { tube(g, sg, front, .004, .12, .017, M.patent, { n: 8, shape: toe, close: true }); tube(g, sg, front, .16, .185, .014, M.patent, { n: 2 }); }
  });
  const jeans = (kind) => (g) => { const mat = kind === 2 ? M.denimK : M.denim;
    each((sg, front) => { const top = front ? 1.02 : 1.08; tube(g, sg, front, .25, top, .016, mat, { n: 22, shape: (t, d) => .010 * (t < .06 ? 1 : 0) + .004 * Math.sin(t * 40) * Math.max(0, .35 - t) * 3 + (kind === 3 && Math.abs(t - .42) < .035 && d[2] > .55 ? -.028 : 0) }); });
    drape(g, -.90, -.42, () => .98, { nz: 14, na: 14, lift: .020, mat });
    ribbon(g, loop([0, 1.32, -.44], [0, 1, 0], [1, 0, 0], 36), .045, .006, M.strap, { closed: true, lift: .026 }); };
  const jacket = (kind) => (g) => { const mat = [0, M.leatherK, M.hoodie, M.mono, M.puffer][kind], puff = kind === 4;
    drape(g, -.28, .79, () => 1.02, { nz: 26, na: 16, lift: puff ? .040 : .022, mat });
    for (const sg of [-1, 1]) tube(g, sg, true, .78, 1.10, puff ? .045 : .024, mat, { n: 9, shape: (t) => (puff ? .012 * Math.abs(Math.sin(t * 12)) : 0) + (t < .1 ? .006 : 0) });
    const collar = loop([0, 1.50, .80], nor([0, .86, -.50]), [1, 0, 0], 36, { smooth: 5 }); ribbon(g, collar, puff ? .11 : .075, .010, mat, { closed: true, lift: .020 }); ribbon(g, collar, .014, .004, kind === 1 ? M.steel : M.brass, { closed: true, lift: .034 });
    // vạt trước ngực: lưới chiếu từ phía trước vào, nối hai bên áo
    const NX = 16, NY = 9, L = puff ? .042 : .024, G = []; for (let i = 0; i <= NY; i++) { const y = mix(1.02, 1.46, i / NY); G.push(Array.from({ length: NX + 1 }, (_, a) => { const x = mix(-.30, .30, a / NX), h = S.ray([x, y, 2.4], [0, 0, -1]); return h && h.p[2] > .5 ? { p: add(h.p, h.n, L), n: h.n } : null; })); }
    const id = G.map((r) => r.map((v) => (v ? g.v(v.p, v.n, mat, S.near(v.p), { uv: [v.p[0], v.p[1], 1, 0] }) : -1))); for (let i = 0; i < NY; i++) for (let a = 0; a < NX; a++) { const q = [id[i][a], id[i][a + 1], id[i + 1][a + 1], id[i + 1][a]]; if (q.every((v) => v >= 0) && G[i][a].p[2] - G[i + 1][a].p[2] < .25) g.q(...q); } };
  const bag = (kind) => (g) => { const mat = [0, M.mono, M.quilt, M.pinkbag][kind], sg = 1, c = [.43, 1.10, .24];
    const rows = [], NY = 10, NB = 28; for (let i = 0; i <= NY; i++) { const t = i / NY, y = c[1] - .15 + .27 * t, w = .175 - .040 * t, d = .075 - .030 * t, e = i === 0 || i === NY ? .55 : 1; rows.push(Array.from({ length: NB + 1 }, (_, a) => { const an = a / NB * 6.283185, cs = Math.cos(an), sn = Math.sin(an), ux = Math.sign(cs) * Math.abs(cs) ** .45, uz = Math.sign(sn) * Math.abs(sn) ** .45; return { p: [c[0] + ux * d * e, y, c[2] + uz * w * e], n: nor([cs, i === 0 ? -1 : i === NY ? 1 : 0, sn]) }; })); }
    const hip = S.ray([.001, 2.6, c[2]], [0, -1, 0]); const hold = S.near(hip.p), one = { j: hold.j, w: hold.w };
    const put = (row) => row.map((v) => ({ ...v, ...one })); const b = g.p.length / 3, W = NB + 1; rows.forEach((row, i) => row.forEach((v, a) => g.v(v.p, v.n, mat, one, { uv: [a / NB, i / NY, 0, 0] }))); for (let i = 0; i < NY; i++) for (let a = 0; a < NB; a++) { const o = b + i * W + a; g.q(o, o + W, o + W + 1, o + 1); }
    for (const [dz, i] of [[.0, 0], [.012, 1]]) if (i === 0) { const top = c[1] + .12; ribbon(g, put(Array.from({ length: 13 }, (_, q) => { const u = q / 12, a = u * Math.PI; return { p: [c[0] + .005, top + .11 * Math.sin(a), c[2] - .09 * Math.cos(a)], n: [1, 0, 0] }; })), .022, .006, M.strap, { lift: 0 }); }
    ribbon(g, put([[c[0], c[1] + .22, c[2]], [.36, 1.45, c[2]], [.20, hip.p[1] + .015, c[2]], [0, hip.p[1] + .03, c[2]], [-.24, hip.p[1] - .04, c[2]]].map((p) => ({ p, n: nor([p[0], .8, 0]) }))), .028, .006, M.strap, { lift: .004 });
    ribbon(g, put([-.075, -.025, .025, .075].map((z) => ({ p: [c[0] + .078, c[1] + .04, c[2] + z], n: [1, 0, 0] }))), .035, .010, M.brass, { lift: 0 }); };
  // mi giả: từng sợi cong mọc từ mí trên
  const eyePts = []; for (let t = 0; t < I.length; t += 3) { const p = [I[t], I[t + 1], I[t + 2]].map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); if (p.every((q) => q[1] > 1.85 && q[1] < 2.15 && q[2] > 1.3 && q[2] < 1.55)) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) eyePts.push([0, 1, 2].map((q) => p[0][q] + (p[1][q] - p[0][q]) * i / 6 + (p[2][q] - p[0][q]) * j / 6)); }
  const surfX = (y, z) => { let m = .06; for (const p of eyePts) if (Math.abs(p[1] - y) < .010 && Math.abs(p[2] - z) < .010) m = Math.max(m, p[0]); return m; };
  const lash = (kind) => (g) => { const CA = Math.cos(-.395), SA = Math.sin(-.395), mat = kind === 3 ? M.lashP : M.lash, N = kind === 2 ? 17 : 11, len = kind === 2 ? .072 : .058;
    for (const sg of [-1, 1]) for (let i = 0; i < N; i++) { const f = i / (N - 1), s = .098 + .080 * f, u = .030 + .014 * Math.sin(Math.PI * f), y = 2.06 + s * SA + u * CA, z = 1.30 + s * CA - u * SA, x = surfX(y, z) + .003, w = S.near([sg * x, y, z]), L = len * (.65 + .5 * Math.sin(Math.PI * (f * .8 + .1))), back = (.5 - f) * .7;
      const curve = [0, 1, 2, 3, 4].map((q) => { const t = q / 4; return { p: [sg * (x + L * .75 * t), y + L * (.15 * t + .75 * t * t * (kind === 2 ? 1.25 : 1)), z - L * back * t], n: [0, 0, 1], j: w.j, w: w.w }; });
      ribbon(g, curve, kind === 2 ? .0085 : .0062, .001, mat, { lift: 0, twist: (t) => 1 - .85 * t, uvw: 1 }); } };
  const out = {}; for (const [key, fn, n] of [['lash', lash, 3], ['top', jacket, 4], ['pants', jeans, 3], ['shoes', shoe, 3], ['bag', bag, 3]]) for (let i = 1; i <= n; i++) out[key + i] = fn(i);
  return out;
}
