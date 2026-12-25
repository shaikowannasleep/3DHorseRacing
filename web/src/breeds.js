// Giống dê: màu lông, hoa văn vẽ theo khối cơ thể (vằn, đốm, khoang, vện), kiểu bờm, lông cổ chân, sừng và cánh có sẵn. Dáng, sừng, tai, râu lấy theo số đo trong g.
import { STYLES, MANES } from './hair.js';

/** Kiểu hoa văn, khớp với BREED_MAIN bên dưới. haimàu: nửa trước màu a (ranh giới z, độ nghiêng). sọcmặt: hai sọc từ mắt xuống mõm, cẳng chân, bụng cùng màu a. */
const Z = { vằn: 1, beo: 2, khăn: 3, khoang: 4, vỡ: 5, vện: 6, dun: 7, tànnhang: 8, báo: 9, ngânhà: 10, nứt: 11, tấm: 12, gốm: 13, ngọc: 14, cầuvồng: 15, hươu: 16, lửa: 17, quagga: 18, vảy: 19, haimàu: 20, sọcmặt: 21 };
const WH = 0xd8d4cc, BK = 0x0b0a0a, k = (b, d, l, pt, pa, m, mt, mz, o = {}) => ({ b, d, l, pt, pa, m, mt, mz, dap: 0, socks: [0, 0, 0, 0], face: 0, ...o });
const white = (o) => k(0xd6d1c8, 0xbcb5aa, 0xe4e0d8, 0xc8c2b8, .2, 0xd4d0c8, 0xe6e3dd, 0xc89a90, o), black = (o) => k(0x0d0c0c, 0x050505, 0x181412, 0x050505, .9, 0x070707, 0x100e0f, 0x0a0909, o), brown = (b, d, l, o) => k(b, d, l, 0x120d0a, .8, d, b, 0x1c1410, o), solid = (b, d, l, o) => k(b, d, l, b, .1, d, l, 0x3a2a24, o);
const zeb = (o) => k(0xd8d2c4, 0xc8bfae, 0xe2ddd2, 0xd8d2c4, 0, 0x14100e, 0x1c1614, 0x120f0e, o);
/**
 * Giống dê có thật: tên và quốc gia theo danh sách giống dê của Wikipedia (List of goat breeds) và trang riêng từng giống.
 * n tên, q quốc gia, t bậc, c bảng lông, p [kiểu, tham số 1, tham số 2], a / e màu hoạ tiết và màu phụ, em phát sáng, sheen ánh lông, metal, rough, rim viền sáng, bare: không có sợi lông (đá, sứ, kim loại)
 * g dáng (goat/shape.js, goat/parts.js): h kiểu sừng (0 = không sừng), hs cỡ sừng, hc màu sừng, e kiểu tai, es cỡ tai, ec màu tai, bd dài râu, wa mấu cổ, fl lông dài (1 váy lông, 2 lọn xoăn), len dài lông, fc màu lông dài, ro gồ sống mũi, nl dài cổ, nt dày cổ, hl dài đầu, be bụng, w bề ngang
 * eye [màu, kiểu mắt], mane / hair kiểu mặc định, md [kiểu nhuộm, chân, ngọn, khối ba], horn / wing món gắn sẵn, feath màu lông cổ chân
 */
