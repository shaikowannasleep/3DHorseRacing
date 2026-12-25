// Tóc và bờm: mỗi lọn là một khối riêng (ống thuôn có chóp nhọn, tiết diện dẹt hoặc tròn), mọc từ da rồi rủ theo trọng lực và trượt trên mặt cổ, đầu.
// Không dùng mảng tóc của lưới gốc. Tóc (trán, đỉnh đầu) và bờm (dọc cổ) chọn riêng; chiều dài, độ dày và số lọn chỉnh bằng số.
import * as THREE from 'three';
export const STYLES = ['Tự nhiên', 'Mohican', 'Mohican chéo', 'Vuốt bồng', 'HKT mái dài', 'Đầu sư tử', 'Đầu moi', 'Gợn sóng', 'Xoăn xù', 'Dreadlock', 'Búi củ tỏi', 'Cạo sạch', 'Undercut vuốt ngược', 'Đầu nấm', 'Rẽ ngôi 7/3', 'Mái ngố', 'Layer Hàn', 'Nhím cao', 'Đinh lớn', 'Húi cua', 'Xoăn lơi dài', 'Dread ngắn', 'Đuôi ngựa', 'Rẽ ngôi giữa', 'Tổ quạ', 'Mái bay', 'Xù bông', 'Con nhím', 'Điện giật', 'Gợn sóng dài'];
export const MANES = ['Rủ một bên', 'Bờm bay', 'Bờm dài', 'Tết bím', 'Mohican', 'Mohican chéo', 'Mullet', 'HKT tỉa lớp', 'Sư tử', 'Cắt ngắn', 'Gợn sóng', 'Xoăn xù', 'Dreadlock', 'Cạo sạch', 'Thác đổ', 'Rủ hai bên', 'Nhím cao', 'Đinh lớn', 'Xoăn lơi dài', 'Xù bông', 'Dread ngắn', 'Bím dày', 'Bím hai bên', 'Húi cua', 'Ngược gió', 'Tổ quạ', 'Sóng lớn', 'Răng cưa', 'Chổi La Mã', 'Layer Hàn'];
export const DYES = ['Màu gốc', 'Bạch kim', 'Khói ngọn', 'Vàng chóe', 'Đỏ rực', 'Xanh dương', 'Ba màu', 'Tím lịm', 'Hồng phấn', 'Xanh lá', 'Cầu vồng', 'Trắng tuyết', 'Đen tuyền', 'Nâu tây', 'Hồng tím', 'Xanh ngọn trắng', 'Cam cháy', 'Đỏ ngọn đen', 'Xanh rêu', 'Hồng khói', 'Tím bạc', 'Xanh neon', 'Vàng ngọn đen', 'Đỏ ngọn vàng', 'Kem dâu', 'Kẹo bông', 'Hoàng hôn', 'Đại dương', 'Ngân hà', 'Cực quang'];
/** [kiểu chuyển, chân tóc, ngọn, khối thứ ba] theo màu tuyến tính. 1 = chân -> ngọn, 2 = ba khối, 3 = cầu vồng dọc cổ. */
export const DYE_COLORS = [null,
  [1, [.10, .075, .06], [.85, .80, .68]], [1, [.012, .010, .012], [.40, .43, .48]], [1, [.30, .14, .012], [.98, .70, .05]],
  [1, [.09, .004, .004], [.80, .03, .02]], [1, [.004, .016, .08], [.02, .28, .90]], [2, [.82, .03, .20], [.98, .40, .015], [.06, .58, .10]],
  [1, [.05, .004, .10], [.40, .06, .85]], [1, [.60, .12, .22], [.95, .55, .66]], [1, [.004, .06, .025], [.08, .72, .22]], [3, [1, 0, 0], [0, 0, 1]],
  [1, [.70, .70, .72], [.96, .97, 1.0]], [1, [.004, .004, .005], [.020, .020, .028]], [1, [.035, .012, .004], [.36, .15, .045]], [1, [.85, .04, .35], [.20, .03, .70]],
  [1, [.01, .16, .55], [.92, .95, 1.0]], [1, [.28, .05, .006], [.95, .28, .02]], [1, [.70, .015, .02], [.010, .006, .008]], [1, [.02, .035, .012], [.20, .27, .07]], [1, [.16, .10, .12], [.80, .40, .50]], [1, [.10, .05, .20], [.72, .68, .86]], [1, [.10, .60, .02], [.55, 1.0, .08]], [1, [.95, .55, .03], [.012, .010, .010]], [1, [.65, .02, .015], [1.0, .62, .03]],
  [2, [.90, .85, .80], [.95, .35, .45], [.85, .06, .16]], [2, [.95, .55, .75], [.55, .75, 1.0], [.95, .92, .98]], [2, [.95, .55, .06], [.90, .14, .06], [.25, .03, .30]], [2, [.55, .92, .88], [.03, .40, .62], [.01, .05, .25]], [2, [.02, .01, .10], [.35, .04, .60], [.10, .45, .95]], [2, [.05, .90, .50], [.03, .50, .85], [.50, .08, .85]]];

