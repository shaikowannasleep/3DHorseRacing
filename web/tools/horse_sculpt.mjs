// Nặn ngựa đua thuần chủng bằng trường khoảng cách (SDF) quanh đúng bộ xương Unity: khối cơ -> lưới -> giảm mặt giữ biên.
// Toạ độ: x ngang (chỉ nửa x>=0, đối xứng), y lên, z trước; đơn vị mét. Bàn chân ở y=0, vai ~1.63 m.
const H = +(process.env.VOX || .004);
const BX = [-.5 * H, .42], BY = [-.02, 2.34], BZ = [-1.0, 1.98];
const nx = Math.ceil((BX[1] - BX[0]) / H) + 1, ny = Math.ceil((BY[1] - BY[0]) / H) + 1, nz = Math.ceil((BZ[1] - BZ[0]) / H) + 1;
const F = new Float32Array(nx * ny * nz).fill(1);
const at = (i, j, k) => i + nx * (j + ny * k);
const cl = (x, a, b) => Math.min(b, Math.max(a, x));

function apply(bb, d, op, k) {        // op: 1 hợp mượt, -1 khoét mượt
  const m = k + .012, i1 = Math.min(nx - 1, Math.ceil((bb[1] + m - BX[0]) / H)), i0 = Math.max(0, Math.floor((bb[0] - m - BX[0]) / H));
  const j0 = Math.max(0, Math.floor((bb[2] - m - BY[0]) / H)), j1 = Math.min(ny - 1, Math.ceil((bb[3] + m - BY[0]) / H));
  const k0 = Math.max(0, Math.floor((bb[4] - m - BZ[0]) / H)), k1 = Math.min(nz - 1, Math.ceil((bb[5] + m - BZ[0]) / H));
  for (let c = k0; c <= k1; c++) for (let b = j0; b <= j1; b++) for (let a = i0; a <= i1; a++) {
    const q = at(a, b, c), v = d(BX[0] + a * H, BY[0] + b * H, BZ[0] + c * H), f = F[q];
    if (op > 0) { const h = Math.max(k - Math.abs(f - v), 0) / k; F[q] = Math.min(f, v) - h * h * k * .25; }
    else { const w = -v, h = Math.max(k - Math.abs(f - w), 0) / k; F[q] = Math.max(f, w) + h * h * k * .25; }
  }
}
// ellipsoid: tâm, bán kính, xoay pitch (quanh x) và yaw (quanh y)
export function ell(c, r, k = .04, pitch = 0, op = 1, roll = 0) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), R = Math.max(...r);
  apply([c[0] - R, c[0] + R, c[1] - R, c[1] + R, c[2] - R, c[2] + R], (x, y, z) => {
    let X = x - c[0], Y = y - c[1], Z = z - c[2]; const Y1 = Y * cp - Z * sp, Z1 = Y * sp + Z * cp; const X2 = X * cr + Y1 * sr, Y2 = -X * sr + Y1 * cr;
    const a = X2 / r[0], b = Y2 / r[1], d = Z1 / r[2], k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]) || 1e-9; return k0 * (k0 - 1) / k1 || -Math.min(...r);
  }, op, k);
}
// ống qua các điểm [x,y,z,r]; flat = rx/r (dẹt ngang)
export function tube(P, k = .03, flat = 1, op = 1) {
  const R = Math.max(...P.map((p) => p[3])) * Math.max(1, flat), mm = (i) => [Math.min(...P.map((p) => p[i])) - R, Math.max(...P.map((p) => p[i])) + R];
  const s = 1 / flat, m = Math.min(1, flat);
  apply([...mm(0), ...mm(1), ...mm(2)], (x, y, z) => {
    let best = 9; for (let i = 0; i < P.length - 1; i++) {
      const A = P[i], B = P[i + 1], bx = (B[0] - A[0]) * s, by = B[1] - A[1], bz = B[2] - A[2], px = (x - A[0]) * s, py = y - A[1], pz = z - A[2];
      const t = cl((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1), u = t * t * (3 - 2 * t) * .5 + t * .5;
      best = Math.min(best, Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (A[3] + (B[3] - A[3]) * u));
    } return best * m;
  }, op, k);
}
// thân dạng loft theo trục nghiêng trong mặt phẳng y-z: bảng [t, trên, dưới, nửa rộng, tỉ lệ cao của chỗ rộng nhất (0 dưới..1 trên), số mũ]
export function loft(o, ang, T, k = .05, op = 1) {
  const ca = Math.cos(ang), sa = Math.sin(ang), t0 = T[0][0], t1 = T.at(-1)[0];
  const itp = (t, c) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < t) i++; const A = T[Math.max(0, i - 1)], B = T[i], C = T[i + 1], D = T[Math.min(T.length - 1, i + 2)], h = C[0] - B[0], u = cl((t - B[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u; const mb = i > 0 ? (C[c] - A[c]) / (C[0] - A[0]) : (C[c] - B[c]) / h, mc = i < T.length - 2 ? (D[c] - B[c]) / (D[0] - B[0]) : (C[c] - B[c]) / h; return (2 * u3 - 3 * u2 + 1) * B[c] + (u3 - 2 * u2 + u) * h * mb + (3 * u2 - 2 * u3) * C[c] + (u3 - u2) * h * mc; };
  const M = 800, tab = [1, 2, 3, 4, 5].map((c) => Float32Array.from({ length: M + 1 }, (_, i) => itp(t0 + (t1 - t0) * i / M, c)));
  let y0 = 9, y1 = -9, z0 = 9, z1 = -9, w = 0; for (const r of T) for (const v of [r[1], r[2]]) { const z = o[1] + r[0] * ca - v * sa, y = o[0] + r[0] * sa + v * ca; y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); w = Math.max(w, r[3]); }
  apply([0, w, y0, y1, z0, z1], (x, y, z) => {
    const dz = z - o[1], dy = y - o[0], t = dz * ca + dy * sa, v = -dz * sa + dy * ca, tc = cl(t, t0, t1), i = Math.round((tc - t0) / (t1 - t0) * M);
    const top = tab[0][i], bot = tab[1][i], hw = tab[2][i], c = bot + (top - bot) * tab[3][i], e = tab[4][i], V = v - c, rv = V > 0 ? top - c : c - bot;
    const q = Math.pow(Math.pow(Math.abs(x) / hw, e) + Math.pow(Math.abs(V) / rv, e), 1 / e) || 1e-6, d = (q - 1) * Math.min(Math.hypot(x, V) / q, hw * 1.5), a = Math.abs(t - tc);
    return a > 0 ? (d > 0 ? Math.hypot(d, a) : a) : d;
  }, op, k);
}
export function cone(c0, r0, c1, r1, k, op = 1) { // nón cụt đáy phẳng (móng): c=[x,y,z], r=[rx,rz]
  apply([0, c0[0] + r0[0], c0[1], c1[1], Math.min(c0[2], c1[2]) - r0[1], Math.max(c0[2], c1[2]) + r0[1]], (x, y, z) => {
    const t = (y - c0[1]) / (c1[1] - c0[1]), u = cl(t, 0, 1), rx = r0[0] + (r1[0] - r0[0]) * u, rz = r0[1] + (r1[1] - r0[1]) * u, X = (x - c0[0] - (c1[0] - c0[0]) * u) / rx, Z0 = (z - c0[2] - (c1[2] - c0[2]) * u) / rz, Z = Z0 < 0 ? Z0 * 1.12 : Z0;
    const q = Math.hypot(X, Z), d = (q - 1) * Math.min(rx, rz) * .93, a = Math.max(c0[1] - y, y - c1[1]); return Math.max(d, a) > 0 ? Math.hypot(Math.max(d, 0), Math.max(a, 0)) : Math.max(d, a);
  }, op, k);
}
// hệ trục đầu ngựa: t dọc mặt, v lên, x ngang
export const HEAD = { o: [2.055, 1.185], a: -.40 };
const hp = (x, t, v, r) => { const c = Math.cos(HEAD.a), s = Math.sin(HEAD.a), y = HEAD.o[0] + t * s + v * c, z = HEAD.o[1] + t * c - v * s; return r === undefined ? [x, y, z] : [x, y, z, r]; };
export const EYE = { c: hp(.0715, .225, -.014), r: .0262 };

export function build() {
  // --- thân (lồng ngực, bụng thon)
  loft([0, 0], 0, [
    [-.80, 1.40, 1.20, .06, .5, 2], [-.70, 1.50, 1.13, .135, .5, 2.1], [-.58, 1.575, 1.10, .185, .55, 2.1], [-.44, 1.605, 1.075, .215, .55, 2.1], [-.30, 1.595, 1.02, .232, .52, 2.1],
    [-.14, 1.56, .95, .250, .48, 2.1], [.04, 1.545, .895, .258, .46, 2.1], [.20, 1.575, .87, .243, .45, 2.05], [.34, 1.612, .868, .215, .44, 1.95], [.50, 1.60, .885, .19, .42, 1.9], [.66, 1.52, .93, .165, .42, 1.95], [.80, 1.42, 1.0, .125, .45, 2], [.90, 1.32, 1.08, .07, .5, 2]], .05);
  // u vai (withers)
  tube([[0, 1.50, .10, .035], [0, 1.575, .24, .042], [0, 1.594, .36, .043], [0, 1.598, .47, .046], [0, 1.60, .60, .05]], .07, .75);
  // --- mông và đùi
  ell([.095, 1.42, -.44], [.135, .185, .25], .06, .12);                                // gluteus
  ell([.13, 1.30, -.55], [.105, .24, .19], .05, .05);                                   // biceps femoris trên
  tube([[.085, 1.47, -.66, .075], [.112, 1.37, -.695, .080], [.118, 1.27, -.700, .080], [.135, 1.17, -.680, .073], [.15, 1.08, -.648, .064], [.165, .95, -.60, .04]], .05, .95);   // semitendinosus: đường mông sau
  tube([[.15, 1.36, -.55, .10], [.172, 1.16, -.55, .10], [.182, 1.0, -.51, .06]], .03, .85);
  tube([[.16, 1.46, -.18, .05], [.196, 1.32, -.25, .058], [.192, 1.10, -.355, .062], [.175, 1.0, -.40, .05]], .045, .8);  // tensor fasciae latae
  ell([.16, 1.13, -.42], [.075, .17, .125], .05, -.25);                                 // tứ đầu đùi
  ell([.172, .985, -.402], [.045, .055, .04], .035);                                    // gối sau (stifle)
  // cẳng sau
  tube([[.168, 1.02, -.47, .098], [.170, .90, -.53, .078], [.170, .80, -.615, .052], [.168, .71, -.69, .037]], .035, .74);
  tube([[.183, 1.0, -.44, .05], [.187, .89, -.515, .042], [.178, .77, -.635, .022]], .02, .8);  // extensor ngoài
  tube([[.150, .97, -.53, .058], [.152, .87, -.60, .043], [.160, .775, -.70, .017], [.166, .725, -.765, .016]], .02, .75);      // bụng chân + gân Achilles
  tube([[.168, .85, -.665, .015], [.168, .715, -.785, .019]], .02);
  ell([.168, .705, -.772], [.022, .036, .026], .022, .2);                               // mấu cổ chân sau
  ell([.168, .655, -.722], [.037, .068, .046], .025, .1);
  ell([.172, .60, -.728], [.034, .05, .036], .03);
  tube([[.168, .63, -.722, .031], [.168, .55, -.737, .0265], [.167, .40, -.745, .0245], [.167, .31, -.752, .029]], .02, .95);
  tube([[.168, .69, -.776, .018], [.168, .60, -.770, .017], [.167, .42, -.776, .015], [.167, .30, -.788, .018]], .016, .9);
  ell([.167, .275, -.762], [.034, .042, .037], .025); ell([.167, .262, -.795], [.029, .031, .022], .02);
  tube([[.167, .25, -.762, .033], [.168, .175, -.735, .0275], [.169, .11, -.708, .037]], .022, 1.02);
  cone([.170, 0, -.683], [.062, .069], [.169, .088, -.710], [.046, .049], .008);
  ell([.169, .10, -.708], [.047, .016, .051], .014, .25);                               // vành móng
  // --- vai trước
  tube([[.085, 1.53, .36, .055], [.125, 1.42, .46, .082], [.150, 1.28, .60, .088], [.155, 1.18, .72, .078]], .045, .72);    // bả vai
  tube([[.138, 1.40, .345, .055], [.158, 1.25, .40, .085], [.165, 1.09, .49, .088], [.162, .985, .545, .06]], .03, .72);    // tam đầu
  tube([[.165, 1.22, .55, .06], [.178, 1.09, .575, .055], [.172, .98, .60, .045]], .03, .7);
  ell([.155, 1.155, .755], [.06, .085, .07], .035);                                    // mỏm vai
  ell([.065, 1.10, .80], [.085, .135, .105], .03, .15);                                 // ức
  tube([[.06, 1.0, .74, .075], [.10, .93, .62, .07]], .04);
  // cẳng trước
  ell([.158, .955, .515], [.03, .048, .032], .03);                                     // khuỷu
  tube([[.160, 1.0, .60, .082], [.163, .88, .605, .070], [.163, .74, .622, .050], [.163, .60, .632, .036], [.163, .53, .635, .036]], .03, .82);
  tube([[.172, .96, .645, .042], [.175, .84, .653, .038], [.168, .68, .656, .021], [.165, .58, .66, .015]], .018, .85);
  tube([[.158, .93, .555, .034], [.160, .80, .575, .030], [.162, .64, .597, .018]], .018, .85);
  ell([.163, .535, .640], [.0405, .058, .037], .022); ell([.163, .492, .640], [.036, .026, .033], .02); ell([.163, .555, .592], [.019, .031, .017], .02);
  tube([[.163, .49, .634, .029], [.163, .42, .624, .0235], [.163, .33, .609, .0235], [.163, .285, .60, .0275]], .018, .97);
  tube([[.163, .52, .598, .016], [.163, .43, .594, .015], [.163, .33, .580, .0145], [.163, .275, .562, .0175]], .016, .9);
  ell([.163, .262, .592], [.033, .038, .036], .022); ell([.163, .248, .560], [.028, .029, .021], .02);
  tube([[.163, .245, .592, .031], [.164, .17, .620, .0265], [.165, .108, .645, .037]], .022, 1.02);
  cone([.166, 0, .672], [.065, .071], [.165, .088, .643], [.048, .050], .008);
  ell([.165, .10, .645], [.049, .016, .052], .014, .25);
  // --- cổ: trục từ ngực lên gáy
  const an = Math.atan2(.56, .52); loft([1.33, .58], an, [
    [-.10, .22, -.27, .12, .4, 2], [.05, .25, -.285, .135, .4, 2], [.18, .25, -.268, .120, .4, 1.95], [.32, .222, -.238, .101, .42, 1.9], [.46, .193, -.208, .086, .44, 1.9], [.58, .170, -.186, .077, .46, 1.95], [.70, .145, -.150, .068, .46, 2.05], [.80, .11, -.10, .05, .5, 2]], .06);
  tube([[0, 1.60, .44, .032], [0, 1.698, .625, .0245], [0, 1.782, .745, .022], [0, 1.853, .848, .022], [0, 1.935, .955, .024], [0, 2.01, 1.06, .027], [0, 2.045, 1.15, .03]], .07, .75);         // gờ bờm
  tube([[.045, 1.83, 1.12, .036], [.057, 1.70, 1.02, .042], [.078, 1.52, .89, .056], [.108, 1.33, .80, .066], [.13, 1.20, .765, .06]], .06, .7);          // brachiocephalicus
  tube([[.032, 1.88, .98, .05], [.045, 1.72, .80, .062], [.068, 1.56, .62, .068], [.09, 1.46, .50, .055]], .07, .7);                       // splenius
  tube([[0, 1.77, 1.125, .032], [0, 1.555, 1.01, .040], [0, 1.33, .89, .046], [0, 1.22, .86, .05]], .045);                                       // khí quản
  ell(hp(.042, .045, -.115), [.034, .07, .05], .05);                                      // hàm sau nối cổ
  ell([.0, 2.02, 1.12], [.05, .05, .09], .05, .6);
  // --- đầu
  const L = [ // t, trên, dưới, nửa rộng, chỗ rộng, mũ
    [-.05, .03, -.13, .052, .6, 2], [.03, .044, -.20, .064, .6, 2.05], [.10, .051, -.235, .073, .62, 2.1], [.17, .049, -.245, .080, .70, 2.25], [.24, .040, -.225, .0775, .74, 2.4], [.32, .026, -.182, .0655, .68, 2.3], [.40, .014, -.148, .054, .62, 2.2], [.48, .005, -.126, .047, .58, 2.25], [.55, 0, -.119, .0455, .55, 2.35], [.60, -.008, -.119, .044, .55, 2.4], [.635, -.022, -.113, .038, .52, 2.3], [.655, -.042, -.098, .027, .5, 2.1]];
  loft(HEAD.o, HEAD.a, L, .035);
  ell(hp(.050, .135, -.115), [.033, .098, .105], .025);                         // cơ nhai (má)
  tube([hp(.068, .25, -.058, .012), hp(.057, .32, -.066, .0115), hp(.043, .40, -.072, .008)], .032);     // gờ mặt
  tube([hp(.026, .27, .010, .022), hp(.019, .40, -.006, .018), hp(.015, .53, -.018, .015)], .035);         // xương mũi
  ell(hp(.056, .212, .014), [.024, .014, .036], .03, HEAD.a);                              // cung mày
  ell(hp(.071, .145, .018), [.014, .016, .025], .035, HEAD.a, -1);                              // hõm trên mắt
  ell(EYE.c, [.0265, .0285, .037], .03, HEAD.a);                                            // ổ mắt
  ell([EYE.c[0] + .022, EYE.c[1] - .001, EYE.c[2] + .002], [.0175, .0158, .0262], .006, -.2, -1);      // khe mắt
  tube([[EYE.c[0] + .006, EYE.c[1] + .010, EYE.c[2] - .031, .0045], [EYE.c[0] + .0165, EYE.c[1] + .0185, EYE.c[2] - .009, .0055], [EYE.c[0] + .0145, EYE.c[1] + .0165, EYE.c[2] + .012, .0055], [EYE.c[0] + .004, EYE.c[1] - .002, EYE.c[2] + .034, .0045]], .013);   // mí trên
  tube([[EYE.c[0] + .006, EYE.c[1] + .007, EYE.c[2] - .031, .0035], [EYE.c[0] + .0135, EYE.c[1] - .0135, EYE.c[2] - .008, .0038], [EYE.c[0] + .011, EYE.c[1] - .0165, EYE.c[2] + .012, .0038], [EYE.c[0] + .003, EYE.c[1] - .005, EYE.c[2] + .034, .004]], .014);
  // mõm: lỗ mũi, môi, cằm
  ell(hp(.028, .570, -.048), [.022, .034, .046], .028, HEAD.a);
  tube([hp(.036, .548, -.020, .0075), hp(.0425, .582, -.018, .009), hp(.0435, .606, -.034, .0095), hp(.040, .608, -.058, .008)], .013);   // cánh mũi ngoài
  tube([hp(.050, .553, -.034, .006), hp(.050, .580, -.039, .0135), hp(.046, .596, -.054, .0098)], .008, 1, -1);          // lỗ mũi
  ell(hp(.034, .586, -.044), [.014, .012, .015], .008, 0, -1);
  ell(hp(.012, .628, -.075), [.028, .029, .025], .025);                                      // môi trên
  ell(hp(.008, .580, -.117), [.028, .021, .055], .035, HEAD.a);                            // môi dưới/cằm
  tube([hp(.0, .660, -.1035, .003), hp(.026, .640, -.102, .003), hp(.041, .59, -.0985, .0028), hp(.0455, .535, -.097, .0022)], .007, 1, -1);  // khe miệng
  tube([hp(0, .10, -.245, .020), hp(0, .22, -.235, .022), hp(0, .36, -.175, .012), hp(0, .47, -.14, .006)], .025, .9, -1);                      // lòng máng hàm
  // tai
  tube([[.044, 2.07, 1.205, .028], [.051, 2.11, 1.208, .032], [.060, 2.152, 1.207, .030], [.065, 2.19, 1.208, .019], [.0625, 2.224, 1.219, .003]], .018, .85);
  tube([[.058, 2.10, 1.231, .014], [.068, 2.145, 1.231, .021], [.073, 2.185, 1.227, .0135], [.068, 2.213, 1.229, .0025]], .006, .85, -1);
  // cuống đuôi
  tube([[0, 1.55, -.60, .055], [0, 1.545, -.70, .045], [0, 1.52, -.80, .035], [0, 1.50, -.90, .022]], .04);
  // khe giữa hai mông
  tube([[0, 1.42, -.86, .012], [0, 1.25, -.86, .018], [0, 1.08, -.80, .02]], .04, 1, -1);
  // làm mượt nhẹ
  const G = F.slice(); for (let c = 1; c < nz - 1; c++) for (let b = 1; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) { const q = at(a, b, c), l = a ? F[q - 1] : F[q]; if (Math.abs(F[q]) < .03) G[q] = F[q] * .4 + .1 * (l + F[q + 1] + F[q - nx] + F[q + nx] + F[q - nx * ny] + F[q + nx * ny]); }
  F.set(G);
  return mesh();
}
export function sample(x, y, z) {
  const u = cl((Math.abs(x) - BX[0]) / H, 0, nx - 1.01), v = cl((y - BY[0]) / H, 0, ny - 1.01), w = cl((z - BZ[0]) / H, 0, nz - 1.01), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k;
  const f = (di, dj, dk) => F[at(i + di, j + dj, k + dk)], l = (p, q, t) => p + (q - p) * t;
  return l(l(l(f(0, 0, 0), f(1, 0, 0), a), l(f(0, 1, 0), f(1, 1, 0), a), b), l(l(f(0, 0, 1), f(1, 0, 1), a), l(f(0, 1, 1), f(1, 1, 1), a), b), c);
}
export function grad(x, y, z, e = H * 1.2) { const g = [sample(x + e, y, z) - sample(x - e, y, z), sample(x, y + e, z) - sample(x, y - e, z), sample(x, y, z + e) - sample(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map((v) => v / l); }
export function ao(p, n) { let o = 0, w = 0; for (const h of [.015, .035, .07, .13]) { const d = sample(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h); o += cl(d / h, 0, 1); w++; } return o / w; }

function mesh() { // surface nets trên nửa x>=0; ô i=0 nằm đúng mặt đối xứng
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const v = [];
    for (let c = 0; c < 8; c++) v.push(F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]);
    if (v.every((q) => q > 0) || v.every((q) => q <= 0)) continue;
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) if (!(a & d)) { const p = v[a], q = v[a | d]; if ((p > 0) !== (q > 0)) { const t = p / (p - q); sx += (a & 1) + (d === 1 ? t : 0); sy += (a >> 1 & 1) + (d === 2 ? t : 0); sz += (a >> 2) + (d === 4 ? t : 0); n++; } }
    id[at(i, j, k)] = P.length / 3; P.push(i === 0 ? 0 : BX[0] + (i + sx / n) * H, BY[0] + (j + sy / n) * H, BZ[0] + (k + sz / n) * H);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) T.push(a, b, c, a, c, d); else T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s = F[at(i, j, k)] <= 0; 
    if (s !== (F[at(i + 1, j, k)] <= 0)) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (i > 0) { if (s !== (F[at(i, j + 1, k)] <= 0)) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
      if (s !== (F[at(i, j, k + 1)] <= 0)) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  }
  return keepBig(new Float64Array(P), T);
}
function keepBig(P, T) { // bỏ mảnh rời
  const n = P.length / 3, par = Int32Array.from({ length: n }, (_, i) => i), fd = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < T.length; i += 3) { par[fd(T[i])] = fd(T[i + 1]); par[fd(T[i])] = fd(T[i + 2]); }
  const cnt = new Map(); for (let i = 0; i < n; i++) cnt.set(fd(i), (cnt.get(fd(i)) || 0) + 1); const big = [...cnt].sort((a, b) => b[1] - a[1])[0][0]; return { P, T: T.filter((_, i) => fd(T[i - i % 3]) === big) };
}

