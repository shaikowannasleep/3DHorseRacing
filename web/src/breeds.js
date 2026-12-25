// Giống ngựa: màu lông, hoa văn vẽ theo khối cơ thể (vằn, đốm, khoang, vện), kiểu bờm, lông cổ chân, sừng và cánh có sẵn. Lưới ngựa giữ nguyên, chỉ thay "bộ da".
import { STYLES, MANES } from './hair.js';

/** Kiểu hoa văn, khớp với BREED_MAIN bên dưới. */
const Z = { vằn: 1, beo: 2, khăn: 3, khoang: 4, vỡ: 5, vện: 6, dun: 7, tànnhang: 8, báo: 9, ngânhà: 10, nứt: 11, tấm: 12, gốm: 13, ngọc: 14, cầuvồng: 15, hươu: 16, lửa: 17, quagga: 18, vảy: 19 };
const WH = 0xd8d4cc, BK = 0x0b0a0a, k = (b, d, l, pt, pa, m, mt, mz, o = {}) => ({ b, d, l, pt, pa, m, mt, mz, dap: .1, socks: [0, 0, 0, 0], face: 0, ...o });
const white = (o) => k(0xcfcac2, 0xb0aaa0, 0xddd9d2, 0xc4beb4, .2, 0xd4d0c8, 0xe6e3dd, 0xb08e86, { dap: 0, ...o }), black = (o) => k(0x0a0909, 0x040404, 0x14110f, 0x040404, .9, 0x050505, 0x0d0c0d, 0x080707, { dap: .04, ...o }), bay = (b, d, l, o) => k(b, d, l, 0x080606, 1, 0x070505, 0x130d0a, 0x1a100c, o);
const zeb = (o) => k(0xd8d2c4, 0xc8bfae, 0xe2ddd2, 0xd8d2c4, 0, 0x14100e, 0x1c1614, 0x120f0e, { dap: 0, ...o });
/**
 * n tên, t bậc, c bảng lông, p [kiểu, tham số 1, tham số 2], a / e màu hoạ tiết và màu phụ, em phát sáng, sheen ánh lông, metal, rough, rim viền sáng, bare: không có sợi lông (đá, sứ, kim loại)
 * eye [màu, kiểu mắt], mane / hair kiểu mặc định, md [kiểu nhuộm, chân, ngọn, khối ba], horn / wing món gắn sẵn, feath màu lông cổ chân
 */
