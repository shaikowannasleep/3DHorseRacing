// Kiểu tóc và màu nhuộm kiểu "trẻ trâu" cho ngựa. Mỗi kiểu là một bộ dải sợi mọc từ sống cổ, gáy và đỉnh đầu,
// dùng chung vật liệu bờm: loại 3 = vuốt keo (gần như đứng yên), loại 4 = đuôi dài buông (bay theo gió).
// Tóc (trán, đỉnh đầu) và bờm (dọc cổ) chọn riêng, mỗi phần có kiểu, màu nhuộm và độ cao của mình.
export const STYLES = ['Tự nhiên', 'Mohican', 'Mohican chéo', 'Vuốt bồng', 'HKT mái dài', 'Đầu sư tử', 'Đầu moi', 'Gợn sóng', 'Xoăn xù', 'Dreadlock', 'Búi củ tỏi', 'Cạo sạch'];
export const MANES = ['Bờm gốc', 'Bờm bay', 'Bờm dài', 'Tết bím', 'Mohican', 'Mohican chéo', 'Mullet', 'HKT tỉa lớp', 'Sư tử', 'Cắt ngắn', 'Gợn sóng', 'Xoăn xù', 'Dreadlock', 'Cạo sạch'];
/** kiểu dựng của từng lựa chọn bờm (0 = bờm thường, -1 = cạo) */
export const MANE_STYLE = [0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -1];
export const TOP_STYLE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, -1];
export const DYES = ['Màu gốc', 'Bạch kim', 'Khói ngọn', 'Vàng chóe', 'Đỏ rực', 'Xanh dương', 'Ba màu', 'Tím lịm', 'Hồng phấn', 'Xanh lá', 'Cầu vồng', 'Trắng tuyết', 'Đen tuyền', 'Nâu tây', 'Hồng tím'];
/** [kiểu chuyển, chân tóc, ngọn, khối thứ ba] theo màu tuyến tính. 1 = chân -> ngọn, 2 = ba khối, 3 = cầu vồng dọc cổ. */
export const DYE_COLORS = [null,
  [1, [.10, .075, .06], [.85, .80, .68]], [1, [.012, .010, .012], [.40, .43, .48]], [1, [.30, .14, .012], [.98, .70, .05]],
  [1, [.09, .004, .004], [.80, .03, .02]], [1, [.004, .016, .08], [.02, .28, .90]], [2, [.82, .03, .20], [.98, .40, .015], [.06, .58, .10]],
  [1, [.05, .004, .10], [.40, .06, .85]], [1, [.60, .12, .22], [.95, .55, .66]], [1, [.004, .06, .025], [.08, .72, .22]], [3, [1, 0, 0], [0, 0, 1]],
  [1, [.70, .70, .72], [.96, .97, 1.0]], [1, [.004, .004, .005], [.020, .020, .028]], [1, [.035, .012, .004], [.36, .15, .045]], [1, [.85, .04, .35], [.20, .03, .70]]];