const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/**
 * Số đo gốc của từng kiểu: n số lọn, len dài (m), w bề ngang lọn (m). Người chơi nhân lên bằng số.
 * z: đoạn mọc tóc, half: nửa bề ngang chân tóc, flat: độ dẹt (1 = tròn), sub: số chóp trong một lọn, grav: sức rủ, loose: bay theo gió khi chạy.
 * at(u, x, r): u dọc đoạn mọc (0 = phía vai), x = -1..1 ngang; trả về hướng mọc d, hệ số dài l, hướng chải c và lực chải ck.
 */
const side = (x, r) => (Math.abs(x) > .25 ? Math.sign(x) : r() < .5 ? -1 : 1), one = (r) => (r() < .84 ? -1 : 1), J = (r, a) => (r() - .5) * a;
const TOP = [
  { n: 17, len: .31, w: .048, z: [1.235, 1.335], half: .034, flat: .5, sub: 3, grav: 7, loose: .6, at: (u, x, r) => ({ d: [x * .5, .55, .8 + J(r, .2)], l: .75 + .4 * r() }) },
  { n: 24, len: .18, w: .058, z: [1.155, 1.345], half: .010, flat: .42, sub: 3, grav: 0, fin: 1, at: (u, x, r) => ({ d: [x * .10 + J(r, .08), 1, mix(-.45, .30, u) + J(r, .1)], l: .85 + .25 * Math.sin(Math.PI * cl(u * .8 + .2)) + .12 * r() }) },
  { n: 26, len: .24, w: .058, z: [1.155, 1.345], half: .018, flat: .45, sub: 3, grav: 1.2, fin: 1, at: (u, x, r) => ({ d: [.42 + J(r, .12), .85, mix(-.2, .55, u)], l: mix(.62, 1.1, u) + .12 * r(), c: [.7, .1, .7], ck: 2.5 }) },
  { n: 28, len: .34, w: .070, z: [1.17, 1.350], half: .040, flat: .42, sub: 3, grav: 0, at: (u, x, r) => ({ d: [x * .30 - .05, mix(.5, .8, u), mix(-.5, .9, u)], l: mix(.55, 1.05, u) + .08 * r(), c: [.26 + x * .3, mix(-.10, .16, u), -1], ck: 15 }) },
  { n: 36, len: .42, w: .048, z: [1.17, 1.350], half: .042, flat: .42, sub: 3, grav: 6, loose: .5, at: (u, x, r) => (u > .45 ? { d: [.40 + J(r, .15), .75, .55], l: .85 + .3 * r(), c: [.62, -.55, .62], ck: 7 } : { d: [x * .7 + J(r, .4), .9, -.35 + J(r, .5)], l: .42 + .22 * r(), g: .8, stiff: 1 }) },
  { n: 48, len: .26, w: .058, z: [1.155, 1.345], half: .048, flat: .5, sub: 3, grav: 2.2, at: (u, x, r) => { const a = x * 1.5 + J(r, .3); return { d: [Math.sin(a), Math.cos(a), mix(-.7, .8, u) + J(r, .3)], l: .75 + .4 * r() }; } },
  { n: 44, len: .175, w: .050, z: [1.17, 1.350], half: .046, flat: .36, sub: 2, grav: 9, at: (u, x, r) => ({ d: [x * .75, .62, .55], l: .92 + .16 * r(), c: [x * .28, -.12, 1], ck: 9 }) },
  { n: 24, len: .42, w: .052, z: [1.19, 1.345], half: .044, flat: .42, sub: 3, grav: 7, loose: .6, wave: .016, at: (u, x, r) => { const s = side(x, r); return { d: [s * .7, .6, .35], l: .75 + .4 * r(), c: [s * .3, -1, .45], ck: 3 }; } },
  { n: 60, len: .20, w: .027, z: [1.155, 1.345], half: .048, flat: .9, sub: 1, grav: 2.5, curl: [.021, 24], at: (u, x, r) => { const a = x * 1.35 + J(r, .5); return { d: [Math.sin(a), Math.cos(a), mix(-.7, .8, u) + J(r, .4)], l: .7 + .5 * r() }; } },
  { n: 28, len: .34, w: .031, z: [1.17, 1.345], half: .046, flat: 1, sub: 1, grav: 9, loose: .3, dread: 1, at: (u, x, r) => { const s = side(x, r), f = u > .72; return f ? { d: [x * .7 + J(r, .2), .5, .85], l: .62 + .25 * r() } : { d: [s * .95, .62, -.05 + J(r, .5)], l: .8 + .35 * r() }; } },
  { n: 22, len: .13, w: .036, z: [1.16, 1.350], half: .046, flat: .4, sub: 1, bun: 1, at: () => ({ d: [0, 1, 0] }) },
  null];