const B = [
  // ---------- ngựa vằn
  { n: 'Ngựa vằn đồng cỏ', t: 3, c: zeb(), p: [Z.vằn, .112, .02], a: 0x0e0b0a, e: 0x9a7450, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.012, .010, .009], [.78, .75, .68]] },
  { n: 'Ngựa vằn Grevy', t: 4, c: zeb(), p: [Z.vằn, .058, -.05], a: 0x0c0a0a, e: 0xe9e4d8, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.012, .010, .009], [.80, .78, .72]] },
  { n: 'Ngựa vằn quagga', t: 4, c: k(0x7a4c2c, 0x54321c, 0xa87c54, 0xe0d8c8, .9, 0x3a2416, 0x5a3c26, 0x1a1210, { dap: 0 }), p: [Z.quagga, .105, 0], a: 0x2c190e, e: 0xe0d4bc, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.05, .022, .012], [.62, .52, .38]] },
  { n: 'Ngựa lai vằn', t: 2, c: bay(0x8a5a30, 0x5e3a1c, 0xb08050), p: [Z.vằn, .078, .42], a: 0x24140c, e: 0x8a5a30 },
  { n: 'Ngựa vằn vàng kim', t: 4, c: zeb({ b: 0xf2e6cc, d: 0xe6d4ae, l: 0xfaf4e6 }), p: [Z.vằn, .104, .06], a: 0xb8812e, e: 0xe8cc94, sheen: 1, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.48, .25, .05], [.90, .82, .62]], eye: [0x4a8ad0, 0] },
  { n: 'Ngựa vằn hồng', t: 3, c: zeb({ b: 0xf6d8e2, d: 0xf0c4d4, l: 0xfcecf2, mz: 0x8a3458 }), p: [Z.vằn, .112, .04], a: 0xc82a72, e: 0xf6a8c4, mane: 'Cắt ngắn', hair: 'Húi cua', md: [4, [.58, .024, .17], [.92, .62, .74]] },
  // ---------- một màu
  { n: 'Ngựa ô', t: 1, c: black(), sheen: .8, mane: 'Rủ một bên', hair: 'Tự nhiên' },
  { n: 'Ngựa ô Friesian', t: 3, c: black(), sheen: 1.3, mane: 'Gợn sóng', hair: 'Gợn sóng dài', feath: 0x0a0909 },
  { n: 'Ngựa bạch', t: 2, c: white(), mane: 'Bờm dài', hair: 'Tự nhiên' },
  { n: 'Ngựa xích thố', t: 4, c: k(0x9a2410, 0x641006, 0xc04824, 0x3a0c06, .5, 0xa81c0c, 0xd84a1c, 0x3a120c, { socks: [.2, .2, .2, .2], face: 1 }), sheen: 1.2, mane: 'Bờm bay', hair: 'Vuốt bồng' },
  { n: 'Ngựa hồng', t: 0, c: bay(0x84421c, 0x56280e, 0xb06a34, { socks: [0, .22, 0, .28], face: 1 }) },
  { n: 'Ngựa tía', t: 0, c: bay(0x4a140c, 0x280906, 0x702416) },
  { n: 'Ngựa kim', t: 1, c: k(0xb4b2ae, 0x8a8886, 0xd8d6d2, 0x1a181a, .9, 0x100f12, 0x26242a, 0x201c1e, { dap: .3 }) },
  { n: 'Ngựa Bắc Hà', t: 1, c: bay(0x94683a, 0x684420, 0xbc9460), p: [Z.dun, 1, 0], a: 0x1c120c, e: 0x1c120c, mane: 'Cắt ngắn', hair: 'Mái ngố' },
  { n: 'Ngựa vàng kim', t: 1, c: k(0xc48a3a, 0x9a6424, 0xe2b870, 0xc48a3a, .2, 0xe8dcc0, 0xf8f2e2, 0x5a4034, { dap: .3, socks: [.24, 0, .3, .3], face: 2 }), sheen: .6, mane: 'Thác đổ' },
  { n: 'Ngựa da nai', t: 0, c: bay(0xb98e52, 0x8c6430, 0xd8b47e) },
  { n: 'Ngựa kem mắt xanh', t: 2, c: k(0xd8c4a0, 0xc2aa80, 0xe6d8bc, 0xd8c4a0, .1, 0xe0d6c2, 0xece6da, 0xd8a498, { dap: 0 }), sheen: .5, eye: [0x5ab0e8, 0] },
  { n: 'Ngựa nâu gan', t: 0, c: k(0x3a180c, 0x200c06, 0x5c2a14, 0x2a1008, .4, 0x44200f, 0x6a381c, 0x1c0e0a, { face: 1 }) },
  { n: 'Ngựa Akhal-Teke ánh kim', t: 4, c: k(0xb98a48, 0x8c6228, 0xd8b678, 0x7a5228, .4, 0xe0c898, 0xf0e0c0, 0x4a3428, { dap: .05 }), sheen: 1.7, eye: [0xc08a3a, 0], mane: 'Húi cua', hair: 'Tự nhiên' },
  { n: 'Ngựa Haflinger', t: 1, c: k(0xa8662a, 0x7c4416, 0xc88a4a, 0xa8662a, .2, 0xe8dac0, 0xf6f0e0, 0x4a2c1e, { face: 2 }), mane: 'Rủ hai bên', hair: 'Rẽ ngôi giữa', feath: 0xd8b888 },
  { n: 'Ngựa sô-cô-la bờm bạc', t: 2, c: k(0x3a2218, 0x20120c, 0x64442e, 0x140c08, .8, 0xc8c4bc, 0xeeeae2, 0x18100c, { dap: .55 }), sheen: .6, mane: 'Bờm dài', hair: 'Mái bay' },
  // ---------- xám, lang, đốm, khoang
  { n: 'Ngựa xám đốm tròn', t: 2, c: k(0x86888c, 0x4e5056, 0xc8cacc, 0x222226, .9, 0x58595e, 0xc0c0c2, 0x222024, { dap: 1 }), mane: 'Bờm dài' },
  { n: 'Ngựa xám tàn nhang', t: 1, c: k(0xd6d2ca, 0xb8b4ac, 0xeae6e0, 0x9a948c, .4, 0xc8c4bc, 0xeeeae4, 0x4a4240, { dap: 0 }), p: [Z.tànnhang, .034, .5], a: 0x6a4430, e: 0x3a2a24 },
  { n: 'Ngựa lang xanh', t: 1, c: k(0x4c525c, 0x262a32, 0x7c828c, 0x0a0a0c, 1, 0x0c0c10, 0x24262c, 0x101012, { roan: .95 }) },
  { n: 'Ngựa lang dâu', t: 1, c: k(0xa86a5c, 0x7c4234, 0xcc988c, 0x5c2a1c, .7, 0x6a3020, 0xa05c44, 0x4a2820, { roan: .9, face: 2 }) },
  { n: 'Ngựa đốm beo Appaloosa', t: 3, c: white({ mz: 0x6a4c48 }), p: [Z.beo, .115, .36], a: 0x1c100c, e: 0x4a2a1a, mane: 'Cắt ngắn', md: [1, [.10, .06, .04], [.72, .68, .60]] },
  { n: 'Ngựa Appaloosa hông tuyết', t: 2, c: bay(0x5c2c16, 0x36170a, 0x8a5030), p: [Z.khăn, .095, .30], a: 0x3c1c10, e: 0xe8e2d8 },
  { n: 'Ngựa khoang nâu trắng', t: 1, c: k(0x7c3c1a, 0x54240e, 0xa45c30, 0x7c3c1a, .1, 0x5a2a14, 0xe8e2d6, 0x3a2018, { face: 2 }), p: [Z.khoang, .33, .50], a: 0xe6e0d6, mane: 'Bờm dài' },
  { n: 'Ngựa khoang đen trắng', t: 2, c: black({ face: 1 }), p: [Z.khoang, .30, .47], a: 0xe8e4dc, mane: 'Bờm dài', md: [1, [.01, .01, .01], [.78, .75, .70]] },
  { n: 'Ngựa khoang mặt trắng', t: 2, c: bay(0x86431c, 0x5a2a10, 0xae6c3a), p: [Z.vỡ, .46, .50], a: 0xe6e0d6, eye: [0x6ab4e4, 0] },
  { n: 'Ngựa bò sữa', t: 2, c: white({ mz: 0xd89a94 }), p: [Z.khoang, .42, .53], a: 0x0c0b0b, mane: 'Cắt ngắn', md: [1, [.012, .011, .011], [.05, .05, .05]] },
  { n: 'Ngựa vện', t: 3, c: bay(0x8e5a2a, 0x643a18, 0xb4824c), p: [Z.vện, .050, .1], a: 0x1c0e08 },
  // ---------- ngựa hoang, ngựa kéo
  { n: 'Ngựa hoang Mông Cổ', t: 3, c: k(0xb08044, 0x8a5c2a, 0xe0c69a, 0x20140e, .9, 0x1c120c, 0x30201a, 0xe0d2ba, { dap: 0 }), p: [Z.dun, 1, .7], a: 0x20140e, e: 0xe4d2ae, mane: 'Cắt ngắn', hair: 'Cạo sạch' },
  { n: 'Ngựa Fjord Na Uy', t: 2, c: k(0xd0b080, 0xac8a5a, 0xe6d2ac, 0x4a3828, .5, 0x1c1614, 0xe8dcc0, 0x4a3c34, { dap: 0 }), p: [Z.dun, 1, 0], a: 0x241a14, e: 0xe6d2ac, mane: 'Mohican', md: [1, [.022, .016, .014], [.76, .68, .52]] },
  { n: 'Ngựa kéo Clydesdale', t: 3, c: bay(0x6a3216, 0x44200c, 0x96562c, { socks: [.60, .60, .66, .66], face: 3 }), mane: 'Rủ một bên', feath: 0xe8e2d8 },
  { n: 'Ngựa kéo Shire đen', t: 3, c: black({ socks: [.55, .55, .62, .62], face: 3 }), sheen: .7, mane: 'Bờm dài', feath: 0xe8e4dc },
  { n: 'Ngựa Digan lông chân', t: 4, c: black({ socks: [.5, .5, .5, .5], face: 3 }), p: [Z.khoang, .27, .50], a: 0xece8e0, mane: 'Thác đổ', hair: 'Gợn sóng dài', md: [1, [.012, .011, .011], [.82, .80, .74]], feath: 0xeeeae2 },
  // ---------- mượn áo thú rừng
  { n: 'Ngựa da hổ', t: 3, c: k(0xd4761c, 0xb4560e, 0xf2c484, 0xd4761c, 0, 0x1c0e08, 0xe0862a, 0x5a2a18, { dap: 0 }), p: [Z.vện, .120, .55], a: 0x140a06, eye: [0xe8b020, 1] },
  { n: 'Ngựa da báo', t: 3, c: k(0xcc9648, 0xa8722c, 0xf0d8a8, 0xcc9648, 0, 0x5a3818, 0xcc9648, 0x2c1a10, { dap: 0 }), p: [Z.báo, .82, 0], a: 0x1c100a, eye: [0xa8c040, 1] },
  { n: 'Ngựa hươu cao cổ', t: 3, c: k(0xecd6a8, 0xdcc08a, 0xf6e8c8, 0xecd6a8, 0, 0x5a3014, 0x8a5226, 0x5a4038, { dap: 0 }), p: [Z.hươu, .165, .16], a: 0x8a4a1c, e: 0x6a3410, mane: 'Cắt ngắn', hair: 'Húi cua' },
  // ---------- một sừng, có cánh
  { n: 'Ngựa một sừng trắng', t: 5, c: white({ mz: 0xe8b4c0 }), sheen: 1, rim: .25, a: 0xcfe0ff, eye: [0x58a8f0, 0], mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [2, [.86, .62, .92], [.60, .78, 1.0], [.95, .86, .96]], horn: 'Sừng kỳ lân', feath: 0xf4f0f4 },
  { n: 'Ngựa một sừng đen', t: 5, c: black(), sheen: 1.4, rim: .5, a: 0x7a3cff, eye: [0xa050ff, 2], mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [1, [.012, .006, .03], [.30, .08, .72]], horn: 'Sừng kỳ lân', hc: [0x2a2434, 0xa050ff, 0x9a5cff], feath: 0x181420 },
  { n: 'Ngựa một sừng cầu vồng', t: 5, c: white({ mz: 0xf0b8cc }), p: [Z.cầuvồng, .55, 0], a: 0xffffff, em: .05, sheen: .8, eye: [0xff60b0, 5], mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [3, [1, 0, 0], [0, 0, 1]], horn: 'Sừng kỳ lân', hc: [0xffe27a, 0xff7ac0, 0xffffff] },
  { n: 'Thiên mã', t: 5, c: white(), sheen: .8, mane: 'Bờm bay', hair: 'Tự nhiên', wing: 'Cánh thiên thần', eye: [0x5a9ce0, 0] },
  { n: 'Thiên mã một sừng', t: 5, c: white({ b: 0xf2e8d6, d: 0xdccba8, l: 0xfcf6ea, mz: 0xd8a890 }), sheen: 1.6, rim: .3, a: 0xffe2a0, mane: 'Sóng lớn', hair: 'Gợn sóng dài', md: [1, [.72, .44, .10], [.98, .86, .56]], horn: 'Sừng kỳ lân', hc: [0xffe7a8, 0xd8a62a, 0xffffff], wing: 'Cánh thiên thần', eye: [0xe8b040, 2] },
  { n: 'Hắc mã cánh quỷ', t: 5, c: black(), p: [Z.nứt, .70, .3], a: 0xff2a10, e: 0x0a0808, em: .55, mane: 'Đinh lớn', md: [1, [.03, .003, .003], [.75, .02, .01]], wing: 'Cánh quỷ', eye: [0xff2010, 2] },
  // ---------- thần thoại, vật liệu lạ
  { n: 'Ngựa sắt Thánh Gióng', t: 5, c: k(0x8c9098, 0x5c6068, 0xaeb4bc, 0x3a3e46, .3, 0x2a1408, 0xff7a1c, 0x2a2c32, { dap: 0 }), p: [Z.tấm, .27, .175], a: 0xff5a10, em: 1.1, metal: 1, rough: .38, bare: 1, mane: 'Bờm bay', md: [1, [.85, .10, .01], [1, .55, .06]], eye: [0xff7a18, 2] },
  { n: 'Ngựa chín hồng mao', t: 5, c: k(0xeee4d4, 0xdcc8ac, 0xfaf4ea, 0xc8321c, .9, 0xb01810, 0xff6a28, 0xa83020, { dap: 0, face: 0 }), rim: .25, a: 0xff8040, sheen: 1, mane: 'Sư tử', hair: 'Xù bông', feath: 0xc01c10, eye: [0xe04018, 0] },
  { n: 'Long mã', t: 5, c: k(0x1c6a58, 0x0e3c34, 0xd8c890, 0xb8862a, .5, 0xc0281a, 0xf0a030, 0xb8862a, { dap: 0 }), p: [Z.vảy, 1.25, 0], a: 0x1a7462, e: 0xe0b04a, sheen: .8, rough: .34, mane: 'Bờm bay', hair: 'Vuốt bồng', md: [1, [.50, .03, .02], [.95, .45, .06]], horn: 'Sừng rồng', eye: [0xffb020, 1], feath: 0xd89a30 },
  { n: 'Ngựa lửa địa ngục', t: 5, c: black({ mz: 0x1c0a06 }), p: [Z.lửa, .9, 0], a: 0xff5a10, e: 0xffc040, em: 1.5, mane: 'Bờm bay', hair: 'Vuốt bồng', md: [1, [1.0, .12, .01], [1.0, .62, .08]], eye: [0xff5a10, 2] },
  { n: 'Ngựa nham thạch', t: 4, c: k(0x1c1614, 0x0e0a0a, 0x2c2220, 0x0e0a0a, .6, 0x1a0a06, 0xe8480c, 0x120c0a, { dap: 0 }), p: [Z.nứt, .50, 0], a: 0xff4a08, e: 0x161110, em: 1.5, rough: .8, bare: 1, eye: [0xffa020, 2] },
  { n: 'Ngựa băng', t: 4, c: k(0xa8d8f0, 0x6cb0dc, 0xe4f6ff, 0x7cc4ec, .4, 0xc8ecff, 0xffffff, 0x5a9ccc, { dap: 0 }), p: [Z.nứt, 1.1, 1], a: 0xf4fcff, e: 0x9ad4f0, em: .06, rough: .10, rim: .55, bare: 1, mane: 'Đinh lớn', eye: [0x40e0ff, 2] },
  { n: 'Ngựa ngân hà', t: 5, c: k(0x140c38, 0x0a0620, 0x2c1a5c, 0x0a0620, .4, 0x1a0c48, 0x7a4cff, 0x0c0824, { dap: 0 }), p: [Z.ngânhà, 1, 0], a: 0x120a35, e: 0x8fd0ff, em: .42, rim: .5, mane: 'Sóng lớn', md: [2, [.03, .02, .20], [.40, .06, .75], [.12, .55, 1.0]], eye: [0x80d0ff, 7] },
  { n: 'Ngựa ma', t: 4, c: k(0x2c4048, 0x18262c, 0x56747c, 0x18262c, .3, 0x9ce8e0, 0xe0fffa, 0x24363c, { dap: 0 }), a: 0x70ffe0, rim: 1.5, em: 0, mane: 'Thác đổ', eye: [0x90fff0, 2] },
  { n: 'Ngựa vàng ròng', t: 5, c: k(0xe8a828, 0xc07c14, 0xffd468, 0xc07c14, .3, 0xe8b440, 0xffe08c, 0xc88a20, { dap: 0 }), metal: 1, rough: .22, bare: 1, eye: [0xd01838, 2] },
  { n: 'Ngựa ngọc bích', t: 4, c: k(0x3c9c70, 0x1c6848, 0x90d8b0, 0x2c8058, .3, 0x5cb890, 0xc0f0d8, 0x2c8058, { dap: 0 }), p: [Z.ngọc, .9, 0], a: 0x2a8a5c, e: 0xb8ecd0, em: .05, rough: .12, bare: 1, eye: [0xffd040, 2] },
  { n: 'Ngựa gốm Bát Tràng', t: 4, c: k(0xf0efe8, 0xe4e4de, 0xf8f8f4, 0xf0efe8, 0, 0x1c3c8c, 0x4a72c4, 0x24489c, { dap: 0 }), p: [Z.gốm, .62, 0], a: 0x1c3f96, e: 0xf0efe8, rough: .07, bare: 1, eye: [0x1c3f96, 0] },
];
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
 }
 if ( uBrM.y > .001 && uBr.x != 12. ) rough = uBrM.y + ( n2.r - .5 ) * .06; gBare = uBrM.w; if ( uBr.x != 12. ) gMet = uBrM.x; shine *= 1. - gBare;`;
/** Chạy cuối cùng, sau bùn, mắt. */
export const BREED_END = `
 gMet *= ( 1. - eyeM ) * ( 1. - mouM ) * ( 1. - hoof ) * ( 1. - mud ); if ( uBrM.z > .001 && eyeM < .5 ) gEmi += uBrA.rgb * uBrM.z * pow( 1. - clamp( dot( normalize( normal ), normalize( vViewPosition ) ), 0., 1. ), 2.6 ) * ( 1. - mud );`;
