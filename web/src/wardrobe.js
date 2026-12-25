// Thời trang và trang điểm cho ngựa. "Hàng hiệu" ở đây là nhà mốt riêng của game (VB - Vó Bão), không chép logo thương hiệu thật.
// Quần áo, giày, túi may theo số đo lấy từ chính lưới ngựa gốc; son phấn vẽ trong shader lông (horse.js).
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], nor = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, mix = (a, b, t) => a + (b - a) * t;
const st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), ridge = (x) => 1 - Math.abs(Math.sin(x));
/** Vùng may trên da (m): dương ở trong. Dùng chung cho thợ may và cho phần da lùi vào dưới vải. */
export const tailCut = (p) => Math.hypot(p[0], p[1] - 1.635, Math.max(0, p[2] + .90)) - .045;
const waist = (p) => p[2] + .33 + (p[1] - 1.35) * .10, neckline = (p) => -((p[1] - 1.50) * .50 + (p[2] - .80) * .86) * .98;
export const REGION = {
  pants: (p) => Math.min(-waist(p) + .03, p[1] - .27, tailCut(p)),
  top: (p) => Math.min(waist(p) + .03, neckline(p), p[2] > .2 ? p[1] - .36 : 9),
  vest: (p) => Math.min(waist(p) + .03, neckline(p), p[2] > .2 ? p[1] - 1.06 : 9),
  short: (p) => Math.min(-waist(p) + .03, p[1] - .80, tailCut(p)) };