const MANE = [
  { n: 48, len: .32, w: .056, z: [.60, 1.18], half: .016, flat: .42, sub: 3, grav: 8, loose: 1, at: (u, x, r) => { const s = one(r); return { d: [s * .85, .55, -.18 + J(r, .2)], l: mix(.72, 1, sm(0, .25, u)) * (.8 + .35 * r()) }; } },
  { n: 52, len: .38, w: .056, z: [.60, 1.18], half: .018, flat: .42, sub: 3, grav: 1.5, loose: 1, at: (u, x, r) => { const s = one(r); return { d: [s * .45, .85, -.55 + J(r, .3)], l: .75 + .45 * r(), c: [s * .45, -.12 + J(r, .4), -1], ck: 5 }; } },
  { n: 56, len: .54, w: .060, z: [.60, 1.18], half: .018, flat: .42, sub: 3, grav: 8, loose: 1, at: (u, x, r) => { const s = r() < .7 ? -1 : 1; return { d: [s * .85, .55, -.18 + J(r, .2)], l: mix(.7, 1, sm(0, .25, u)) * (.8 + .35 * r()) }; } },
  { n: 15, len: .30, w: .030, z: [.62, 1.17], half: .004, flat: .8, sub: 1, grav: 9, loose: .25, braid: 1, at: (u, x, r) => ({ d: [-.8, .45, -.08], l: .92 + .12 * r() }) },
  { n: 46, len: .21, w: .062, z: [.60, 1.18], half: .010, flat: .42, sub: 3, grav: 0, fin: 1, at: (u, x, r) => ({ d: [x * .08 + J(r, .08), 1, -.42 + J(r, .12)], l: mix(.55, 1, sm(0, .35, u)) * (.88 + .2 * r()) }) },
  { n: 46, len: .24, w: .062, z: [.60, 1.18], half: .016, flat: .45, sub: 3, grav: 1.4, fin: 1, at: (u, x, r) => ({ d: [.42 + J(r, .1), .9, -.3], l: mix(.5, 1, sm(0, .4, u)) * (.88 + .2 * r()), c: [.8, .1, -.4], ck: 2.5 }) },
  { n: 58, len: .42, w: .056, z: [.58, 1.18], half: .028, flat: .42, sub: 3, grav: 6, loose: .7, at: (u, x, r) => { const s = side(x, r); return u > .55 ? { d: [x * .6, .8, -.7], l: .32 + .14 * r(), c: [x * .4, -.1, -1], ck: 7 } : { d: [s * .55, .6, -.7], l: mix(1.05, .6, u / .55) * (.85 + .3 * r()), c: [s * .35, -.6, -1], ck: 2 }; } },
  { n: 66, len: .38, w: .046, z: [.60, 1.18], half: .024, flat: .42, sub: 2, grav: 7, loose: .6, at: (u, x, r) => { const s = side(x, r); return r() < .4 ? { d: [s * .55, 1, -.55 + J(r, .4)], l: .38 + .18 * r(), g: .8, stiff: 1 } : { d: [s * .85, .55, -.25], l: .7 + .45 * r() }; } },
  { n: 100, len: .32, w: .062, z: [.58, 1.18], half: .046, flat: .5, sub: 3, grav: 3.2, loose: .3, at: (u, x, r) => { const a = x * 1.5 + J(r, .35); return { d: [Math.sin(a), Math.cos(a), -.45 + J(r, .4)], l: .7 + .45 * r() }; } },
  { n: 80, len: .075, w: .030, z: [.58, 1.18], half: .013, flat: .6, sub: 3, grav: 0, fin: 1, at: (u, x, r) => ({ d: [x * .16 + J(r, .1), 1, -.35 + J(r, .1)], l: .92 + .16 * r() }) },
  { n: 48, len: .46, w: .056, z: [.60, 1.18], half: .020, flat: .42, sub: 3, grav: 8, loose: .8, wave: .018, at: (u, x, r) => { const s = side(x, r); return { d: [s * .85, .55, -.18 + J(r, .2)], l: mix(.7, 1, sm(0, .25, u)) * (.8 + .35 * r()) }; } },
  { n: 96, len: .24, w: .027, z: [.60, 1.18], half: .040, flat: .9, sub: 1, grav: 3, curl: [.022, 24], loose: .2, at: (u, x, r) => { const a = x * 1.3 + J(r, .5); return { d: [Math.sin(a), Math.cos(a), -.3 + J(r, .5)], l: .7 + .5 * r() }; } },
  { n: 52, len: .40, w: .032, z: [.60, 1.18], half: .026, flat: 1, sub: 1, grav: 9, loose: .3, dread: 1, at: (u, x, r) => { const s = side(x, r); return { d: [s * .95, .5, -.10 + J(r, .3)], l: mix(.7, 1, sm(0, .3, u)) * (.82 + .3 * r()) }; } },
  null];
