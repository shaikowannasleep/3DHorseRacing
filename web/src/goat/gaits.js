// Nước chạy của dê, sinh bằng công thức rồi ghi thành clip cùng khuôn với clip gốc nên phần trộn, khoá móng và âm thanh dùng y như cũ.
// Dê đi bốn nhịp chân cùng bên, kiệu chéo chân bước ngắn, còn khi phi thì bật nhảy: hai chân sau đạp gần như cùng lúc, lưng duỗi, hai chân trước chạm gần như cùng lúc, lưng cong thu cả bốn chân.
const TAU = Math.PI * 2, { sin, cos, atan2, hypot, acos } = Math, cl = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = (x) => x - Math.floor(x + .5), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** Pha giữa lúc chống của [sau trái, sau phải, trước trái, trước phải], tính theo nhịp của nước phi. */
const BOUND = [.600, .655, .060, .125];
/** hw: nửa thời gian chống đất, A: nửa quãng chân quét (m), up: độ co chân [sau, trước], hop: độ nhún, rock: bập bênh, arch: cong lưng, neck: cổ hạ, face: mặt chúc */
export const GOAT_GAITS = {
  walk: { pm: [.60, .10, .85, .35], hw: .31, A: [.36, .34], up: [.13, .15], hop: .012, beat: 2, rock: .012, arch: .02, roll: .030, neck: .10, nod: .05, low: .015 },
  trot: { pm: [.60, .10, .10, .60], hw: .20, A: [.42, .40], up: [.20, .23], hop: .040, beat: 2, rock: 0, arch: .02, roll: .018, neck: -.02, nod: .02, low: .03 },
  canter: { pm: BOUND, hw: .155, A: [.44, .40], up: [.30, .34], hop: .045, beat: 1, rock: .075, arch: .16, roll: 0, neck: .02, nod: .04, low: -.005 },
  gallop: { pm: BOUND, hw: .115, A: [.54, .48], up: [.34, .40], hop: .052, beat: 1, rock: .080, arch: .24, roll: 0, neck: .14, nod: .05, low: .005 },
  gallopHarsh: { pm: BOUND, hw: .105, A: [.60, .54], up: [.36, .42], hop: .054, beat: 1, rock: .085, arch: .28, roll: 0, neck: .24, nod: .05, low: .015 },
};
/** số khung mỗi sải */
const F = 48;
/** K: { NB, ix, PAR, begin, sample, fk, spinX, spinZ, SUB, H, idle: clip đứng gốc } của horse.js; trả về các clip {n, dur, d}. */
export function bakeGaits(K, dur) {
  const { NB, ix, PAR, begin, sample, fk, spinX, spinZ, SUB, H, idle } = K, { M, dl, L } = H, Y = (b) => M[b * 12 + 7], Z = (b) => M[b * 12 + 11], shift = (r, dy, dz) => { for (const b of SUB[r]) { M[b * 12 + 7] += dy; M[b * 12 + 11] += dz; } };
  const pose0 = () => { begin(H); sample(H, 'idle', 0, 1); fk(H); };
  const legs = ['Rear_L', 'Rear_R', 'Front_L', 'Front_R'].map((n) => { const [e, s] = n.split('_'), g = (x) => ix[x + s]; return e === 'Rear' ? { J: [g('Rear_UpperThigh'), g('Rear_LowerThigh'), g('Rear_Shin'), g('Rear_Calf'), g('Rear_Hoof')] } : { fore: 1, J: [g('Shoulder'), g('Front_UpperLeg'), g('Front_Shin'), g('Front_Calf'), g('Front_Hoof')] }; });
  pose0(); for (const l of legs) { l.P = l.J.map((b) => [Y(b), Z(b)]); }
  // móng nghỉ: hai chân sau và hai chân trước lấy cùng một chỗ để dáng cân
  for (const [a, b] of [[0, 1], [2, 3]]) { const z = (legs[a].P[4][1] + legs[b].P[4][1]) / 2; legs[a].z = legs[b].z = z; }
  legs[0].z = legs[1].z = legs[0].z + .06;
  /** Đưa móng chân l tới độ cao ty và vị trí dọc tz của cổ chân, cổ chân và móng nghiêng ph. */
  const step = (l, hy, hz, ph) => {
    const { P } = l, [J0, J1, J2, J3, J4] = l.J;
    const c = cos(ph), n = sin(ph), Ry = (a, b) => [c * a - n * b, n * a + c * b], o = Ry(P[3][0] - P[4][0], P[3][1] - P[4][1]), ty = hy + o[0], tz = hz + o[1];
    if (l.fore) { // bả vai đưa theo chân, rồi khuỷu và gối gập về trước
      const th = turn(P[3][0] - P[0][0], P[3][1] - P[0][1], ty - Y(J0), tz - Z(J0)); spinX(H, J0, th * .50 + -.25 * Math.max(0, hy - P[4][0] - .05));
      const ay = Y(J1), az = Z(J1), d1 = hypot(Y(J2) - ay, Z(J2) - az), d2 = hypot(Y(J3) - Y(J2), Z(J3) - Z(J2)); let vy = ty - ay, vz = tz - az, D = hypot(vy, vz); const m = cl(D, Math.abs(d1 - d2) + .05, (d1 + d2) * .9985); vy *= m / D; vz *= m / D; D = m;
      const e = acos(cl((d1 * d1 + D * D - d2 * d2) / (2 * d1 * D), -1, 1)), t = atan2(vz, vy) - e; // gối nằm phía trước đường khuỷu, cổ chân
      spinX(H, J1, turn(Y(J2) - ay, Z(J2) - az, cos(t), sin(t))); spinX(H, J2, turn(Y(J3) - Y(J2), Z(J3) - Z(J2), ay + vy - Y(J2), az + vz - Z(J2)));
    } else { // đùi, gối sau và khuỷu chân sau co duỗi cùng nhau
      const by = Y(J0), bz = Z(J0), a1 = [Y(J1) - by, Z(J1) - bz], a2 = [Y(J2) - Y(J1), Z(J2) - Z(J1)], a3 = [Y(J3) - Y(J2), Z(J3) - Z(J2)], G = 1.12, r = (v, a) => [cos(a) * v[0] - sin(a) * v[1], sin(a) * v[0] + cos(a) * v[1]], end = (f) => { const b = r(a2, f), e = r(a3, f - G * f); return [a1[0] + b[0] + e[0], a1[1] + b[1] + e[1]]; }, D = hypot(ty - by, tz - bz);
      let lo = -.62, hi = 1.5; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, e = end(m); if (hypot(e[0], e[1]) > D) lo = m; else hi = m; } const fl = (lo + hi) / 2, e = end(fl); spinX(H, J1, fl); spinX(H, J2, -G * fl); spinX(H, J0, turn(e[0], e[1], ty - by, tz - bz)); }
    const b0 = turn(P[4][0] - P[3][0], P[4][1] - P[3][1], Y(J4) - Y(J3), Z(J4) - Z(J3)); spinX(H, J3, ph - b0);
  };
  const base = ix.Root_Motion, chest = ix.Root_Origin, hip = ix.Back_Back, mid = ix.BackMiddle, out = {};
  /** ma trận trở lại vị trí, góc xoay tại chỗ của từng xương */
  const store = (d, f) => {
    for (let b = 0; b < NB; b++) { const o = (f * NB + b) * 10, m = b * 12, pr = PAR[b] * 12, R = [0, 1, 2].map((c) => { const l = hypot(M[m + c], M[m + 4 + c], M[m + 8 + c]) || 1; return [M[m + c] / l, M[m + 4 + c] / l, M[m + 8 + c] / l]; }); let t = [M[m + 3], M[m + 7], M[m + 11]], C = R;
      if (pr >= 0) { const Q = [0, 1, 2].map((c) => { const l = hypot(M[pr + c], M[pr + 4 + c], M[pr + 8 + c]) || 1; return [M[pr + c] / l, M[pr + 4 + c] / l, M[pr + 8 + c] / l, l]; }), dot = (a, v) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2], v = [t[0] - M[pr + 3], t[1] - M[pr + 7], t[2] - M[pr + 11]]; t = Q.map((a) => dot(a, v) / a[3]); C = R.map((c) => Q.map((a) => dot(a, c))); }
      const [[a, dd, gg], [bb, e, h], [cc, ff, i]] = C, tr = a + e + i; let x, y, z, w; if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (h - ff) / s; y = (cc - gg) / s; z = (dd - bb) / s; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; w = (h - ff) / s; x = s / 4; y = (bb + dd) / s; z = (cc + gg) / s; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; w = (cc - gg) / s; x = (bb + dd) / s; y = s / 4; z = (ff + h) / s; } else { const s = Math.sqrt(1 + i - a - e) * 2; w = (dd - bb) / s; x = (cc + gg) / s; y = (ff + h) / s; z = s / 4; }
      const q = o - NB * 10; if (f && d[q + 3] * x + d[q + 4] * y + d[q + 5] * z + d[q + 6] * w < 0) { x = -x; y = -y; z = -z; w = -w; }   // cùng dấu với khung trước để nội suy không lật vòng
      d.set([t[0] - dl[b * 3], t[1] - dl[b * 3 + 1], t[2] - dl[b * 3 + 2], x, y, z, w, L[b * 10 + 7], L[b * 10 + 8], L[b * 10 + 9]], o); }
  };
  /** góc xoay đưa véc-tơ a thành b, dương là đưa chân ra sau */
  const turn = (ay, az, by, bz) => wrap((atan2(bz, by) - atan2(az, ay)) / TAU) * TAU;
  for (const [name, q] of Object.entries(GOAT_GAITS)) {
    const d = new Float32Array(F * NB * 10);
    for (let f = 0; f < F; f++) {
      const p = f / (F - 1); pose0(); const bound = q.beat === 1, hS = (q.pm[0] + q.pm[1]) / 2, fS = bound ? 1 + (q.pm[2] + q.pm[3]) / 2 : 0, gather = bound ? (fS - 1 + hS) / 2 : 0;
      // thân: bập bênh quanh giữa mình, nhún theo từng lúc cả bốn chân rời đất, lưng cong rồi duỗi
      const g = bound ? cos(TAU * (p - gather)) : 0, rock = bound ? cos(TAU * (p - fS)) : cos(TAU * 2 * (p - .1)), hop = bound ? cos(TAU * 2 * (p - gather)) : cos(TAU * 2 * (p - q.pm[0] - (name === 'walk' ? 0 : .25))), a = q.arch;
      spinX(H, base, q.rock * rock, 1.15, -.05); shift(base, q.hop * hop - q.low, 0);
      if (bound) { spinX(H, hip, -a * (g > 0 ? g : g * .5), 1.42, -.12); spinX(H, chest, a * .42 * g, 1.42, .10); shift(mid, .16 * a * g, 0); shift(hip, .06 * a * g, .10 * a * g); } if (q.roll) { spinZ(H, hip, q.roll * sin(TAU * (p - q.pm[0]))); spinZ(H, chest, -q.roll * .6 * sin(TAU * (p - q.pm[0]))); }
      // cổ bù lại nhịp bập bênh để đầu gần như đứng yên
      const cp = q.rock * rock + a * .42 * g, nod = q.nod * (bound ? cos(TAU * (p - fS + .05)) : cos(TAU * 2 * (p - .2))); spinX(H, ix.Neck_Back, q.neck - cp * .55 + nod * .6); spinX(H, ix.Neck_Upper, -cp * .25 + nod * .3); spinX(H, ix.Head, -q.neck * .55 - nod * .9 - cp * .15);
      legs.forEach((l, k) => {
        const P = l.P, A = q.A[l.fore ? 1 : 0], up = q.up[l.fore ? 1 : 0], u = wrap(p - q.pm[k]); let z, y = 0, ph;
        if (Math.abs(u) <= q.hw) { const s = u / q.hw; z = -A * s; ph = -.10 * (1 - s * s) + .55 * sm(.55, 1, s) - .05 * sm(-.6, -1, s); y = .055 * sm(.55, 1, s); }
        else { const s = (u > 0 ? u - q.hw : u + 1 - q.hw) / (1 - 2 * q.hw), s2 = s * s, s3 = s2 * s, v = -(l.fore ? .9 : 1.5) * A * (bound ? 1 : .6); z = (2 * s3 - 3 * s2 + 1) * -A + (s3 - 2 * s2 + s) * v + (3 * s2 - 2 * s3) * A + (s3 - s2) * v * .6;
          const w = l.fore ? sin(Math.PI * Math.pow(s, .85)) : sin(Math.PI * Math.pow(s, .95)); y = .055 * (1 - sm(0, .25, s)) + up * Math.pow(Math.max(0, w), 1.15); ph = mix(.55, -.05, sm(.45, .95, s)) + (l.fore ? 1.15 : .75) * Math.pow(sin(Math.PI * Math.pow(s, .8)), 1.3) * Math.min(1, up * 4); }
        step(l, P[4][0] + y, l.z + z, ph);
      });
      store(d, f);
    }
    out[name] = { n: F, dur: dur[name], d };
  }
  // đứng: chân sau thu về dưới mông, chân trước thẳng dưới vai, thay cho thế đứng choãi của ngựa
  { const n = idle.n, d = new Float32Array(n * NB * 10); for (let f = 0; f < n; f++) { begin(H); sample(H, 'idle', f / (n - 1), 1); fk(H); const at = legs.map((l) => [Y(l.J[4]), Z(l.J[4])]); legs.forEach((l, k) => step(l, legs[k].P[4][0], at[k][1] + (l.fore ? -.05 : .11), 0)); store(d, f); } out.idle = { n, dur: idle.dur, d }; }
  return out;
}