const DARKH = [0x3a342e, 0x1a1714], PALEH = [0xb9a684, 0x6a5a44];
const REAL = [
  // ---------- Việt Nam
  { n: 'Dê Cỏ', q: 'Việt Nam', t: 1, c: solid(0x8a5a32, 0x4c2e18, 0xb08254), p: [Z.dun, 1, .3], a: 0x1c120c, e: 0xb08254, g: { h: 'ngan', hs: 1.15, e: 'venh', es: .85, bd: .12, be: 1.15 } },
  { n: 'Dê Bách Thảo', q: 'Việt Nam', t: 2, c: black({ mz: 0x1a1412 }), p: [Z.sọcmặt, 1, 1], a: 0xd8d0c2, g: { h: 'ngan', hs: 1.1, e: 'cup', es: .95, ec: 0x0d0c0c, ei: 0xd0c0b0, bd: 0, ro: .55, be: 1.1 } },
  // ---------- Thuỵ Sĩ
  { n: 'Dê Saanen', q: 'Thuỵ Sĩ', t: 1, c: white(), g: { h: 0, e: 'venh', bd: .14, wa: 1, be: 1.25 } },
  { n: 'Dê Toggenburg', q: 'Thuỵ Sĩ', t: 1, c: solid(0x7c6248, 0x5c4632, 0x9c8266), p: [Z.sọcmặt, 1, 0], a: 0xd6cebf, g: { h: 0, e: 'venh', ec: 0xc8beac, bd: .15, wa: 1, fl: 1, len: .16 } },
  { n: 'Dê cổ đen Valais', q: 'Thuỵ Sĩ', t: 4, c: white({ mz: 0x0a0909 }), p: [Z.haimàu, .06, .05], a: 0x0b0a0a, g: { h: 'cong', hs: 1.15, e: 'venh', ec: 0x0c0b0b, bd: .22, bc: 0x0c0b0b, fl: 1, len: .40, fc: [0xcfc9be, 0xeeebe4], split: .06 } },
  { n: 'Dê Nera Verzasca', q: 'Thuỵ Sĩ', t: 2, c: black(), sheen: .8, g: { h: 'cong', hs: 1.1, hc: DARKH, e: 'venh', bd: .18 } },
  { n: 'Dê Công (Pfauenziege)', q: 'Thuỵ Sĩ', t: 3, c: black(), p: [Z.haimàu, -.10, .10], a: 0xd6d0c6, g: { h: 'cong', e: 'venh', ec: 0x141211, bd: .16, bc: 0xc8c2b8, cheek: 1 } },
  { n: 'Dê Appenzell', q: 'Thuỵ Sĩ', t: 1, c: white(), g: { h: 0, e: 'venh', bd: .16, fl: 1, len: .24 } },
  { n: 'Dê sọc Grisons', q: 'Thuỵ Sĩ', t: 2, c: solid(0x2e2c30, 0x18171a, 0x4a474c), p: [Z.sọcmặt, 1, 1], a: 0xccc6bc, g: { h: 'cong', e: 'venh', bd: .16 } },
  { n: 'Dê Oberhasli', q: 'Thuỵ Sĩ', t: 2, c: solid(0x7c3a18, 0x54240e, 0x9c5228), p: [Z.sọcmặt, 1, 1], a: 0x0e0b0a, g: { h: 0, e: 'venh', ec: 0x1a100c, bd: .13, wa: 1 } },
  // ---------- Pháp, Ý, Malta
  { n: 'Dê Alpine', q: 'Pháp', t: 1, c: solid(0x9a5a2c, 0x6c3a1a, 0xb87a48), p: [Z.sọcmặt, 1, 1], a: 0x120d0b, g: { h: 'cong', hs: .85, e: 'venh', bd: .15 } },
  { n: 'Dê Rove', q: 'Pháp', t: 4, c: solid(0x6a3018, 0x44200e, 0x8a4a2a), g: { h: 'lyre', e: 'ngang', bd: .16 } },
  { n: 'Dê Poitou', q: 'Pháp', t: 2, c: k(0x241a16, 0x140e0c, 0x3a2a22, 0xcfc6b8, .7, 0x1a1210, 0x3a2a22, 0xc8beb0), p: [Z.sọcmặt, 1, 1], a: 0xd2cabc, g: { h: 'ngan', hs: 1.3, e: 'venh', bd: .16, fl: 1, len: .22, fc: [0x140e0c, 0x46342a], nl: .88 } },
  { n: 'Dê Corse', q: 'Pháp', t: 2, c: solid(0x5a4a40, 0x2c2420, 0x8a786a), p: [Z.tànnhang, .05, .5], a: 0x1c1614, e: 0xb0a698, g: { h: 'cong', hs: 1.05, e: 'venh', bd: .18, fl: 1, len: .30 } },
  { n: 'Dê Girgentana', q: 'Ý', t: 4, c: white({ b: 0xddd4c4 }), p: [Z.tànnhang, .06, .4], a: 0x9a7450, e: 0xb89468, g: { h: 'xoan', hc: [0x8a7658, 0x3c3026], e: 'venh', bd: .22, fl: 1, len: .20 } },
  { n: 'Dê Orobica', q: 'Ý', t: 3, c: solid(0x8c8478, 0x4a443e, 0xb8b0a2), p: [Z.haimàu, -.25, .1], a: 0x2c2826, g: { h: 'ngang', hs: 1.1, e: 'venh', bd: .16, fl: 1, len: .34, fc: [0x3a3632, 0xb8b0a2] } },
  { n: 'Dê bạc Etna', q: 'Ý', t: 2, c: solid(0x9c9a98, 0x6c6a6a, 0xc4c2be, { roan: .6 }), g: { h: 'cong', e: 'venh', bd: .14, fl: 1, len: .22 } },
  { n: 'Dê Malta', q: 'Malta', t: 1, c: white(), p: [Z.haimàu, .98, 0], a: 0x181412, g: { h: 0, e: 'cup', ec: 0x181412, bd: 0, fl: 1, len: .20, fc: [0xc4bcb0, 0xe2ddd4] } },
  // ---------- Tây Ban Nha, Bồ Đào Nha
  { n: 'Dê Murciana', q: 'Tây Ban Nha', t: 1, c: black({ b: 0x160f0c }), sheen: 1.1, g: { h: 0, e: 'venh', bd: 0 } },
  { n: 'Dê Majorera', q: 'Tây Ban Nha (Canary)', t: 2, c: solid(0xa8683a, 0x6a3c1e, 0xd0a878), p: [Z.vỡ, .40, .50], a: 0xd8d0c2, g: { h: 'ngang', hs: .9, e: 'ngang', bd: .13 } },
  { n: 'Dê Azpi Gorri', q: 'Tây Ban Nha (Basque)', t: 2, c: black(), p: [Z.sọcmặt, 1, 1], a: 0x8a4218, sheen: .6, g: { h: 'cong', e: 'ngang', bd: .15 } },
  { n: 'Dê Charnequeira', q: 'Bồ Đào Nha', t: 2, c: solid(0x74381c, 0x4c2410, 0x94552e), g: { h: 'lyre', hs: .85, e: 'ngang', bd: .12 } },
  // ---------- Anh, Ireland, Guernsey
  { n: 'Dê Bagot', q: 'Anh', t: 3, c: white({ mz: 0x0c0a0a }), p: [Z.haimàu, .42, .20], a: 0x100e0d, g: { h: 'cong', hs: 1.2, e: 'venh', ec: 0x100e0d, bd: .20, bc: 0x100e0d, fl: 1, len: .30, fc: [0xc8c2b6, 0xe8e4dc], split: .42 } },
  { n: 'Dê British Alpine', q: 'Anh', t: 2, c: black(), p: [Z.sọcmặt, 1, 0], a: 0xdad4ca, sheen: .8, g: { h: 0, e: 'venh', ec: 0xc8c0b4, bd: .12, nl: .88 } },
  { n: 'Dê Anglo-Nubian', q: 'Anh', t: 3, c: solid(0x7c3818, 0x4c200c, 0xa45c34), p: [Z.khoang, .55, .52], a: 0xd8cebc, sheen: .8, g: { h: 0, e: 'dai', es: .82, ec: 0xc8bca8, bd: 0, ro: 1.15, nl: .90 } },
  { n: 'Dê vàng Guernsey', q: 'Guernsey', t: 3, c: solid(0xc88a42, 0xa06a2c, 0xe2b474, { mz: 0xc08a78 }), sheen: .7, g: { h: 0, e: 'venh', bd: .15, fl: 1, len: .22 } },
  { n: 'Dê Bilberry', q: 'Ireland', t: 3, c: solid(0x4c443e, 0x2a2522, 0xb8b0a4), p: [Z.khoang, .30, .50], a: 0xcac4b8, g: { h: 'ibex', hs: .85, e: 'venh', es: .85, bd: .26, fl: 1, len: .46 } },
  // ---------- Bắc Âu, Hà Lan, Đức, Áo, Romania
  { n: 'Dê Landrace Hà Lan', q: 'Hà Lan', t: 2, c: solid(0x9a948c, 0x6a645e, 0xd2ccc2), p: [Z.khoang, .33, .47], a: 0xdcd8d0, g: { h: 'ngang', hs: 1.25, e: 'venh', bd: .24, fl: 1, len: .44 } },
  { n: 'Dê Landrace Đan Mạch', q: 'Đan Mạch', t: 1, c: solid(0x4a4a50, 0x2a2a2e, 0x7a7a80), g: { h: 'cong', e: 'venh', bd: .18, fl: 1, len: .30 } },
  { n: 'Dê Göinge', q: 'Thuỵ Điển', t: 1, c: solid(0x8a8278, 0x5c564e, 0xb8b0a4), p: [Z.dun, 1, .5], a: 0x2a2420, e: 0xc8c0b4, g: { h: 'cong', e: 'venh', bd: .17, fl: 1, len: .22 } },
  { n: 'Dê Na Uy', q: 'Na Uy', t: 1, c: solid(0x6c7078, 0x44484e, 0x9ca0a6), p: [Z.vỡ, .40, .54], a: 0xd6d4ce, g: { h: 'cong', hs: .95, e: 'venh', bd: .16, fl: 1, len: .24 } },
  { n: 'Dê Iceland', q: 'Iceland', t: 2, c: white(), p: [Z.haimàu, .30, .15], a: 0x4a3424, g: { h: 'cong', e: 'venh', es: .85, bd: .16, fl: 1, len: .30, fc: [0xc8c0b2, 0xe8e2d6], split: .3, be: 1.2 } },
  { n: 'Dê Landrace Phần Lan', q: 'Phần Lan', t: 1, c: solid(0xb0aca4, 0x84807a, 0xd6d2ca), p: [Z.khoang, .30, .52], a: 0x2a2624, g: { h: 'cong', hs: .8, e: 'venh', bd: .14 } },
  { n: 'Dê rừng Thuringia', q: 'Đức', t: 2, c: solid(0x5c3a24, 0x3a2214, 0x7c563a), p: [Z.sọcmặt, 1, 0], a: 0xd8d2c6, g: { h: 'cong', hs: .9, e: 'venh', ec: 0xc8c0b2, bd: .15 } },
  { n: 'Dê đốm Tauern', q: 'Áo', t: 3, c: black(), p: [Z.vỡ, .34, .44], a: 0xdad5cb, g: { h: 'cong', hs: 1.1, e: 'venh', bd: .14 } },
  { n: 'Dê Carpathian', q: 'Romania', t: 1, c: solid(0x5a5048, 0x342e28, 0x80746a), p: [Z.tànnhang, .05, .5], a: 0x1c1816, e: 0xa89c8e, g: { h: 'ngang', hs: .9, e: 'ngang', bd: .18, fl: 1, len: .32 } },
  // ---------- Thổ Nhĩ Kỳ, Trung Đông, Nga
  { n: 'Dê Angora', q: 'Thổ Nhĩ Kỳ', t: 4, c: white({ b: 0xe0dace, l: 0xeeeae0 }), g: { h: 'ngang', hs: .85, hc: PALEH, e: 'cup', es: .72, bd: .14, fl: 2, len: .36, fc: [0xcfc6b4, 0xf4f0e6], be: 1.2 } },
  { n: 'Dê Damascus', q: 'Syria', t: 4, c: solid(0x5e2c18, 0x3c1a0c, 0x7e4428), g: { h: 0, e: 'dai', es: 1.05, bd: 0, ro: 1.7, nl: .98, hl: .74, fl: 1, len: .18 } },
  { n: 'Dê Markhoz', q: 'Iran', t: 3, c: solid(0x7a4a2a, 0x54301a, 0x9c6c48), g: { h: 'ngang', hs: .75, e: 'cup', es: .75, bd: .15, fl: 2, len: .32, fc: [0x5c3820, 0xa87850] } },
  { n: 'Dê Don', q: 'Nga', t: 2, c: black(), g: { h: 'cong', hs: 1.1, hc: DARKH, e: 'cup', es: .65, bd: .20, fl: 1, len: .30, fc: [0x080707, 0x4a4644] } },
  { n: 'Dê núi Altai', q: 'Nga', t: 2, c: solid(0x28242a, 0x161418, 0x4c464c), g: { h: 'cong', hs: 1.05, hc: DARKH, e: 'ngang', bd: .18, fl: 1, len: .36, fc: [0x1a171c, 0x6a6268] } },
  // ---------- Nam Á
  { n: 'Dê Changthangi (Pashmina)', q: 'Ấn Độ', t: 4, c: white({ b: 0xd8cebc, l: 0xece4d4 }), sheen: .6, g: { h: 'markhor', hs: .72, hc: PALEH, e: 'ngang', es: .75, bd: .18, fl: 1, len: .42, fc: [0xc4b69c, 0xf0eadc], nl: .74 } },
  { n: 'Dê Jamnapari', q: 'Ấn Độ', t: 4, c: white(), p: [Z.khoang, .40, .60], a: 0x8a5028, g: { h: 'ngan', hs: 1.2, e: 'dai', es: 1.12, ec: 0xc09a70, bd: 0, ro: 1.6, nl: 1.0, hl: .78, fl: 1, len: .14 } },
  { n: 'Dê Sirohi', q: 'Ấn Độ', t: 2, c: solid(0x9a5e30, 0x6e3e1c, 0xc08a58), p: [Z.beo, .13, .34], a: 0x4a240e, e: 0xe0d0b4, g: { h: 'ngan', e: 'cup', bd: .08, ro: .4, nl: .92 } },
  { n: 'Dê Barbari', q: 'Ấn Độ', t: 2, c: white(), p: [Z.báo, 1.1, 0], a: 0x8a4a20, g: { h: 'xoan', hs: .45, e: 'venh', es: .72, bd: .08, nl: .78 } },
  { n: 'Dê đen Bengal', q: 'Bangladesh', t: 1, c: black(), sheen: .9, g: { h: 'ngan', hs: .9, hc: DARKH, e: 'venh', es: .8, bd: .12, nl: .74, be: 1.35, w: .06 } },
  { n: 'Dê Beetal', q: 'Pakistan', t: 3, c: solid(0x541e0c, 0x341006, 0x743418), p: [Z.khoang, .75, .64], a: 0xd8d0c2, sheen: .9, g: { h: 'ngan', hs: 1.2, e: 'dai', es: .95, bd: 0, ro: 1.3, nl: .96 } },
  { n: 'Dê Kamori', q: 'Pakistan', t: 4, c: solid(0x5c2810, 0x3a1608, 0x82441f), p: [Z.tànnhang, .09, .3], a: 0xc89a68, e: 0xe0c49a, sheen: .9, g: { h: 'ngan', hs: 1.1, e: 'dai', es: 1.18, bd: 0, ro: 1.2, nl: 1.05 } },
  { n: 'Dê Chyangra', q: 'Nepal', t: 3, c: solid(0x8a8684, 0x54504e, 0xc0bab4), g: { h: 'cong', hs: 1.25, e: 'ngang', es: .7, bd: .20, fl: 1, len: .46, nl: .74 } },
  // ---------- Đông Á, Đông Nam Á
  { n: 'Dê xám Tế Ninh', q: 'Trung Quốc', t: 2, c: solid(0x7c7e84, 0x54565c, 0xa8aab0, { roan: 1 }), g: { h: 'cong', hs: .7, e: 'venh', es: .8, bd: .14, nl: .74 } },
  { n: 'Dê Trung Vệ', q: 'Trung Quốc', t: 3, c: white(), g: { h: 'xoan', hs: .9, hc: PALEH, e: 'cup', es: .7, bd: .20, fl: 2, len: .30 } },
  { n: 'Dê đen Hàn Quốc', q: 'Hàn Quốc', t: 1, c: black(), g: { h: 'cong', hs: .85, hc: DARKH, e: 'venh', es: .8, bd: .20, nl: .74 } },
  { n: 'Dê Philippines', q: 'Philippines', t: 0, c: solid(0x8c5a34, 0x5e381c, 0xb48256), p: [Z.vỡ, .44, .50], a: 0x1c1410, g: { h: 'ngan', e: 'venh', es: .8, bd: .10, nl: .74, be: 1.25 } },
  // ---------- châu Phi
  { n: 'Dê Boer', q: 'Nam Phi', t: 3, c: white({ mz: 0xc08a78 }), p: [Z.haimàu, .74, .12], a: 0x6a3016, g: { h: 'boer', e: 'cup', es: 1.05, ec: 0x6a3016, bd: .08, bc: 0x6a3016, ro: .9, be: 1.35, w: .12, nt: .84 } },
  { n: 'Dê đỏ Kalahari', q: 'Nam Phi', t: 2, c: solid(0x743618, 0x4c200c, 0x945028), g: { h: 'boer', e: 'cup', es: 1.05, bd: .08, ro: .8, be: 1.25, w: .10, nt: .80 } },
  { n: 'Dê lùn Nigeria', q: 'Nigeria', t: 2, c: solid(0xb08050, 0x7c5430, 0xd8b488), p: [Z.khoang, .38, .50], a: 0xdcd4c6, eye: [0x5ab0e8, 0], g: { h: 'cong', hs: .7, e: 'venh', es: .85, bd: .13, nl: .72, be: 1.35, w: .05 } },
  { n: 'Dê lùn Cameroon', q: 'Cameroon', t: 2, c: solid(0x5e5e64, 0x34343a, 0x8c8c92, { roan: .9, pt: 0x0c0b0c, pa: 1 }), g: { h: 'cong', hs: .75, hc: DARKH, e: 'venh', es: .85, bd: .18, nl: .70, be: 1.55, w: .14, hl: .76 } },
  { n: 'Dê đỏ Sokoto', q: 'Nigeria', t: 1, c: solid(0x743418, 0x4c200c, 0x96502c), sheen: 1, g: { h: 'ngan', hs: 1.1, hc: DARKH, e: 'ngang', bd: .10 } },
  { n: 'Dê Sahel', q: 'Mali', t: 1, c: solid(0xc09a6c, 0x906c44, 0xe0c8a0), p: [Z.khoang, .30, .52], a: 0x3a2014, g: { h: 'ngang', hs: .8, e: 'cup', bd: .12, nl: .98, be: .7 } },
  { n: 'Dê Somali', q: 'Somalia', t: 1, c: white(), sheen: .5, g: { h: 'ngan', hs: 1.2, e: 'ngang', es: .8, bd: .10, nl: .90, be: .8 } },
  // ---------- châu Mỹ, châu Đại Dương
  { n: 'Dê LaMancha', q: 'Mỹ', t: 3, c: solid(0x9c6a3c, 0x6c4422, 0xc49868), g: { h: 0, e: 'cut', bd: .12, wa: 1 } },
  { n: 'Dê ngất xỉu (Myotonic)', q: 'Mỹ', t: 3, c: black(), p: [Z.khoang, .34, .49], a: 0xdedad2, eye: [0x6ab4e4, 0], g: { h: 'cong', e: 'ngang', bd: .14, be: 1.25, w: .12, nt: .82 } },
  { n: 'Dê đảo San Clemente', q: 'Mỹ', t: 3, c: solid(0xa8602c, 0x743c18, 0xc88850), p: [Z.haimàu, .30, .18], a: 0x120e0c, g: { h: 'ngang', hs: 1.05, e: 'ngang', bd: .14 } },
  { n: 'Dê Moxotó', q: 'Brazil', t: 2, c: solid(0xd0bc98, 0xa89270, 0xe6d8bc), p: [Z.sọcmặt, 1, 1], a: 0x14100e, g: { h: 'cong', hs: .8, e: 'venh', bd: .10 } },
  { n: 'Dê Canindé', q: 'Brazil', t: 2, c: black(), p: [Z.sọcmặt, 1, 1], a: 0xc89860, sheen: .7, g: { h: 'cong', hs: .75, hc: DARKH, e: 'venh', bd: .10 } },
  { n: 'Dê Kiko', q: 'New Zealand', t: 2, c: white({ b: 0xdcd4c4 }), g: { h: 'ngang', hs: 1.25, e: 'ngang', bd: .16, be: 1.2, w: .08 } },
  { n: 'Dê Arapawa', q: 'New Zealand', t: 3, c: solid(0x9a7450, 0x3c2a1c, 0xc8a47c), p: [Z.vỡ, .38, .50], a: 0x16110e, g: { h: 'ngang', hs: 1.35, e: 'venh', bd: .18, fl: 1, len: .20 } },
  { n: 'Dê Cashmere Úc', q: 'Úc', t: 2, c: white(), sheen: .5, g: { h: 'ngang', hs: 1.05, hc: PALEH, e: 'ngang', bd: .18, fl: 1, len: .30 } },
  // ---------- dê hoang
  { n: 'Dê Kri-kri', q: 'Hy Lạp', t: 4, c: solid(0x8c6440, 0x5a3c24, 0xb89468), p: [Z.dun, 1, .7], a: 0x18100c, e: 0xd0bc98, g: { h: 'ibex', hs: .92, e: 'venh', es: .8, bd: .22, bc: 0x18100c, be: .8 } },
  { n: 'Dê hoang Bezoar', q: 'Iran', t: 4, c: solid(0xa88c68, 0x6c563c, 0xd0bc9c), p: [Z.dun, 1, .7], a: 0x120d0a, e: 0xdccdb0, g: { h: 'ibex', hs: 1.12, e: 'venh', es: .8, bd: .26, bc: 0x120d0a, be: .85 } },
  { n: 'Dê núi Alps (Ibex)', q: 'Ý', t: 5, c: solid(0x7c6852, 0x4c3e30, 0x9c8a74, { pt: 0x241a14, pa: .8 }), g: { h: 'ibex', hs: 1.05, hc: [0x6a5a48, 0x2c241e], e: 'venh', es: .7, bd: .10, nl: .70, nt: .84, be: .95, w: .08 } },
  { n: 'Dê sừng xoắn Markhor', q: 'Pakistan', t: 5, c: solid(0xa89274, 0x7a664c, 0xc8b698), g: { h: 'markhor', hs: 1.12, hc: [0x8a7454, 0x42362a], e: 'venh', es: .8, bd: .34, bc: 0x2a221c, fl: 1, len: .20, fc: [0x8a765a, 0xd8cab0], chest: 1, nt: .80 } },
].map((b) => ({ mane: 'Cạo sạch', hair: 'Cạo sạch', ...b, n: `${b.n} · ${b.q}` }));
// ---------- dê thần thoại và dê làm từ vật liệu lạ của riêng game
const MYTH = [
  { n: 'Dê vằn', t: 3, c: zeb(), p: [Z.vằn, .112, .02], a: 0x0e0b0a, e: 0x9a7450, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.012, .010, .009], [.78, .75, .68]], g: { h: 'cong', hc: DARKH, bd: .16, bc: 0x14100e } },
  { n: 'Dê vằn vàng kim', t: 4, c: zeb({ b: 0xf2e6cc, d: 0xe6d4ae, l: 0xfaf4e6 }), p: [Z.vằn, .104, .06], a: 0xb8812e, e: 0xe8cc94, sheen: 1, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.48, .25, .05], [.90, .82, .62]], eye: [0x4a8ad0, 0], g: { h: 'markhor', hs: .9, hc: [0xd8a030, 0x8a5a10], bd: .16 } },
  { n: 'Dê vằn hồng', t: 3, c: zeb({ b: 0xf6d8e2, d: 0xf0c4d4, l: 0xfcecf2, mz: 0x8a3458 }), p: [Z.vằn, .112, .04], a: 0xc82a72, e: 0xf6a8c4, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.58, .024, .17], [.92, .62, .74]], g: { h: 'cuon', hc: [0xf0a0c0, 0xb03068] } },
  { n: 'Dê bò sữa', t: 2, c: white({ mz: 0xd89a94 }), p: [Z.khoang, .42, .53], a: 0x0c0b0b, mane: 'Cắt ngắn', md: [1, [.012, .011, .011], [.05, .05, .05]], hair: 'Cạo sạch', g: { h: 'ngan', e: 'ngang', bd: .10, be: 1.4 } },
  { n: 'Dê da hổ', t: 3, c: k(0xd4761c, 0xb4560e, 0xf2c484, 0xd4761c, 0, 0x1c0e08, 0xe0862a, 0x5a2a18, { dap: 0 }), p: [Z.vện, .120, .55], a: 0x140a06, eye: [0xe8b020, 1], mane: 'Cạo sạch', hair: 'Cạo sạch', g: { h: 'cong', hc: DARKH, bd: .18 } },
  { n: 'Dê da báo', t: 3, c: k(0xcc9648, 0xa8722c, 0xf0d8a8, 0xcc9648, 0, 0x5a3818, 0xcc9648, 0x2c1a10, { dap: 0 }), p: [Z.báo, .82, 0], a: 0x1c100a, eye: [0xa8c040, 1], mane: 'Cạo sạch', hair: 'Cạo sạch', g: { h: 'lyre', bd: .15 } },
  { n: 'Dê hươu cao cổ', t: 3, c: k(0xecd6a8, 0xdcc08a, 0xf6e8c8, 0xecd6a8, 0, 0x5a3014, 0x8a5226, 0x5a4038, { dap: 0 }), p: [Z.hươu, .165, .16], a: 0x8a4a1c, e: 0x6a3410, mane: 'Cắt ngắn', hair: 'Húi cua', g: { h: 'ngan', nl: 1.25, bd: .08 } },
  { n: 'Dê một sừng trắng', t: 5, c: white({ mz: 0xe8b4c0 }), sheen: 1, rim: .25, a: 0xcfe0ff, eye: [0x58a8f0, 0], mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [2, [.86, .62, .92], [.60, .78, 1.0], [.95, .86, .96]], horn: 'Sừng kỳ lân', feath: 0xf4f0f4, g: { bd: .18 } },
  { n: 'Dê một sừng đen', t: 5, c: black(), sheen: 1.4, rim: .5, a: 0x7a3cff, eye: [0xa050ff, 2], mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [1, [.012, .006, .03], [.30, .08, .72]], horn: 'Sừng kỳ lân', hc: [0x2a2434, 0xa050ff, 0x9a5cff], feath: 0x181420, g: { bd: .18 } },
  { n: 'Dê một sừng cầu vồng', t: 5, c: white({ mz: 0xf0b8cc }), p: [Z.cầuvồng, .55, 0], a: 0xffffff, em: .05, sheen: .8, eye: [0xff60b0, 5], mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [3, [1, 0, 0], [0, 0, 1]], horn: 'Sừng kỳ lân', hc: [0xffe27a, 0xff7ac0, 0xffffff], g: { bd: .18 } },
  { n: 'Dê thiên thần', t: 5, c: white(), sheen: .8, mane: 'Cạo sạch', hair: 'Cạo sạch', wing: 'Cánh thiên thần', eye: [0x5a9ce0, 0], g: { h: 'cuon', hs: 1.3, fl: 1, len: .34, hc: [0xe8d8b0, 0xb89a60], bd: .22 } },
  { n: 'Dê thiên thần một sừng', t: 5, c: white({ b: 0xf2e8d6, d: 0xdccba8, l: 0xfcf6ea, mz: 0xd8a890 }), sheen: 1.6, rim: .3, a: 0xffe2a0, mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [1, [.72, .44, .10], [.98, .86, .56]], horn: 'Sừng kỳ lân', hc: [0xffe7a8, 0xd8a62a, 0xffffff], wing: 'Cánh thiên thần', eye: [0xe8b040, 2], g: { bd: .18 } },
  { n: 'Dê cánh quỷ', t: 5, c: black(), p: [Z.nứt, .70, .3], a: 0xff2a10, e: 0x0a0808, em: .55, mane: 'Đinh lớn', md: [1, [.03, .003, .003], [.75, .02, .01]], wing: 'Cánh quỷ', eye: [0xff2010, 2], hair: 'Cạo sạch', g: { h: 'ngang', hs: 1.3, hc: DARKH, bd: .26 } },
  { n: 'Dê sắt Thánh Gióng', t: 5, c: k(0x8c9098, 0x5c6068, 0xaeb4bc, 0x3a3e46, .3, 0x2a1408, 0xff7a1c, 0x2a2c32, { dap: 0 }), p: [Z.tấm, .27, .175], a: 0xff5a10, em: 1.1, metal: 1, rough: .38, bare: 1, mane: 'Bờm bay', md: [1, [.85, .10, .01], [1, .55, .06]], eye: [0xff7a18, 2], hair: 'Cạo sạch', g: { h: 'ibex', hc: [0x8c9098, 0x3a3e46], bd: 0, ec: 0x6c7078 } },
  { n: 'Dê chín hồng mao', t: 5, c: k(0xeee4d4, 0xdcc8ac, 0xfaf4ea, 0xc8321c, .9, 0xb01810, 0xff6a28, 0xa83020, { dap: 0, face: 0 }), rim: .25, a: 0xff8040, sheen: 1, mane: 'Sư tử', hair: 'Xù bông', feath: 0xc01c10, eye: [0xe04018, 0], g: { h: 'lyre', hc: [0xc03018, 0x601008], bd: .3, fl: 1, len: .3, fc: [0xb01810, 0xff6a28] } },
  { n: 'Dê rồng', t: 5, c: k(0x1c6a58, 0x0e3c34, 0xd8c890, 0xb8862a, .5, 0xc0281a, 0xf0a030, 0xb8862a, { dap: 0 }), p: [Z.vảy, 1.25, 0], a: 0x1a7462, e: 0xe0b04a, sheen: .8, rough: .34, mane: 'Bờm bay', hair: 'Vuốt bồng', md: [1, [.50, .03, .02], [.95, .45, .06]], horn: 'Sừng rồng', eye: [0xffb020, 1], feath: 0xd89a30, g: { bd: .3, bc: 0xc0281a } },
  { n: 'Dê lửa địa ngục', t: 5, c: black({ mz: 0x1c0a06 }), p: [Z.lửa, .9, 0], a: 0xff5a10, e: 0xffc040, em: 1.5, mane: 'Bờm bay', hair: 'Vuốt bồng', md: [1, [1.0, .12, .01], [1.0, .62, .08]], eye: [0xff5a10, 2], g: { h: 'ngang', hs: 1.35, hc: [0x1a0c08, 0xc03808], bd: .24, bc: 0xe04808 } },
  { n: 'Dê nham thạch', t: 4, c: k(0x1c1614, 0x0e0a0a, 0x2c2220, 0x0e0a0a, .6, 0x1a0a06, 0xe8480c, 0x120c0a, { dap: 0 }), p: [Z.nứt, .50, 0], a: 0xff4a08, e: 0x161110, em: 1.5, rough: .8, bare: 1, eye: [0xffa020, 2], mane: 'Cạo sạch', hair: 'Cạo sạch', g: { h: 'boer', hs: 1.2, hc: [0x1c1614, 0xc03c08], bd: 0 } },
  { n: 'Dê băng', t: 4, c: k(0xa8d8f0, 0x6cb0dc, 0xe4f6ff, 0x7cc4ec, .4, 0xc8ecff, 0xffffff, 0x5a9ccc, { dap: 0 }), p: [Z.nứt, 1.1, 1], a: 0xf4fcff, e: 0x9ad4f0, em: .06, rough: .10, rim: .55, bare: 1, mane: 'Đinh lớn', eye: [0x40e0ff, 2], hair: 'Cạo sạch', g: { h: 'markhor', hc: [0xc8ecff, 0x7cc4ec], bd: .2, bc: 0xe8f8ff } },
  { n: 'Dê ngân hà', t: 5, c: k(0x140c38, 0x0a0620, 0x2c1a5c, 0x0a0620, .4, 0x1a0c48, 0x7a4cff, 0x0c0824, { dap: 0 }), p: [Z.ngânhà, 1, 0], a: 0x120a35, e: 0x8fd0ff, em: .42, rim: .5, mane: 'Sóng lớn', md: [2, [.03, .02, .20], [.40, .06, .75], [.12, .55, 1.0]], eye: [0x80d0ff, 7], hair: 'Cạo sạch', g: { h: 'ibex', hc: [0x3a2080, 0x8fd0ff], bd: .2, bc: 0x7a4cff } },
  { n: 'Dê ma', t: 4, c: k(0x2c4048, 0x18262c, 0x56747c, 0x18262c, .3, 0x9ce8e0, 0xe0fffa, 0x24363c, { dap: 0 }), a: 0x70ffe0, rim: 1.5, em: 0, mane: 'Thác đổ', eye: [0x90fff0, 2], hair: 'Cạo sạch', g: { h: 'xoan', hc: [0x9ce8e0, 0x2c4048], bd: .22, fl: 1, len: .4, fc: [0x2c4048, 0x9ce8e0] } },
  { n: 'Dê vàng ròng', t: 5, c: k(0xe8a828, 0xc07c14, 0xffd468, 0xc07c14, .3, 0xe8b440, 0xffe08c, 0xc88a20, { dap: 0 }), metal: 1, rough: .22, bare: 1, eye: [0xd01838, 2], mane: 'Cạo sạch', hair: 'Cạo sạch', g: { h: 'markhor', hc: [0xe8a828, 0xa06408], bd: .16 } },
  { n: 'Dê ngọc bích', t: 4, c: k(0x3c9c70, 0x1c6848, 0x90d8b0, 0x2c8058, .3, 0x5cb890, 0xc0f0d8, 0x2c8058, { dap: 0 }), p: [Z.ngọc, .9, 0], a: 0x2a8a5c, e: 0xb8ecd0, em: .05, rough: .12, bare: 1, eye: [0xffd040, 2], mane: 'Cạo sạch', hair: 'Cạo sạch', g: { h: 'cuon', hc: [0x5cb890, 0x1c6848], bd: 0 } },
  { n: 'Dê gốm Bát Tràng', t: 4, c: k(0xf0efe8, 0xe4e4de, 0xf8f8f4, 0xf0efe8, 0, 0x1c3c8c, 0x4a72c4, 0x24489c, { dap: 0 }), p: [Z.gốm, .62, 0], a: 0x1c3f96, e: 0xf0efe8, rough: .07, bare: 1, eye: [0x1c3f96, 0], mane: 'Cạo sạch', hair: 'Cạo sạch', g: { h: 'cong', hc: [0xf0efe8, 0x1c3f96], bd: 0 } },
];
const B = [...REAL, ...MYTH];
/** Số giống có thật, đứng đầu danh sách. */
export const REAL_COUNT = REAL.length;
const id = (L, n) => { const i = L.indexOf(n); if (n && i < 0) console.warn('thiếu kiểu', n); return Math.max(0, i); };
/** Danh sách giống, thứ tự là số lưu trong bộ đồ (1 trở đi; 0 = giống gốc của con ngựa). Chỉ thêm vào cuối để đồ đã lưu không lệch. */
export const BREEDS = B.map((b) => ({ ...b, mane: b.mane ? id(MANES, b.mane) : -1, hair: b.hair ? id(STYLES, b.hair) : -1 }));
export const breedOf = (w) => BREEDS[(w?.breed || 0) - 1] || null;
/** Khi đổi giống: kèm kiểu tóc và bờm hợp giống, bỏ thuốc nhuộm và màu da đang che. */
export const breedLook = (i) => { const b = BREEDS[i - 1]; return { breed: i, dye: 0, mdye: 0, skin: 0, ...(b && b.mane >= 0 ? { mane: b.mane } : {}), ...(b && b.hair >= 0 ? { hair: b.hair } : {}) }; };