// kiểu mở rộng: lấy một kiểu gốc rồi đổi số đo
{ const T = (i, o) => TOP.push({ ...TOP[i], ...o }), M = (i, o) => MANE.push({ ...MANE[i], ...o }), ball = (k, z0 = -.7) => (u, x, r) => { const a = x * 1.5 + J(r, .4); return { d: [Math.sin(a), Math.cos(a), mix(z0, .8, u) + J(r, .4)], l: 1 - k + 2 * k * r() }; };
  T(3, { n: 32, len: .27, w: .052, half: .030, at: (u, x, r) => ({ d: [x * .2, mix(.8, .7, u), mix(-.6, .5, u)], l: mix(.7, 1, u) + .08 * r(), c: [x * .2, .08, -1], ck: 12 }) }); T(6, { n: 52, len: .215, w: .044, half: .050, at: (u, x, r) => ({ d: [x * .9, .6, mix(-.5, .7, u)], l: .94 + .08 * r(), c: [x * .8, -.5, mix(-.5, .8, u)], ck: 6 }) });
  T(4, { n: 34, len: .30, w: .046, grav: 7, at: (u, x, r) => { const s = x > -.35 ? 1 : -1; return { d: [s * .7, .75, .30 + .3 * u], l: (s > 0 ? 1 : .6) * (.85 + .25 * r()), c: [s * .8, -.35, .35], ck: 5 }; } }); T(6, { n: 40, len: .15, w: .056, half: .044, sub: 1, at: (u, x, r) => ({ d: [x * .5, .6, .7], l: .98 + .05 * r(), c: [x * .15, -.2, 1], ck: 10 }) });
  T(7, { n: 34, len: .27, w: .044, wave: .010, grav: 5 }); T(1, { n: 30, len: .30, w: .044 }); T(1, { n: 9, len: .34, w: .070, flat: .9, sub: 1, half: .006 }); T(5, { n: 90, len: .045, w: .020, half: .050, flat: .8, sub: 1, grav: 0, at: ball(.1) }); T(8, { n: 40, len: .40, curl: [.024, 12], w: .032, grav: 6, loose: .4 });
  T(9, { n: 30, len: .16, w: .034 }); T(3, { n: 26, len: .48, w: .050, half: .036, grav: 3, loose: .7, at: (u, x, r) => ({ d: [x * .3, .9, -.5], l: .8 + .3 * r(), c: [x * .10, -.15, -1], ck: 9 }) }); T(0, { n: 30, len: .30, half: .040, grav: 6, at: (u, x, r) => { const s = x < 0 ? -1 : 1; return { d: [s * .8, .6, .5], l: .8 + .3 * r(), c: [s * .8, -.7, .35], ck: 4 }; } });
  T(5, { n: 56, len: .22, w: .040, grav: 1, at: (u, x, r) => ({ d: [J(r, 2), .8, J(r, 2)], l: .5 + .7 * r(), c: [J(r, 2), J(r, 1), J(r, 2)], ck: 4 }) }); T(0, { n: 24, len: .34, grav: 2, loose: 1, at: (u, x, r) => ({ d: [x * .4 + .3, .8, .5], l: .8 + .3 * r(), c: [.8, .15, .3], ck: 5 }) }); T(8, { n: 110, len: .17, half: .052, grav: .5, curl: [.018, 30], w: .026 });
  T(5, { n: 70, len: .13, w: .026, grav: 0, sub: 1, flat: .9, at: ball(.12) }); T(5, { n: 44, len: .30, w: .024, grav: 0, sub: 1, flat: .9, at: ball(.3) }); T(7, { n: 30, len: .58, w: .050, wave: .022, loose: .8 });
  M(2, { n: 64, len: .78, w: .058 }); M(0, { n: 60, len: .36, half: .024, at: (u, x, r) => { const s = side(x, r); return { d: [s * .85, .55, -.18 + J(r, .2)], l: mix(.72, 1, sm(0, .25, u)) * (.8 + .35 * r()) }; } }); M(4, { n: 40, len: .34, w: .044 }); M(4, { n: 13, len: .36, w: .072, flat: .9, sub: 1, half: .004 }); M(11, { n: 64, len: .46, curl: [.026, 11], w: .034, grav: 6, loose: .5 }); M(11, { n: 150, len: .20, half: .050, grav: .6, curl: [.019, 30] });
  M(12, { n: 46, len: .19, w: .034 }); M(3, { n: 9, len: .40, w: .046 }); M(3, { n: 26, len: .26, w: .024, half: .010, at: (u, x, r) => ({ d: [(x < 0 ? -1 : 1) * .85, .45, -.08], l: .92 + .12 * r() }) }); M(9, { n: 120, len: .040, w: .022, half: .020 }); M(1, { n: 48, len: .34, loose: .4, at: (u, x, r) => ({ d: [x * .3, .9, .5], l: .75 + .45 * r(), c: [x * .4 - .2, .35, .9], ck: 4 }) });
  M(8, { n: 84, len: .26, w: .044, half: .030, grav: 1, at: (u, x, r) => ({ d: [J(r, 2), .8, J(r, 2)], l: .5 + .7 * r(), c: [J(r, 2), J(r, 1), J(r, 2) - .3], ck: 4 }) }); M(10, { n: 44, len: .52, wave: .034, w: .064 }); M(4, { n: 34, len: .24, w: .056, sub: 1, at: (u, x, r) => ({ d: [0, 1, -.42], l: Math.floor(u * 34) % 2 ? 1 : .5 }) }); M(9, { n: 130, len: .13, w: .028, half: .020 }); M(10, { n: 56, len: .30, wave: .010, w: .046, grav: 6 }); }