/** k = bộ dụng cụ của decor.js: {S, M, P, I, ribbon, loop, side, sew}. Trả về các món theo tên khoá + số. */
export function wardrobeItems(k) {
  const { S, M, P, I, ribbon, loop, side, sew, arc } = k;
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
  // trục chân để đặt đường may dọc phía ngoài
  const axis = (p) => { const c = at(leg(p[0] < 0 ? -1 : 1, p[2] > 0), Math.min(1.08, Math.max(.02, p[1]))); return [c.x, c.z]; };
  /** lệch khỏi đường may ngoài (m): theo ống chân, lên hông thì đi thẳng tới cạp */
  const seam = (p) => { const s = Math.sign(p[0]) || 1, [cx, cz] = axis(p), z1 = p[2] > 0 ? .46 : -.58, z = mix(cz, z1, st(.85, 1.25, p[1])); return p[1] > .9 || (p[0] - cx) * s > 0 ? p[2] - z : 9; };
  /** toạ độ vải: trên mình theo chiều dọc và vòng thân, xuống chân thì quấn quanh ống chân để hoa văn không bị kéo thành sọc */
  const clothUV = (p, n, e) => { const w = st(1.16, .96, p[1]) * Math.max(st(.26, .40, p[2]), st(-.42, -.56, p[2])), y = arc(p); if (w < .001) return [p[2], y, e, 9]; const [cx, cz] = axis(p), s = Math.sign(p[0]) || 1, a = Math.atan2(p[2] - cz, (p[0] - cx) * s), f = Math.abs(a) > 1.5708 ? Math.sign(a) * 3.14159 - a : a, y0 = arc([.32 * s, 1.10, p[2]]) + 1.10 - p[1]; return [mix(p[2], cz + f * .09, w), mix(y, y0, w), e, 9]; };
  const lower = (y) => (p) => y - p[1];
  /** s: 1 sneaker, 2 bốt, 3 giày thấp. low: thu ngắn cổ bốt khi mặc quần áo dài để ống vải trùm lên, không đè nhau */
  const shoeCut = (g, s, mat, hem, sole, uv, dress) => { const low = g.low ? .255 : .37;
    if (s === 1) { sew(g, mat, lower(.150), (p) => .008 + .012 * bell(p[1], .05, .05), { edge: .022, hem: .008, hemMat: hem, floor: .012, uv }); dress?.(); sew(g, sole, lower(.036), .017, { edge: .022, hem: .005, floor: .002 }); }
    else if (s === 2) { sew(g, mat, lower(low), (p) => .008 + .008 * bell(p[1], .05, .05), { edge: .026, hem: .007, hemMat: hem, floor: .010, uv, fold: (p) => .006 * bell(p[1], .20, .05) * ridge(p[1] * 85) }); dress?.(); sew(g, sole, lower(.030), .015, { edge: .022, hem: .005, floor: .002 }); }
    else { sew(g, mat, lower(.125), (p) => .009 + .008 * bell(p[1], .05, .05), { edge: .022, hem: .006, hemMat: hem, floor: .002, uv }); } };
  const shoe = (kind) => (g) => shoeCut(g, kind, [0, M.sneaker, M.boot, M.patent][kind], [0, M.silk, M.boot, M.patent][kind], kind === 1 ? M.sole : M.strap);
  // nếp vải: gấu quần dồn, khuỷu sau, gối và háng; chỗ khác để phẳng
  const legFold = (p, front) => { const y = p[1], [cx, cz] = axis(p), a = Math.atan2(p[2] - cz, p[0] - cx), hinge = front ? .50 : .64, back = .5 + .5 * Math.cos(a - (front ? -1.57 : 1.57)); return .0085 * bell(y, front ? .43 : .34, .055) * ridge(y * 78 + 1.1 * Math.sin(a + 1)) + .0080 * bell(y, hinge, .07) * back * ridge(y * 66 + 1.4 * Math.cos(a)) + .0070 * bell(y, 1.02, .09) * ridge(y * 46 + p[2] * 22) * st(.02, .10, Math.abs(p[0])); };
  const jeans = (kind) => (g) => { const mat = kind === 2 ? M.denimK : M.denim;
    sew(g, mat, REGION.pants, (p) => .010 + .005 * bell(p[1], .30, .06), { edge: .034, hem: .0075, fold: (p) => legFold(p, false), uv: (p, n, e) => [seam(p), e, kind === 3 ? 1 : 0, Math.abs(n[0])] }); };
  const belt = (g) => { sew(g, M.strap, (p) => .021 - Math.abs(waist(p) + .012), .0215, { edge: .034, hem: .004, smooth: 10, uv: (p) => [p[1] + p[0], .5 + (waist(p) + .012) / .046, 0, 0] }); const h = S.ray([.6, 1.40, -.352], [-1, 0, 0]); if (h) for (const [y, z] of [[.022, 0], [-.022, 0]]) ribbon(g, [-.026, 0, .026].map((q) => ({ ...h, p: add(h.p, [.026, y, q]) })), .008, .004, M.brass, { lift: 0 }); };
  /** quần áo theo số liệu của kho đồ (gear/data.js) */
  const wear = {
    pants: (r, tint, MAT, sf) => (g) => { const den = r.m === 'denim'; tint(g, r.a, r.b, r.pat); sew(g, MAT[r.m], r.cut === 'short' ? REGION.short : REGION.pants, (p) => .010 + (r.puff ? .006 : 0) + .005 * bell(p[1], .30, .06), { edge: .034, hem: r.puff ? .010 : .0075, hemMat: den ? MAT.denim : MAT[r.m] + 40, fold: (p) => legFold(p, false) + (r.puff ? .012 * Math.sqrt(Math.abs(Math.sin((p[1] < 1.0 ? p[1] : p[2]) * 32))) : 0), uv: den ? (p, n, e) => [seam(p), e, 0, Math.abs(n[0])] : sf }); },
    top: (r, tint, MAT, sf) => (g) => { const puff = r.puff, fur = r.m === 'fur' ? .010 : 0, vest = r.cut === 'vest'; tint(g, r.a, r.b, r.pat); const quilt = (p) => (puff ? .016 * Math.sqrt(Math.abs(Math.sin((p[1] < .98 && p[2] > .25 ? p[1] : p[2]) * 34))) : 0), hm = MAT[r.m] + (r.m === 'fur' || r.m === 'leather' ? 0 : 40);
      sew(g, MAT[r.m], vest ? REGION.vest : REGION.top, (p) => .017 + fur + .006 * bell(waist(p), .02, .05), { edge: puff ? .026 : .034, hem: puff || fur ? .012 : .0095, hemMat: hm, fold: (p) => quilt(p) + (puff ? 0 : legFold(p, true) * (p[2] > .2 && p[1] < 1.15 ? 1 : 0)), uv: sf });
      if (r.rib) tint(g, r.b, r.a); sew(g, r.rib ? MAT.knit : MAT[r.m], (p) => Math.min(neckline(p) + .045, -neckline(p) + .030), (puff ? .029 : .024) + fur, { edge: .03, hem: puff ? .012 : .009, hemMat: r.rib ? MAT.knit : hm, uv: sf }); },
    shoes: (r, tint, MAT, sf) => (g) => { tint(g, r.a, r.b, r.pat); shoeCut(g, r.s, MAT[r.m], MAT[r.m] + 40, MAT.rubber, sf, () => tint(g, r.sole, r.sole)); if (r.s !== 3) return; tint(g, r.sole); sew(g, MAT.rubber, lower(.022), .014, { edge: .022, hem: .004, floor: .002 }); },
    bag: (r, tint, MAT) => (g) => { tint(g, r.a, r.b, r.pat); bagCut(g, MAT[r.m], MAT.leather, MAT.metal, 'straw knit fabric silk'.includes(r.m) ? 9 : 0, () => tint(g, 0x2a1810, 0x6a3a1c), () => tint(g, r.b)); },
    lash: (r, tint, MAT) => { const [N, len, curl, col, wing, w = 1, fx = 0] = r; return (g) => lashCut(g, N, len / 100, curl, (i) => { const h = fx === 3 ? [0xff3050, 0xff9a20, 0xf0e020, 0x30c050, 0x30a0f0, 0x9040f0][i % 6] : col; tint(g, h, h); return fx === 1 ? MAT.metal : fx === 2 ? MAT.glow : fx === 3 ? MAT.silk : MAT.plast; }, wing, w); } };
  const jacket = (kind) => (g) => { const mat = [0, M.leatherK, M.hoodie, M.mono, M.puffer][kind], puff = kind === 4;
    const quilt = (p, n) => (puff ? .016 * Math.sqrt(Math.abs(Math.sin((p[1] < .98 && p[2] > .25 ? p[1] : p[2]) * 34))) : 0);
    sew(g, mat, REGION.top, (p, f) => (puff ? .016 : .018) + .006 * bell(waist(p), .02, .05), { edge: puff ? .026 : .034, hem: puff ? .012 : .0095, hemMat: kind === 2 ? M.rib : mat, fold: (p, n) => quilt(p, n) + (puff ? 0 : legFold(p, true) * (p[2] > .2 && p[1] < 1.15 ? 1 : 0)), uv: (p, n, e) => [seam(p), e, waist(p), n[2]] });
    // cổ áo đứng: cùng cách cắt, ôm chân cổ
    sew(g, kind === 2 ? M.rib : mat, (p) => Math.min(neckline(p) + .045, -neckline(p) + .030), puff ? .030 : .025, { edge: .03, hem: puff ? .012 : .009, uv: (p, n, e) => [9, e, 9, 0] }); };
  const bag = (kind) => (g) => bagCut(g, [0, M.mono, M.quilt, M.pinkbag][kind], M.strap, M.brass, 0);
  /** túi đeo chéo: có yên hay chăn trên lưng thì lùi ra sau yên, quai nằm trên lớp ngoài cùng */
  const bagCut = (g, mat, strap, brass, uw, t1, t2) => { const o = g.o || 0, c = [-.43 - o - (g.rear ? .02 : 0), 1.10 + (g.rear ? .06 : 0), g.rear ? -.47 : .24];
    const rows = [], NY = 10, NB = 28; for (let i = 0; i <= NY; i++) { const t = i / NY, y = c[1] - .15 + .27 * t, w = .175 - .040 * t, d = .075 - .030 * t, e = i === 0 || i === NY ? .55 : 1; rows.push(Array.from({ length: NB + 1 }, (_, a) => { const an = a / NB * 6.283185, cs = Math.cos(an), sn = Math.sin(an), ux = Math.sign(cs) * Math.abs(cs) ** .45, uz = Math.sign(sn) * Math.abs(sn) ** .45; return { p: [c[0] + ux * d * e, y, c[2] + uz * w * e], n: nor([cs, i === 0 ? -1 : i === NY ? 1 : 0, sn]) }; })); }
    const hip = S.ray([.001, 2.6, c[2]], [0, -1, 0]); const hold = S.near(hip.p), one = { j: hold.j, w: hold.w };
    const put = (row) => row.map((v) => ({ ...v, ...one })); const b = g.p.length / 3, W = NB + 1; rows.forEach((row, i) => row.forEach((v, a) => g.v(v.p, v.n, mat, one, { uv: uw ? [a / NB * .8, i / NY * .27, 1, 9] : [a / NB, i / NY, 0, 0] }))); for (let i = 0; i < NY; i++) for (let a = 0; a < NB; a++) { const o = b + i * W + a; g.q(o, o + W, o + W + 1, o + 1); }
    t1?.(); { const top = c[1] + .12; ribbon(g, put(Array.from({ length: 13 }, (_, q) => { const u = q / 12, a = u * Math.PI; return { p: [c[0] - .005, top + .11 * Math.sin(a), c[2] - .09 * Math.cos(a)], n: [-1, 0, 0] }; })), .022, .006, strap, { lift: 0 }); }
    if (!g.solo) ribbon(g, put([[c[0], c[1] + .22, c[2]], [-.36 - o, 1.45, c[2]], [-.20, hip.p[1] + .015 + o, c[2]], [0, hip.p[1] + .03 + o, c[2]], [.24 + o, hip.p[1] - .04 + o, c[2]]].map((p) => ({ p, n: nor([p[0], .8, 0]) }))), .028, .006, strap, { lift: .004 }); t2?.();
    ribbon(g, put([-.075, -.025, .025, .075].map((z) => ({ p: [c[0] - .078, c[1] + .04, c[2] + z], n: [-1, 0, 0] }))), .035, .010, brass, { lift: 0 }); };
  // mi giả: từng sợi cong mọc từ mí trên
  const eyePts = []; for (let t = 0; t < I.length; t += 3) { const p = [I[t], I[t + 1], I[t + 2]].map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); if (p.every((q) => q[1] > 1.85 && q[1] < 2.15 && q[2] > 1.3 && q[2] < 1.55)) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) eyePts.push([0, 1, 2].map((q) => p[0][q] + (p[1][q] - p[0][q]) * i / 6 + (p[2][q] - p[0][q]) * j / 6)); }
  const surfX = (y, z) => { let m = .06; for (const p of eyePts) if (Math.abs(p[1] - y) < .010 && Math.abs(p[2] - z) < .010) m = Math.max(m, p[0]); return m; };
  /** N sợi mỗi mắt, dài len (m), độ cong, màu theo sợi, wing: đuôi mắt dài hơn, w: bề rộng sợi */
  const lashCut = (g, N, len, curl, matOf, wing = 0, w = 1) => { const CA = Math.cos(-.395), SA = Math.sin(-.395), o = g.o || 0;
    for (const sg of [-1, 1]) for (let i = 0; i < N; i++) { const mat = matOf(i), f = i / (N - 1), s = .098 + .080 * f, u = .030 + .014 * Math.sin(Math.PI * f), y = 2.06 + s * SA + u * CA, z = 1.30 + s * CA - u * SA, x = surfX(y, z) + .003 + o, wt = S.near([sg * x, y, z]), L = len * (wing ? .45 + .85 * (1 - f) : .65 + .5 * Math.sin(Math.PI * (f * .8 + .1))), back = (.5 - f) * .7 + (wing ? .5 : 0);
      const curve = [0, 1, 2, 3, 4].map((q) => { const t = q / 4; return { p: [sg * (x + L * .75 * t), y + L * (.15 * t + .75 * t * t * curl), z - L * back * t], n: [0, 0, 1], j: wt.j, w: wt.w }; });
      ribbon(g, curve, .0068 * w, .001, mat, { lift: 0, twist: (t) => (w > 2 ? .35 + 1.1 * Math.sin(Math.PI * (.12 + .80 * t)) : 1 - .85 * t), uvw: 1 }); } };
  const out = { wear, clothUV }; for (const [key, fn, n] of [['top', jacket, 4], ['pants', jeans, 3], ['belt', () => belt, 1], ['shoes', shoe, 3], ['bag', bag, 3]]) for (let i = 1; i <= n; i++) out[key + i] = fn(i);
  return out;
}