// ---------- GLSL
export const BREED_F = `
 uniform vec4 uBr, uBrA, uBrB, uBrM; float gMet = 0., gBare = 0., brH = 0.; // uBr: kiểu, tham số 1, tham số 2, hạt giống. A: màu hoạ tiết, phát sáng. B: màu phụ, ánh lông. M: kim loại, nhám, viền sáng, trơn
 // pha của vằn, nối liền từ mông (toả quanh hông), sườn (dọc), vai (toả từ u vai) tới cổ (vuông góc trục cổ)
 float barPhase( vec2 q, float la ) { if ( q.x < -.30 ) { vec2 v = vec2( -.30 - q.x, q.y - .92 ); return v.y > 0. ? -atan( v.x, v.y ) * .50 / la : -( .7854 + ( .92 - q.y ) * 1.25 ) / la; }
  if ( q.x < .40 ) return ( q.x + .30 ) / la; vec2 v = q - vec2( .40, 1.98 ); float a = atan( v.x, max( -v.y, 1e-3 ) ); if ( v.y > 0. ) a = 1.5; return ( .70 + ( a < .75 ? a * .56 : .42 + dot( v, vec2( .7317, .6816 ) ) * 1.1 ) ) / la; }
 /** thân: vằn đen = 1. thr: ngưỡng, dương thì vằn mảnh */
 float bars( vec3 p, vec3 h, vec3 rn, float hd, float ear, float la, float thr, float wob, out float s ) { vec2 q = p.zy; float px = length( fwidth( p ) ), e = clamp( px * 4.4 / la, .05, .9 ); s = sin( 6.28318 * barPhase( q, la ) + wob );
  float m = smoothstep( -e, e, s - thr );
  if ( q.x > .28 && q.y < 1.16 ) { float r = sin( 6.28318 * q.y / ( la * .62 + .012 ) + wob * .6 ), k = smoothstep( .98, 1.12, q.y + ( q.x - .5 ) * .25 ); m = mix( smoothstep( -e, e, r - thr + .05 ), m, k ); }
  if ( hd > .01 ) { float fr = smoothstep( .50, .78, rn.y * .923 + rn.z * .385 ), le = min( la, .11 ), a = sin( 6.28318 * h.x / ( .012 + le * .115 ) - 1.2 ), b = sin( 6.28318 * ( h.y * .92 - h.z * mix( -.35, .80, smoothstep( .05, .40, h.y ) ) ) / ( .016 + le * .34 ) + wob * .8 ), f = smoothstep( -e, e, mix( b, a, fr ) - thr ); m = mix( m, f, hd ); }
  if ( ear > .5 ) m = smoothstep( -.2, .2, sin( q.y * 95. + 1.5 ) ); return m; }
 vec2 hide( vec3 p ) { float back = 1. - smoothstep( .45, .62, p.z ), an = atan( abs( p.x ), p.y - 1.36 ); return vec2( p.z + ( .28 - min( abs( p.x ), .28 ) ) * ( smoothstep( .15, .50, p.z ) - smoothstep( -.55, -.80, p.z ) ), p.y > 1.36 ? mix( p.y + ( .30 - min( abs( p.x ), .30 ) ) * .5, 1.36 + ( 1.5708 - an ) * .275, back ) : p.y ); }`;