/** kiểu cạo sạch: không có lọn nào */
export const bald = (top, style) => !(top ? TOP : MANE)[style];
/** Số đo để giao diện hiện bằng số thật: dài (cm), bề ngang lọn (mm), số lọn. null = cạo sạch. */
export const measure = (top, style) => { const d = (top ? TOP : MANE)[style]; return d ? { len: d.len * 100, w: d.w * 1000, n: d.n } : null; };

/** Bảng mặt cổ và đầu để tóc trượt lên thay vì đâm xuyên: bề ngang theo (y, z) và nóc theo (x, z). S = bề mặt không tai, không tóc gốc. */
export function skullTable(S) {
  const Y0 = 1.2, Z0 = .36, DY = .03, DZ = .035, NY = 34, NZ = 48, NX = 8, DX = .02, w = new Float32Array(NY * NZ), t = new Float32Array(NX * NZ);
  for (let k = 0; k < NZ; k++) { for (let j = 0; j < NY; j++) { const h = S.ray([1.2, Y0 + j * DY, Z0 + k * DZ], [-1, 0, 0]); w[k * NY + j] = h && h.p[0] > 0 ? h.p[0] : 0; } for (let i = 0; i < NX; i++) { const h = S.ray([i * DX + .001, 2.7, Z0 + k * DZ], [0, -1, 0]); t[k * NX + i] = h ? Math.max(h.p[1], i && t[k * NX] ? t[k * NX] - .5 * i * DX - 3 * (i * DX) ** 2 : 0) : 0; } }
  const bil = (A, n, a, b) => { if (a < 0 || b < 0 || a >= n - 1 || b >= NZ - 1) return 0; const i = a | 0, k = b | 0, f = a - i, g = b - k, q = (x, y) => A[y * n + x]; return mix(mix(q(i, k), q(i + 1, k), f), mix(q(i, k + 1), q(i + 1, k + 1), f), g); };
  /** đẩy điểm p ra khỏi da, cách da m */
  return (p, m) => { const s = p[0] < 0 ? -1 : 1, ax = Math.abs(p[0]), zz = (p[2] - Z0) / DZ, W = bil(w, NY, (p[1] - Y0) / DY, zz); if (W <= 0) return p; const T = bil(t, NX, Math.min(ax / DX, NX - 1.01), zz), px = W + m - ax, py = T ? T + m - p[1] : 9; if (px <= 0 || py <= 0) return p; return py < px ? [p[0], p[1] + py, p[2]] : [s * (W + m), p[1], p[2]]; };
}