// --- giảm mặt QEM, giữ mặt đối xứng x=0. wt(p) = trọng số chi tiết
export function decimate({ P: P0, T: T0 }, target, wt = () => 1) {
  const n = P0.length / 3, P = P0.slice(), T = Int32Array.from(T0), nt = T.length / 3, Q = new Float64Array(n * 10), alive = new Uint8Array(nt).fill(1), ver = new Int32Array(n), vt = Array.from({ length: n }, () => []);
  const add = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  const nrm = (a, b, c, o) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return Math.hypot(o[0], o[1], o[2]); };
  const N = [0, 0, 0], bd = new Uint8Array(n); for (let i = 0; i < n; i++) bd[i] = P[i * 3] === 0 ? 1 : 0;
  for (let t = 0; t < nt; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; vt[a].push(t); vt[b].push(t); vt[c].push(t); const l = nrm(a, b, c, N) || 1e-12, x = N[0] / l, y = N[1] / l, z = N[2] / l, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), w = l * wt(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]); for (const v of [a, b, c]) add(v, x, y, z, d, w); }
  const cost = (q, x, y, z) => Q0[q] * x * x + 2 * Q0[q + 1] * x * y + 2 * Q0[q + 2] * x * z + 2 * Q0[q + 3] * x + Q0[q + 4] * y * y + 2 * Q0[q + 5] * y * z + 2 * Q0[q + 6] * y + Q0[q + 7] * z * z + 2 * Q0[q + 8] * z + Q0[q + 9], Q0 = new Float64Array(10);
  const hk = [], ha = [], hb = [], hv = [], hw = []; // heap nhị phân
  const swap = (i, j) => { for (const h of [hk, ha, hb, hv, hw]) { const t = h[i]; h[i] = h[j]; h[j] = t; } };
  const push = (k, a, b) => { let i = hk.length; hk.push(k); ha.push(a); hb.push(b); hv.push(ver[a]); hw.push(ver[b]); while (i) { const p = (i - 1) >> 1; if (hk[p] <= hk[i]) break; swap(i, p); i = p; } };
  const pop = () => { const r = [ha[0], hb[0], hv[0], hw[0]], l = hk.length - 1; swap(0, l); for (const h of [hk, ha, hb, hv, hw]) h.pop(); let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < l && hk[a] < hk[m]) m = a; if (b < l && hk[b] < hk[m]) m = b; if (m === i) break; swap(i, m); i = m; } return r; };
  const best = (a, b) => { for (let k = 0; k < 10; k++) Q0[k] = Q[a * 10 + k] + Q[b * 10 + k]; const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], B = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]; let c = bd[a] && !bd[b] ? [A] : bd[b] && !bd[a] ? [B] : [A, B, M];
    if (!(bd[a] || bd[b])) { const [q0, q1, q2, q3, q4, q5, q6, q7, q8] = Q0, d = q0 * (q4 * q7 - q5 * q5) - q1 * (q1 * q7 - q5 * q2) + q2 * (q1 * q5 - q4 * q2); if (Math.abs(d) > 1e-18) { const x = -(q3 * (q4 * q7 - q5 * q5) - q1 * (q6 * q7 - q5 * q8) + q2 * (q6 * q5 - q4 * q8)) / d, y = -(q0 * (q6 * q7 - q8 * q5) - q3 * (q1 * q7 - q5 * q2) + q2 * (q1 * q8 - q6 * q2)) / d, z = -(q0 * (q4 * q8 - q5 * q6) - q1 * (q1 * q8 - q6 * q2) + q3 * (q1 * q5 - q4 * q2)) / d; if (Math.hypot(x - M[0], y - M[1], z - M[2]) < 2 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) && x > 0) c.push([x, y, z]); } }
    let bk = Infinity, bp = c[0]; const l2 = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2; for (const p of c) { const k = Math.max(0, cost(0, ...p)); if (k < bk) { bk = k; bp = p; } } return [bk + 2e-7 * l2 * l2 * 40, bp]; };
  const seen = new Set(); for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const a = T[t * 3 + e], b = T[t * 3 + (e + 1) % 3], lo = Math.min(a, b), hi = Math.max(a, b), key = lo * n + hi; if (!seen.has(key)) { seen.add(key); push(best(lo, hi)[0], lo, hi); } } seen.clear();
  let left = nt; const N2 = [0, 0, 0];
  while (left > target && hk.length) {
    const [a, b, va, vb] = pop(); if (va !== ver[a] || vb !== ver[b] || a === b) continue; const [, p] = best(a, b);
    // liên kết: đúng 2 đỉnh chung (1 ở biên)
    const nb = (v) => { const s = new Set(); for (const t of vt[v]) if (alive[t]) { s.add(T[t * 3]); s.add(T[t * 3 + 1]); s.add(T[t * 3 + 2]); } s.delete(v); return s; }; const na = nb(a), nbb = nb(b); if (!na.has(b)) continue; let com = 0; for (const v of na) if (nbb.has(v)) com++; if (com > 2) continue; if (bd[a] && bd[b] && com > 1) continue;
    const sa = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], sb = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]]; let ok = true;
    const chk = (v, o) => { for (const t of vt[v]) if (alive[t] && !(T[t * 3] === o || T[t * 3 + 1] === o || T[t * 3 + 2] === o)) { const i = T[t * 3], j = T[t * 3 + 1], k = T[t * 3 + 2]; const l1 = nrm(i, j, k, N), sv = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; P.set(p, v * 3); const l2 = nrm(i, j, k, N2); let mx = 0; for (const [x, y] of [[i, j], [j, k], [k, i]]) mx = Math.max(mx, (P[x * 3] - P[y * 3]) ** 2 + (P[x * 3 + 1] - P[y * 3 + 1]) ** 2 + (P[x * 3 + 2] - P[y * 3 + 2]) ** 2); P.set(sv, v * 3); if (N[0] * N2[0] + N[1] * N2[1] + N[2] * N2[2] < .35 * l1 * l2 || l2 < .08 * mx) return false; } return true; };
    ok = chk(a, b) && chk(b, a); if (!ok) { continue; }
    P.set(p, a * 3); for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k]; bd[a] |= bd[b]; ver[a]++; ver[b] = -1;
    for (const t of vt[b]) if (alive[t]) { for (let e = 0; e < 3; e++) if (T[t * 3 + e] === b) T[t * 3 + e] = a; if (T[t * 3] === T[t * 3 + 1] || T[t * 3 + 1] === T[t * 3 + 2] || T[t * 3] === T[t * 3 + 2]) { alive[t] = 0; left--; } else vt[a].push(t); }
    vt[a] = [...new Set(vt[a].filter((t) => alive[t]))]; vt[b] = [];
    for (const v of nb(a)) push(best(a, v)[0], a, v);
  }
  const map = new Map(), oP = [], oT = []; for (let t = 0; t < nt; t++) if (alive[t]) for (let e = 0; e < 3; e++) { const v = T[t * 3 + e]; if (!map.has(v)) { map.set(v, oP.length / 3); oP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } oT.push(map.get(v)); }
  return { P: new Float64Array(oP), T: oT };
}