/** Chạy sau khi có màu nền, chấm đen và mõm; trước vết trắng ở mặt. */
export const BREED_MAIN = `
 float brWh = 0.;
 if ( uBr.x > .5 ) { float K = uBr.x, sd = uBr.w * 1.7; vec3 A = uBrA.rgb, E = uBrB.rgb; vec2 bq = hide( p ) + sd; vec4 lo = tri( p * .8 + sd, .42 ); float wob = ( lo.r - .5 ) * 4.2 + ( n1.r - .5 ) * 1.3, wa = .84 + .28 * fur2.r, sB = 0.;
  if ( K == 1. || K == 18. ) { float belly = smoothstep( -.25, -.85, rn.y ) * smoothstep( .9, 1.05, p.y ) * ( 1. - isHead ), thr = uBr.z + belly * ( uBr.y < .07 ? 2.5 : 1.1 ) + ( uBr.y < .07 ? smoothstep( 1.12, 1.0, p.y ) * smoothstep( .75, .9, p.y ) * smoothstep( .35, .1, abs( p.z ) ) * 2. : 0. );
   float m = bars( p, h, rn, isHead, isEar, uBr.y, thr, wob, sB ), sh = smoothstep( -.80, -.97, sB ) * smoothstep( -.25, -.5, p.z ) * smoothstep( .8, 1., p.y ); if ( K == 18. ) { float f = smoothstep( -.42, .30, p.z + ( n1.r - .5 ) * .3 ) * smoothstep( .95, 1.10, p.y ); m *= f * .92; col = mix( col, E, max( smoothstep( 1.02, .86, p.y + ( n2.r - .5 ) * .1 ), smoothstep( -.3, -.8, rn.y ) * ( 1. - isHead ) ) ); sh = 0.; }
   col = mix( col, E, sh * .45 ); col = mix( col, A * ( .8 + .5 * n2.r ), m ); float dor = smoothstep( .026, .018, abs( p.x ) ) * smoothstep( .75, .9, rn.y ) * step( 1.45, p.y ) * step( p.z, .75 ); col = mix( col, A, dor * ( K == 18. ? .5 : 1. ) ); col = mix( col, uK[4], isHead * smoothstep( .47, .53, h.y + ( n2.r - .5 ) * .04 ) ); }
  else if ( K == 2. || K == 3. ) { vec2 w = bq + ( n1.rg - .5 ) * .02; vec4 v = pVor( w / uBr.y ); float r = uBr.z * ( .45 + .75 * pH( v.zw + 3. ) ) * ( .72 + .28 * smoothstep( .5, 1., p.y ) ), m = smoothstep( .035, -.035, v.x - r + ( fur.g - .5 ) * .10 ) * step( .12, pH( v.zw + 9. ) ); if ( isHead > .5 ) m *= smoothstep( .40, .24, h.y );
   if ( K == 2. ) { col = mix( col, mix( A, E, smoothstep( .3, .8, n1.r ) ), m ); col = mix( col, vec3( .30, .16, .13 ), isHead * smoothstep( .40, .50, h.y ) * smoothstep( .45, .55, n2.r + .1 ) * .7 ); }
   else { float bk = smoothstep( -.02, -.16, p.z + ( lo.r - .5 ) * .5 + ( n2.r - .5 ) * .16 - ( p.y - 1.3 ) * .15 ) * smoothstep( .72, .86, p.y + ( n1.r - .5 ) * .3 ); brWh = bk; col = mix( col, E * wa, bk ); col = mix( col, A, m * bk ); float sn = smoothstep( .80, .86, tri( p, 5.5 ).b ) * smoothstep( .35, -.1, p.z ) * ( 1. - bk ); col = mix( col, E, sn * .7 ); } }
  else if ( K == 4. || K == 5. ) { float w = tri( p * vec3( .7, 1., 1. ) + sd * 1.3 + .17, uBr.y ).r + ( n1.r - .5 ) * .07 + ( fur.g - .5 ) * .035, cow = step( .3, uK[0].r ); if ( K == 4. ) { w += cow > .5 ? 0. : .30 * smoothstep( .95, .62, p.y ) + .05 * smoothstep( .6, .9, rn.y ) * step( 1.4, p.y ) - .30 * isHead; } else { w += .10 * smoothstep( .5, -.5, rn.y ) - .5 * smoothstep( .25, .7, rn.y ) * step( 1.2, p.y ) * ( 1. - isHead ) + isHead * ( .35 * smoothstep( .4, .7, rn.y * .923 + rn.z * .385 ) + .1 ) - .25 * smoothstep( .8, .6, p.y ); }
   float m = smoothstep( uBr.z - .012, uBr.z + .012, w ); if ( cow > .5 ) col = mix( col, A * ( .8 + .4 * n2.r ), m ); else { brWh = m; col = mix( col, A * wa, m ); col = mix( col, vec3( .58, .34, .30 ), m * isHead * smoothstep( .48, .56, h.y ) * .8 ); } }
  else if ( K == 6. ) { float s0, big = step( .08, uBr.y ), m = bars( p, h, rn, isHead, isEar, uBr.y, uBr.z + .55 * big * smoothstep( .75, .25, lo.g ), wob * 1.5 + ( n2.r - .5 ) * 2.2, s0 ); float bl_ = smoothstep( -.15, -.75, rn.y ) * ( 1. - isHead * .4 ); if ( big > .5 ) { col = mix( col, uK[2] * 1.1, bl_ ); m *= smoothstep( .12, .32, abs( s0 ) + n2.r * .35 ) * ( 1. - bl_ * .6 ); } else m *= smoothstep( .34, .56, tri( p + .4, 1.7 ).r ) * .85; col = mix( col, A, m * ( 1. - muz * .7 ) ); }
  else if ( K == 7. ) { float dor = smoothstep( .036, .022, abs( p.x ) + ( n2.r - .5 ) * .01 ) * smoothstep( .6, .85, rn.y ) * step( 1.4, p.y ) * step( p.z, .8 ), sb = smoothstep( .030, .012, abs( p.z - .42 + ( p.y - 1.6 ) * .18 + ( n1.r - .5 ) * .05 ) ) * smoothstep( 1.30, 1.45, p.y ) * smoothstep( 1.80, 1.70, p.y ), lb = smoothstep( .25, .7, sin( p.y * 100. + wob ) ) * smoothstep( .52, .62, p.y ) * smoothstep( .98, .84, p.y ) * step( abs( p.x ), .4 ); col = mix( col, E, uBr.z * smoothstep( .1, -.6, rn.y ) * smoothstep( .85, 1., p.y ) ); col = mix( col, E, uBr.z * isHead * smoothstep( .36, .46, h.y ) ); col = mix( col, A, max( dor * .92, max( sb * .5, lb * .55 ) ) * ( 1. - isHead ) ); }
  else if ( K == 8. ) { vec4 v = pVor( bq / uBr.y ), v2 = pVor( bq / ( uBr.y * 1.9 ) + 7. ); float g = smoothstep( .30, .62, n1.r + .25 * isHead + .15 * step( .6, p.z ) ), m = smoothstep( .04, -.04, v.x - .26 * pH( v.zw ) - .05 ) * step( .35, pH( v.zw + 4. ) ); m = max( m * g, smoothstep( .03, -.03, v2.x - .15 * pH( v2.zw ) ) * g ); col = mix( col, mix( A, E, pH( v.zw + 1. ) ), m * .75 * smoothstep( .012, .004, length( fwidth( p ) ) ) ); col = mix( col, mix( col, A, .16 ), g ); }
  else if ( K == 9. ) { vec3 c = pat( 9., bq * uBr.y, col, A ); float s = smoothstep( .85, .6, p.y ) + isHead + smoothstep( 1.0, 1.3, p.z ), sp; vec4 v = pVor( bq / .048 ); sp = smoothstep( .05, -.05, v.x - .20 - .12 * pH( v.zw ) ); s = clamp( s, 0., 1. ); c = mix( c, mix( col, A, sp ), s ); col = mix( c, uK[2], smoothstep( -.4, -.9, rn.y ) * .7 * ( 1. - isHead ) ); }
  else if ( K == 10. ) { pg = 0.; vec3 c = pat( 17., bq * 1.15, A, E ); col = c; gEmi += c * uBrA.w * ( .35 + pg * 1.6 ); }
  else if ( K == 11. ) { pg = 0.; vec3 c = pat( 27., bq * uBr.y, E * ( .6 + .8 * n1.r ), A ); float g = pg; if ( uBr.z < .5 ) { pg *= mix( 1., smoothstep( .44, .60, lo.r ), step( .1, uBr.z ) ); c = mix( E * ( .6 + .8 * n1.r ), A, pg ); g = max( pg, .30 * smoothstep( .10, .0, abs( tri( p + .2, .9 ).r - .5 ) ) ); col = mix( c, col, .25 ); col = mix( col, A * .5, pg ); gEmi += A * uBrA.w * ( pg * ( .75 + .35 * sin( uTime * 1.6 + n1.r * 14. ) ) * 1.6 + g * .10 ) * ( 1. - eyeM ); brH = -pg * .0035 + n1.r * .004 * uBrM.w; } else { col = mix( mix( uK[1], uK[2], smoothstep( .30, .70, lo.r * .5 + n1.r * .5 ) ), A, pg * .55 + smoothstep( .60, .75, n2.r ) * .30 ); gEmi += col * uBrA.w; brH = n1.r * .006; } }
  else if ( K == 12. ) { vec2 g = bq / uBr.yz; g.x += .5 * mod( floor( g.y ), 2. ); vec2 id = floor( g ), f = fract( g ), d = min( f, 1. - f ) * uBr.yz; float e = min( d.x, d.y ), sm_ = smoothstep( .0045, .0015, e ), rv = smoothstep( .0060, .0045, length( d - vec2( .018 ) ) ), ru = smoothstep( .52, .72, n1.r * .6 + n2.r * .4 ); col = mix( uK[0], uK[1], .7 * pH( id ) ) * ( .72 + .5 * n2.r ); col = mix( col, vec3( .18, .065, .025 ), ru * .55 ); rough = uBrM.y + .22 * ru + .10 * n2.r; gMet = 1. - .7 * ru; brH = smoothstep( 0., .012, e ) * .0050 + rv * .0040; float ht = smoothstep( .35, .75, tri( p + .5, .8 ).r + .22 * smoothstep( .5, 1., p.z ) ); col *= 1. - .8 * sm_; gEmi += A * uBrA.w * sm_ * ht * ( .8 + .3 * sin( uTime * 2.4 + p.z * 7. ) ); }
  else if ( K == 13. ) { vec2 c = bq * uBr.y; vec3 g = pat( 23., c, E, A ); float bd = max( pE( abs( p.y - .72 ) - .010 ), max( pE( abs( p.y - .64 ) - .004 ), pE( abs( p.y - .80 ) - .004 ) ) ), kn = smoothstep( .62, .70, p.y ); float vine = pE( abs( sin( bq.x * 30. ) * .02 - ( fract( p.y / .12 ) - .5 ) * .12 ) - .0035 ); col = mix( mix( E, A, vine * .85 ), g, kn ); col = mix( col, A, bd ); col = mix( col, mix( E, A, max( pE( abs( h.x - .035 ) - .003 ), vine * .8 ) ), isHead ); col = mix( col, uK[4], isHead * smoothstep( .50, .56, h.y ) ); col *= .94 + .12 * n1.r; }
  else if ( K == 14. ) { float v = tri( p + ( n1.r - .5 ) * .22, uBr.y ).r, cl_ = smoothstep( .035, .0, abs( tri( p + .3, .8 ).r - .52 ) ); col = mix( A * .75, E, smoothstep( .36, .72, v ) ); col = mix( col, E * 1.05, cl_ * .45 ); col = mix( col, vec3( .30, .20, .06 ), smoothstep( .74, .86, n2.r ) * .30 ); gEmi += col * uBrA.w; }
  else if ( K == 15. ) { vec3 r = pRain( p.z * uBr.y + p.y * .30 + ( n1.r - .5 ) * .12 ); float g = smoothstep( .15, .85, n1.r * .5 + .5 * smoothstep( 1.8, .3, p.y ) ); col = mix( col, col * ( .45 + .75 * r ), .35 + .5 * g ); float sp = step( .93, tri( p, 60. ).g ); gEmi += r * uBrA.w * ( .6 + 5. * sp * ( .5 + .5 * sin( uTime * 3. + p.z * 90. ) ) ); }
  else if ( K == 16. ) { vec4 v = pVor( ( bq + ( n1.rg - .5 ) * .03 ) / ( uBr.y * mix( .55, 1., smoothstep( .4, 1.1, p.y ) ) * mix( 1., .6, isHead ) ) ); float g = smoothstep( uBr.z * .35, uBr.z * .35 + .05, v.y - v.x ), f = smoothstep( .30, .75, p.y ) * smoothstep( .40, .28, h.y * isHead ) * smoothstep( -1., -.5, rn.y ); col = mix( col, mix( A, E, smoothstep( .3, .0, v.x ) * .8 ) * ( .8 + .4 * n2.r ), g * f ); }
  else if ( K == 17. ) { float fl = texture2D( uNoise, vec2( bq.x * 1.3, p.y * .9 - uTime * .34 ) ).r * .6 + texture2D( uNoise, vec2( bq.x * 3.1 + .3, p.y * 2. - uTime * .62 ) ).r * .4, y = p.y - ( isHead > .5 ? 9. : 0. ), f = smoothstep( .95, .08, p.y + ( fl - .5 ) * 1.1 ); pg = 0.; vec3 c = pat( 27., bq * 1.25, col, A ); f = clamp( f, 0., 1. ); float cr = pg * smoothstep( .55, .30, lo.r ) * .8; col = mix( col, vec3( .02, .006, .004 ), f ); gEmi += mix( A * vec3( .55, .35, .2 ), E, smoothstep( .42, .86, f * ( .35 + fl * 1.1 ) ) ) * uBrA.w * ( f * f * smoothstep( .15, .75, fl ) * 1.5 + cr * ( .7 + .4 * sin( uTime * 2. + n1.r * 12. ) ) ) * uEmber; }
  else if ( K == 19. ) { vec3 c = pat( 14., bq * uBr.y, A * ( .65 + .7 * n1.r ), E ); float bl_ = max( smoothstep( -.1, -.6, rn.y ) * ( 1. - isHead ), smoothstep( .75, .5, p.y ) * .8 ), f = 1. - isHead * smoothstep( .16, .34, h.y ); col = mix( uK[0], c, f ); col = mix( col, uK[2] * ( .75 + .35 * sin( p.y * 160. ) ), bl_ * .85 ); rough = uBrM.y; }
 if ( K == 20. ) { float wb = ( n1.r - .5 ) * .10 + ( fur.g - .5 ) * .05, m = smoothstep( -.015, .015, p.z - uBr.y + ( p.y - 1.3 ) * uBr.z + wb + isHead * 2. ); if ( p.y < .95 ) m = mix( m, step( uBr.y, .3 ) * step( 0., p.z ), smoothstep( .95, .85, p.y ) ); col = mix( col, A * wa, m ); }
  else if ( K == 21. ) { vec2 f = vec2( h.y, h.z ); float side_ = smoothstep( .012, .030, h.x ), st_ = smoothstep( .021, .013, seg( f, vec2( .02, .115 ), vec2( .30, .062 ) ) + ( n2.r - .5 ) * .010 ) + smoothstep( .021, .013, seg( f, vec2( .30, .062 ), vec2( .56, .020 ) ) + ( n2.r - .5 ) * .010 ); st_ = clamp( st_, 0., 1. ) * side_ * isHead * ( 1. - eyeM );
   float lo_ = smoothstep( .62, .50, p.y + ( n2.r - .5 ) * .12 + ( fore ? 0. : -.06 ) ) * uBr.y, rp = smoothstep( .16, .10, length( vec2( p.x, ( p.y - 1.42 ) * .55 ) ) + ( n2.r - .5 ) * .03 ) * smoothstep( -.86, -.92, p.z ), be_ = smoothstep( -.45, -.80, rn.y + ( n2.r - .5 ) * .3 ) * step( .8, p.y ) * ( 1. - isHead ) * uBr.z, dk = step( dot( A, vec3( .33 ) ), dot( uK[0], vec3( .33 ) ) ), do_ = dk * smoothstep( .034, .020, abs( p.x ) + ( n2.r - .5 ) * .01 ) * smoothstep( .6, .85, rn.y ) * step( 1.4, p.y ) * ( 1. - isHead );
   col = mix( col, A * wa, max( max( st_, lo_ ), max( max( rp * ( 1. - dk ), be_ ), do_ ) ) ); if ( isHead > .5 ) col = mix( col, A * wa, smoothstep( .47, .53, h.y + ( n2.r - .5 ) * .03 ) * .9 ); }
 }
 if ( uBrM.y > .001 && uBr.x != 12. ) rough = uBrM.y + ( n2.r - .5 ) * .06; gBare = uBrM.w; if ( uBr.x != 12. ) gMet = uBrM.x; shine *= 1. - gBare;`;
/** Chạy cuối cùng, sau bùn, mắt. */
export const BREED_END = `
 gMet *= ( 1. - eyeM ) * ( 1. - mouM ) * ( 1. - hoof ) * ( 1. - mud ); if ( uBrM.z > .001 && eyeM < .5 ) gEmi += uBrA.rgb * uBrM.z * pow( 1. - clamp( dot( normalize( normal ), normalize( vViewPosition ) ), 0., 1. ), 2.6 ) * ( 1. - mud );`;