/** Dựng lưới của một kiểu. o = {S, push, top, style, h, th, n, lod}: h/th/n là hệ số dài, dày, số lọn; lod 0 gần, 1 vừa, 2 xa. */
export function buildLocks({ S, push: push0, top, style, h = 1, th = 1, n = 1, lod = 0, fit = {} }) {
  // luật tránh đè nhau (decor.js hairFit): mặt phẳng sau mũ trùm, tường trước yên, trần dưới mũ, cổ áo và vòng cổ dày thêm
  const CA = Math.cos(-.395), SA = Math.sin(-.395), hy = fit.hat ? (S.ray([.001, 2.7, 1.240], [0, -1, 0])?.p[1] ?? 2.18) - .004 : 0, HN = [0, .62, .78];
  const push = (p, m) => { let k = m; if (!top && fit.col && p[1] < 1.95) { const d = -((p[1] - 1.50) * .50 + (p[2] - .80) * .86); if (Math.abs(d + .01) < .085) k += fit.col * sm(.085, .045, Math.abs(d + .01)); } if (!top && fit.hi) { const d = (p[1] - 1.735) * HN[1] + (p[2] - 1.035) * HN[2]; k += fit.hi * sm(.06, .03, Math.abs(d)); }
    let e = push0(p, k); if (fit.wall && !top && e[2] < fit.wall && e[1] > 1.25) e = [e[0], e[1], fit.wall]; if (fit.hood && !top) { const s = (e[2] - 1.30) * CA + (e[1] - 2.06) * SA; if (s > -.085) { const q = -.085 - s; e = [e[0], e[1] + q * SA, e[2] + q * CA]; } }
    if (fit.hat) { const d = Math.hypot(e[0], e[2] - 1.240), lim = hy - (d > .10 ? .020 : 0); if (d < fit.hat && e[1] > lim) { e = [e[0], lim, e[2]]; } } return e; };
  const D = (top ? TOP : MANE)[style], r = rng(41 + style * 7 + (top ? 100 : 0)), A = { p: [], o: [], d: [], s: [], h: [], u: [], n: [], j: [], w: [], i: [] };
  const z0 = !top && fit.wall ? Math.max(D.z[0], Math.min(.80, fit.wall + .03)) : D.z[0], z1 = !top && fit.hood ? Math.min(D.z[1], 1.13) : D.z[1], few = [1, .8, .5][lod], N = Math.max(3, Math.round(D.n * n * few)), W = D.w * th * [1, 1.15, 1.6][lod], K = D.curl ? [6, 4, 3][lod] : D.flat > .7 ? [9, 6, 4][lod] : [7, 5, 4][lod], Zf = 1.34, Zb = .60;
  const long = D.curl ? 3.2 : D.wave ? 1.7 : 1, SEG = Math.round((D.curl ? [44, 22, 7] : [10, 6, 4])[lod] * (D.wave ? 1.5 : 1));
  const zone = (z) => { const q = cl((Zf - z) / (Zf - Zb)); return top ? Math.min(q, .265) : Math.max(q, .275); };   // < .27 = tóc, còn lại = bờm (shader dựa vào đây để chọn màu)
  /** một ống theo tâm C (kể từ chân), bề ngang wd(t), hướng ra ngoài out(t) */
  const tube = (root, C, wd, out, { flat = D.flat, k = K, id = r(), loose = D.loose || 0, dark = 0 } = {}) => {
    const base = A.p.length / 3, m = C.length - 1; let len = 0; const L = C.map((p, i) => (len += i ? Math.hypot(...sub(p, C[i - 1])) : 0));
    for (let i = 0; i <= m; i++) { const t = i / m, T = nor(sub(C[Math.min(m, i + 1)], C[Math.max(0, i - 1)])), o0 = out(C[i], t, i), B = nor(cross(T, o0)), O = cross(B, T), w = wd(t) * .5;
      for (let a = 0; a <= k; a++) { const an = a / k * 6.283185, c = Math.cos(an), s = Math.sin(an), ro = add(B.map((v) => v * c * w), O, s * w * flat), nn = nor(add(B.map((v) => v * c * flat), O, s)), ao = cl((D.fin ? .72 + .28 * Math.abs(s) : .52 + .48 * s) * mix(.5, 1, sm(0, .3, t)) * (1 - dark), .1, .98);
        A.p.push(...root.p); A.o.push(...sub(C[i], root.p)); A.d.push(...T); A.s.push(...ro); A.n.push(...nn); A.h.push(t, zone(root.p[2]), id, 5 + ao * .95); A.u.push(a / k, L[i], loose); A.j.push(...root.j); A.w.push(...root.w); } }
    for (let i = 0; i < m; i++) for (let a = 0; a < k; a++) { const q = base + i * (k + 1) + a; A.i.push(q, q + k + 2, q + 1, q, q + k + 1, q + k + 2); } };
  const rootAt = (x, z) => { const q = S.ray([x, 2.7, z], [0, -1, 0]); if (!q || (!top && fit.wall && z < fit.wall + .02) || (!top && fit.hood && (z - 1.30) * CA + (q.p[1] - 2.06) * SA > -.10) || (top && fit.hat && z < 1.272) || (!top && fit.hat && z > 1.22 - fit.hat * .9) || (top && fit.gap && Math.hypot(x, z - fit.gz) < fit.gap) || (!top && fit.gap && z > fit.gz - fit.gap - .03)) return null; if (q.p[1] < (top ? 2.09 : 1.57 + .5 * (z - .56))) return Math.abs(x) > .012 ? rootAt(x * .6, z) : null; q.p = add(q.p, q.n, -.006); return q; };
  const gravity = [0, -1, 0], outOf = (p) => { const y = top ? 2.06 : 1.62 + .5 * (p[2] - .6) - .10; return nor([p[0], Math.max(0, p[1] - y) * .8 + .02, 0]); };
  const body = (t) => mix(.62, 1, sm(0, .22, t)) * Math.pow(Math.max(0, 1 - t), .62) + .0004 / W, blunt = (t, id) => (t > .92 ? Math.sqrt(Math.max(0, 1 - ((t - .92) / .08) ** 2)) : 1) * (1 + .10 * Math.sin(t * 47 + id * 40) + .07 * Math.sin(t * 83 + id * 90)) * mix(.85, 1, sm(0, .1, t)) + .001;

  if (D.bun) return bun();
  for (let i = 0; i < N; i++) {
    const u = (i + .15 + .7 * r()) / N, z = mix(z0, z1, u), x = N < 6 ? 0 : (((i * .618034) % 1) * 2 - 1) * .8 + J(r, .4), q = rootAt(x * D.half, z), v = D.at(u, x, r), id = r(), ph = r() * 6.283; if (!q) continue;
    // đi từng bước: hướng mọc -> chải -> rủ -> trượt trên da
    const len = D.len * h * (v.l || 1), ds = len / SEG, g = D.grav * (v.g ?? 1), mg = W * D.flat * .5 + .004; let d = nor(v.d), p = q.p; const C = [p];
    for (let k = 0; k < SEG; k++) { const t = k / SEG; d = add(d, gravity, g * ds * mix(.6, 1.4, t)); if (v.c) d = add(d, sub(v.c, d), Math.min(.9, v.ck * ds)); d = nor(d); let e = add(p, d, ds); const f = push(e, mg + (i % 3) * .004 * th); if (f !== e) { const m = nor(sub(f, p)); d = nor(add(d, m, 1.5)); e = push(add(p, m, ds), mg); } p = e; C.push(p); }
    const out = (c) => (D.fin ? [1, 0, .15] : outOf(c)), frame = (k) => { const T = nor(sub(C[Math.min(SEG, k + 1)], C[Math.max(0, k - 1)])), B = nor(cross(T, out(C[k]))); return [B, cross(B, T)]; };
    if (D.curl || D.wave) { const [cr, tn] = D.curl || [D.wave, 4.4], amp = D.curl ? cr * Math.sqrt(th) : cr; for (let k = 1; k <= SEG; k++) { const t = k / SEG, [B, O] = frame(k), a = len * t * tn / (D.curl ? .2 : .32) * (D.curl ? 1 : 1) + (D.curl ? ph : u * 9), e = amp * sm(0, .2, t) * (D.curl ? mix(1, .75, t) : 1); C[k] = add(add(C[k], B, Math.cos(a) * e), O, D.curl ? Math.sin(a) * e + e * .8 : 0); C[k].f = 1; } }
    const loose = v.stiff ? 0 : (D.loose || 0) * (!top && fit.wall ? mix(.25, 1, sm(fit.wall, fit.wall + .35, z)) : 1) * (fit.hat ? .5 : 1);
    if (D.braid) { const R = W * .42; for (let s = 0; s < 3; s++) { const P = [], M = lod ? SEG * 2 : SEG * 4; for (let k = 0; k <= M; k++) { const f = k / M * SEG, a = Math.min(SEG - 1, f | 0), c = add(C[a], sub(C[a + 1], C[a]), f - a), [B, O] = frame(a), t = k / M, w = t * len / (W * 2.6) * 6.283 + s * 2.0944, e = R * (t > .86 ? mix(1, .35, (t - .86) / .14) : 1); P.push(add(add(c, B, Math.sin(w) * e), O, Math.sin(w * 2) * e * .55 + R * .5)); } tube(q, P, (t) => W * .78 * (t > .84 ? mix(1, .55, (t - .84) / .06) * (t > .93 ? Math.max(.05, (1 - t) / .07) * 1.3 : 1) : 1), out, { id, loose, k: lod ? 4 : 7 }); } continue; }
    if (D.dread) { if (!lod) { const e = sub(C[SEG], C[SEG - 1]); C.splice(SEG, 1, add(C[SEG - 1], e, .45), add(C[SEG - 1], e, .75), add(C[SEG - 1], e, .92), add(C[SEG - 1], e, 1)); } tube(q, C, (t) => W * blunt(lod ? t : cl(t * (C.length - 1) / SEG < .9 ? t * (C.length - 1) / SEG : [.9, .945, .975, .992, 1][Math.max(0, Math.round(t * (C.length - 1)) - SEG + 1)]), id), out, { id, loose }); continue; }
    const S0 = lod ? 1 : D.sub; if (S0 === 1) { tube(q, C, (t) => W * body(t) * (lod && D.sub > 1 ? 1.2 : 1), out, { id, loose }); continue; }
    // một lọn lớn gồm vài chóp: chụm ở gốc, xoè ở ngọn, dài ngắn khác nhau
    for (let s = 0; s < S0; s++) { const e = (s / (S0 - 1) - .5) * 2, cut = s === (S0 >> 1) ? 1 : .80 + .16 * r(), M = Math.max(4, Math.round(SEG * cut)), P = []; for (let k = 0; k <= M; k++) { const f = k / M * SEG * cut, a = Math.min(SEG - 1, f | 0), c = add(C[a], sub(C[a + 1], C[a]), f - a), [B, O] = frame(a), t = k / M; P.push(add(add(c, B, e * W * mix(.24, .50, t * t)), O, (s % 2 ? .16 : -.05) * W * sm(0, .3, t))); } tube(q, P, (t) => W * .74 * body(t), out, { id: cl(id + e * .05), loose, dark: s % 2 ? 0 : .12 }); }
  }
  return geo();

  /** búi củ tỏi: tóc vuốt sát từ quanh đầu lên đỉnh rồi quấn thành búi */
  function bun() {
    const c = rootAt(0, 1.235), R = .050 * Math.sqrt(h), top0 = add(c.p, [0, .030 + R * .75, -.01]), q0 = c;
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 + J(r, .1), q = rootAt(Math.sin(a) * .046, 1.255 + Math.cos(a) * .088); if (!q) continue; const C = []; for (let k = 0; k <= SEG; k++) { const t = k / SEG; C.push(push(add(add(q.p, sub(add(top0, [0, -R * .7, 0]), q.p), t), [0, .010 * Math.sin(Math.PI * t), 0]), W * .15)); } tube({ ...q0, p: q.p }, C, () => W * 1.1, (p) => nor([p[0], .5, (p[2] - 1.235) * .8]), { loose: 0, flat: .35 }); }
    for (let s = 0; s < 6; s++) { const P = [], M = [30, 18, 10][lod], y = 1 - (s + .5) / 3, q = Math.sqrt(1 - y * y), g = s * 2.39996, ax = nor([q * Math.cos(g), y * .55, q * Math.sin(g)]), e1 = nor(cross(ax, [.2, 1, .1])), e2 = cross(ax, e1); for (let k = 0; k <= M; k++) { const a = k / M * 6.283 * 1.1 + s * 1.3; P.push(add(add(top0, e1, Math.cos(a) * R * .70), e2, Math.sin(a) * R * .70)); } tube(c, P, (t) => R * 1.12 * mix(.5, 1, sm(0, .10, t)) * mix(.4, 1, sm(1, .88, t)), (p) => nor(sub(p, top0)), { loose: 0, flat: .60, k: [10, 6, 4][lod] }); }
    const P = []; for (let k = 0; k <= 20; k++) { const a = k / 20 * 6.283; P.push(add(top0, [Math.cos(a) * R * .62, -R * .80, Math.sin(a) * R * .62])); } tube(c, P, () => .014, (p) => nor(sub(p, top0)), { loose: 0, flat: 1, dark: .8 }); return geo(); }
  function geo() {
    const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); f('position', A.p, 3); f('aO', A.o, 3); f('aD', A.d, 3); f('aS', A.s, 3); f('normal', A.n, 3); f('aH', A.h, 4); f('aU', A.u, 3); f('skinWeight', A.w, 4); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(A.j), 4));
    g.setIndex(new THREE.BufferAttribute(new (A.p.length / 3 > 65535 ? Uint32Array : Uint16Array)(A.i), 1)); return g; }
}