const mix = (a, b, t) => a + (b - a) * t, cl = (x) => Math.min(1, Math.max(0, x)), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], nor = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** card(pts, dir, side, zone, kind, width, segments) là hàm dựng một dải của hairGeo; S để dò mặt cổ và đầu; k = mật độ theo mức chi tiết. */
export function styleCards(style, card, S, r, k, top) {      // top: chỉ dựng phần trán/đỉnh đầu; ngược lại chỉ dọc cổ
  const sg = k > .6 ? 6 : k > .3 ? 4 : 3, wd = k > .6 ? 1.2 : k > .3 ? 1.8 : 2.7, BIG = 1.22, Z0 = .60, Z1 = 1.34;
  const zone = (z) => cl((Z1 - z) / (Z1 - Z0));                    // 0 = trước trán, 1 = u vai
  const root = (x, z) => { const h = S.ray([x, 2.7, z], [0, -1, 0]); if (!h || h.p[1] < 1.6 + .5 * (z - .56)) return null; h.p[1] -= .008; return h; };
  /** một lọn: chân h, điểm uốn m và ngọn e tính từ chân (đường cong Bézier bậc hai) */
  const lock = (h, m, e, width, { kind = 3, side, z = h.p[2], wave = 0, curl = 0, turns = 3 } = {}) => {
    if ((z >= 1.14) !== top) return;
    const ph = r() * 6.283, bend = (t, q) => (wave ? (q === 0 ? wave * Math.sin(t * 9.5 + z * 40) * t : 0) : 0) + (curl ? curl * t * (q === 0 ? Math.cos(t * turns * 6.283 + ph) : q === 2 ? Math.sin(t * turns * 6.283 + ph) : 0) : 0);
    const at = (t) => [0, 1, 2].map((q) => h.p[q] + BIG * (2 * t * (1 - t) * m[q] + t * t * e[q]) + bend(t, q));
    const d = (t) => nor([0, 1, 2].map((q) => 2 * (1 - 2 * t) * m[q] + 2 * t * e[q]));
    card((t) => ({ p: at(t), d: d(t), j: h.j, w: h.w }), null, side || (r() < .5 ? [0, .25, 1] : [1, 0, r() - .5]), zone(z), kind, width * wd, wave || curl ? sg * 3 : sg);
  };
  /** rải n lọn dọc sống cổ từ za tới zb, bề ngang ±half */
  const strip = (n, za, zb, half, f) => { const N = Math.max(3, Math.round(n * k)); for (let i = 0; i < N; i++) { const u = (i + r()) / N, z = mix(za, zb, u), x = (r() * 2 - 1) * half, h = root(x, z); if (h) f(h, u, x / (half || 1), z); } };
  const j = (a) => (r() - .5) * a;

  if (style === 1) {                 // Mohican: dải giữa dựng đứng, chóp nhọn, hai bên cạo
    strip(230, .62, 1.33, .017, (h, u, sx) => { const H = (.10 + .09 * Math.sin(Math.PI * cl(u * .85 + .12))) * (.8 + .4 * r()), e = [sx * .025 + j(.02), H, -.05 + j(.05)]; lock(h, [e[0] * .3, H * .6, .012], e, .046); });
  } else if (style === 2) {          // Mohican chéo: hất xiên về trước và lệch một bên, cao dần về trán
    strip(260, .62, 1.34, .028, (h, u) => { const H = (.10 + .17 * u * u) * (.8 + .4 * r()), F = .06 + .17 * u * u, e = [.05 + .11 * u + j(.03), H * .85, F + j(.03)]; lock(h, [e[0] * .2, H * .75, F * .1], e, .044); });
  } else if (style === 3) {          // Vuốt bồng: mái dựng cao rồi đổ sang một bên, đuôi mullet dài ở cuối gáy
    strip(130, 1.14, 1.34, .040, (h) => { const H = .24 + .08 * r(), e = [.15 + j(.06), .13 + j(.07), .17 + j(.08)]; lock(h, [-.04 + j(.04), H * 1.15, .03], e, .062, { side: [r() < .5 ? 1 : .3, 0, 1] }); });
    strip(80, .88, 1.16, .022, (h, u) => { const H = .06 + .07 * u; lock(h, [j(.02), H, -.03], [j(.05), H * .9, -.11], .044); });
    strip(70, .58, .86, .030, (h, u, sx) => { const s = sx < 0 ? -1 : 1, L = .28 + .16 * r(); lock(h, [s * .08, .03, -L * .35], [s * (.10 + j(.04)), -L * .7, -L * .7], .030, { kind: 4 }); });
  } else if (style === 4) {          // HKT: đỉnh đánh rối dựng ngược, mái xéo dài che một mắt, gáy dài
    strip(110, 1.05, 1.33, .045, (h, u, sx) => { const e = [sx * .10 + j(.08), .14 + .08 * r(), -.07 + j(.12)]; lock(h, [e[0] * .3, e[1] * .7, .01], e, .040); });
    strip(90, 1.22, 1.34, .030, (h) => { const L = .30 + .12 * r(), x = .17 + j(.06); lock(h, [x, .13, L * .40], [x + .03 + j(.03), -L * .55, L * .85], .046, { kind: 4, side: [1, .2, -.3] }); });
    strip(130, .58, 1.08, .030, (h, u, sx) => { const s = sx < 0 ? -1 : 1, L = .20 + .12 * r(); lock(h, [s * .11, .06, -.03], [s * (.13 + j(.05)), -L, -.10 + j(.05)], .040, { kind: 4 }); });
  } else if (style === 5) {          // Đầu sư tử: xù to, tỏa mọi phía
    strip(330, .62, 1.33, .050, (h, u, sx) => { const a = sx * 1.35 + j(.5), L = (.13 + .10 * r()) * (.8 + .5 * Math.sin(Math.PI * u)), e = [Math.sin(a) * L, Math.cos(a) * L, -.04 + j(.12)]; lock(h, [e[0] * .45 + j(.03), e[1] * .7 + .02, e[2] * .2], e, .046); });
  } else if (style === 6) {          // Đầu moi: tóc ôm sát, chải về trước, mái bằng phủ trán
    strip(260, .64, 1.24, .040, (h, u, sx) => { lock(h, [sx * .04, .10, .05], [sx * .09 + j(.02), .025, .13 + j(.03)], .050, { side: [1, 0, j(.6)] }); });
    strip(90, 1.24, 1.33, .046, (h) => { lock(h, [j(.02), .12, .11], [j(.03), -.06 + j(.012), .23 + j(.012)], .048, { side: [1, 0, 0] }); });
  }
  else if (style === 7) {          // Gợn sóng: buông dài, lượn hai bên cổ
    strip(150, .60, 1.33, .026, (h, u, sx) => { const sd = sx < -.3 ? -1 : 1, L = (.24 + .12 * r()) * (h.p[2] >= 1.14 ? .6 : 1); lock(h, [sd * .11, .07, -.04], [sd * (.12 + j(.03)), -L, -.10 + j(.04)], .046, { kind: 4, wave: .022 }); });
  } else if (style === 8) {          // Xoăn xù: lọn xoắn tròn, phồng to
    strip(170, .60, 1.34, .040, (h, u, sx) => { const a = sx * 1.2 + j(.5), L = .09 + .08 * r(); lock(h, [Math.sin(a) * L * .6, Math.cos(a) * L * .8, j(.05)], [Math.sin(a) * L, Math.cos(a) * L * .8, j(.08)], .026, { curl: .024, turns: 2.5 }); });
  } else if (style === 9) {          // Dreadlock: lọn tròn dày, rủ nặng
    strip(46, .62, 1.33, .034, (h, u, sx) => { const sd = sx < 0 ? -1 : 1, L = (.24 + .10 * r()) * (h.p[2] >= 1.14 ? .65 : 1), x = sd * (.10 + j(.06)); for (const a of [[0, 0, 1], [1, 0, 0], [.7, 0, .7]]) lock(h, [x * .8, .09, -.02], [x * 1.2, -L, -.05], .030, { kind: 4, side: a, curl: .004, turns: 6 }); });
  } else if (style === 10) {         // Búi củ tỏi trên đỉnh, chân tóc vuốt sát
    const c = root(0, 1.25); if (c && top) for (let i = 0; i < Math.round(110 * k); i++) { const a = r() * 6.283, b = Math.acos(r() * 1.6 - .6), R = .052, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], h = { ...c, p: [c.p[0], c.p[1] + .055, c.p[2]] }; lock(h, [d[0] * R * 1.3, d[1] * R * 1.3, d[2] * R * 1.3], [t[0] * R + d[0] * R * .7, d[1] * R, t[2] * R + d[2] * R * .7], .030, { side: t, z: 1.25 }); }
  }
}
