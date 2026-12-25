// Âm thanh VÓ BÃO: mọi mẫu tiếng được tổng hợp bằng JS (Bank), dùng chung cho lúc chơi (AudioContext) và nhạc phim intro (OfflineAudioContext).
import { onBridge } from './course.js';
import { HOOF_PHASES } from './sim.js';
import { strideLen } from './horse.js';
const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, semi = (n) => 2 ** (n / 12);
const rngOf = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ================= DSP ================= */
const coef = (type, f, q, sr, dB = 0) => {
  const w = TAU * Math.min(f, sr * .47) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (dB / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; } return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
};
const filt = (x, type, f, q, sr, dB) => { const [b0, b1, b2, a1, a2] = coef(type, f, q, sr, dB); let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; } return x; };
/** lọc cộng hưởng có tần số thay đổi (SVF); mode 0 lp, 1 bp */
const sweep = (x, fn, q, sr, mode) => { let lo = 0, bd = 0, f = 0; for (let i = 0; i < x.length; i++) { if (!(i & 31)) f = 2 * Math.sin(Math.PI * Math.min(fn(i / sr), sr * .16) / sr); lo += f * bd; const hi = x[i] - lo - bd / q; bd += f * hi; x[i] = mode ? bd / q : lo; } return x; };
const norm = (x, p = 1) => { let m = 1e-9; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); m = p / m; for (let i = 0; i < x.length; i++) x[i] *= m; return x; };
const white = (n, r) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; };
const pink = (n, r) => { const x = new Float32Array(n); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; x[i] = (a + b + c + w * .1848) * .2; } return x; };
const brown = (n, r) => { const x = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { a = a * .996 + (r() * 2 - 1) * .08; x[i] = a; } return x; };
const env = (x, fn, sr) => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / sr); return x; };
const add = (x, y, g = 1, at = 0) => { for (let i = 0; i < y.length && i + at < x.length; i++) x[i + at] += y[i] * g; return x; };
const tail = (x, sr, s = .02) => { const n = Math.min(x.length, s * sr | 0); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; };
/** gập đuôi vào đầu để lặp liền mạch */
const seam = (x, n) => { const L = x.length - n, y = x.slice(0, L); for (let i = 0; i < n; i++) { const u = i / n; y[i] = x[i] * Math.sqrt(u) + x[L + i] * Math.sqrt(1 - u); } return y; };
/** một dàn nhiều nguồn răng cưa chống gập phổ, mỗi nguồn lệch cao độ và rung riêng */
const ensemble = (n, f0, voices, cents, vib, sr, r, saw = 1) => {
  const x = new Float32Array(n);
  for (let v = 0; v < voices; v++) {
    const det = semi((r() * 2 - 1) * cents / 100), vr = 4.6 + r() * 1.5, va = vib * (.6 + r() * .8), vp = r() * TAU, dr = .12 + r() * .25, dp = r() * TAU; let p = r();
    for (let i = 0; i < n; i++) {
      const t = i / sr, d = f0 * det * (1 + va * Math.sin(TAU * vr * t + vp) + .0014 * Math.sin(TAU * dr * t + dp)) / sr; p += d; if (p >= 1) p -= 1;
      let y = 2 * p - 1; if (p < d) { const u = p / d; y -= u + u - u * u - 1; } else if (p > 1 - d) { const u = (p - 1) / d; y -= u * u + u + u + 1; } x[i] += y * saw;
    }
  } return x;
};

/** Tất cả mẫu tiếng: {tên: Float32Array}. Tất định theo seed. */
function* synth(sr) {
  const r = rngOf(20251), N = (s) => Math.round(s * sr), B = {};
  const thunder = (len, dist) => { // dist 0 gần … 1 xa
    const x = new Float32Array(N(len));
    if (dist < .5) for (let k = 0, t = 0; k < 9; k++) { const b = env(white(N(.16), r), (q) => Math.exp(-q / (.012 + r() * .0004 + k * .004)), sr); filt(b, 'hp', 260, .7, sr); filt(b, 'lp', 7200 - 4800 * dist, .7, sr); add(x, b, (.9 - k * .07) * (.6 + r() * .4) * (1 - dist), N(t)); t += .012 + r() * .055; }
    const low = brown(N(len), r), mid = pink(N(len), r); const pk = []; for (let k = 0; k < 11; k++) pk.push([.05 + dist * .5 + Math.pow(r(), 1.2) * len * .62, .12 + r() * .5, .35 + r() * .65]);
    const e = (t) => { let v = .16; for (const [c, w, a] of pk) { const u = (t - c) / w; v += a * (u < 0 ? Math.exp(-u * u * 9) : Math.exp(-u * 1.1)); } return v * Math.min(1, t / (.02 + dist * .5)) * Math.exp(-t / (len * .36)); };
    env(low, e, sr); env(mid, e, sr); sweep(mid, (t) => 180 + 2200 * (1 - dist * .8) * Math.exp(-t / (.7 + dist)), .8, sr, 0); filt(low, 'hp', 27, .7, sr); add(x, norm(low), .85); add(x, norm(mid), .55 - dist * .25); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 1.5); return tail(norm(x), sr, .8); };
  // vó trên đất ẩm: thịch trầm + thân vó + đất văng
  for (let k = 0; k < 5; k++) {
    const n = N(.3), x = new Float32Array(n), f = 58 + k * 5 + r() * 4; let p = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; p += (f + 74 * Math.exp(-t / .013)) / sr; x[i] = Math.sin(TAU * p) * Math.exp(-t / .05) * Math.min(1, t / .0012) * .72; }
    add(x, filt(env(white(N(.05), r), (t) => Math.exp(-t / .007), sr), 'lp', 1150 + r() * 500, .9, sr), .75); add(x, filt(env(white(N(.04), r), (t) => Math.exp(-t / .006), sr), 'bp', 330 + r() * 90, 2.4, sr), 1.5, N(.013 + r() * .006));
    const dirt = white(N(.24), r); let g = 0; for (let i = 0; i < dirt.length; i++) { if (r() < .012) g = .3 + r(); g *= .986; dirt[i] *= g; } filt(dirt, 'bp', 1900 + r() * 700, .8, sr); env(dirt, (t) => Math.min(1, t / .01) * Math.exp(-t / .06), sr); add(x, norm(dirt), .42, N(.008)); B['hoof' + k] = tail(norm(x), sr);
  }
  for (let k = 0; k < 3; k++) { const n = N(.42), x = new Float32Array(n), m = [[142, .09, 1], [233, .07, .7], [391, .05, .55], [688, .03, .4], [1130, .016, .25]]; for (const [f, d, a] of m) { const ff = f * (1 + (r() - .5) * .14), ph = r(); for (let i = 0; i < n; i++) x[i] += a * Math.sin(TAU * (ff * i / sr) + ph) * Math.exp(-i / sr / d); } add(x, filt(env(white(N(.03), r), (t) => Math.exp(-t / .004), sr), 'lp', 2600, .7, sr), 1.1); B['wood' + k] = tail(norm(x), sr); }
  { const x = filt(white(N(.45), r), 'bp', 2300, .6, sr); let g = 0; for (let i = 0; i < x.length; i++) { if (r() < .004) g = .5 + r(); g *= .994; x[i] *= (.35 + g) * Math.min(1, i / sr / .012) * Math.exp(-i / sr / .1); } add(x, filt(env(white(N(.2), r), (t) => Math.exp(-t / .05), sr), 'lp', 420, 1, sr), 1.4); B.splash = tail(norm(x), sr); }
  yield B;
  // trống
  const drum = (len, f0, drop, dec, nz, nf, drive) => { const n = N(len), x = new Float32Array(n), M = [[1, 1, 1], [1.594, .5, .62], [2.136, .34, .45], [2.296, .2, .4], [2.653, .16, .32], [3.156, .1, .24]]; for (const [m, a, d] of M) { let p = r() * .1; for (let i = 0; i < n; i++) { const t = i / sr; p += f0 * m * (1 + drop * Math.exp(-t / .035)) / sr; x[i] += a * Math.sin(TAU * p) * Math.exp(-t / (dec * d)) * Math.min(1, t / .0015); } } add(x, filt(env(white(N(.09), r), (t) => Math.exp(-t / .011), sr), 'lp', nf, .8, sr), nz); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * drive); return tail(norm(x), sr, .1); };
  B.taiko = drum(1.9, 64, .5, .48, 1.5, 1500, 1.3); B.taiko2 = drum(1.2, 96, .4, .3, 1.2, 2100, 1.2); B.shime = drum(.4, 236, .14, .07, 1.1, 4600, 1); B.rim = drum(.16, 640, .05, .022, .8, 5200, 1);
  { const n = N(3.4), x = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += (33 + 46 * Math.exp(-t / .16)) / sr; x[i] = Math.tanh(1.7 * Math.sin(TAU * p)) * Math.exp(-t / .85) * Math.min(1, t / .003); } const q = sweep(brown(N(2.4), r), (t) => 90 + 1400 * Math.exp(-t / .1), .8, sr, 0); env(q, (t) => Math.exp(-t / .5), sr); add(x, norm(q), .6); B.boom = tail(norm(x), sr, .3); }
  { const n = N(.62), x = new Float32Array(n); for (const [at, f, a] of [[0, 58, 1], [.2, 72, .72]]) { let p = 0; for (let i = 0; i < N(.34); i++) { const t = i / sr; p += (f * .62 + f * Math.exp(-t / .03)) / sr; x[i + N(at)] += a * Math.sin(TAU * p) * Math.exp(-t / .07) * Math.min(1, t / .004); } } add(x, filt(brown(n, r), 'lp', 160, .7, sr), .03); B.heart = tail(norm(x), sr, .05); }
  yield B;
  // đàn dây, kèn, giọng, đàn bầu
  const body = (x) => filt(filt(filt(x, 'pk', 240, 1.2, sr, 5), 'pk', 480, 1.4, sr, 3), 'pk', 1150, 1.6, sr, 3);
  { const n = N(.62), x = ensemble(n, 73.42, 9, 11, .0008, sr, r); sweep(x, (t) => 700 + 4200 * Math.exp(-t / .08), .75, sr, 0); add(x, filt(env(pink(N(.12), r), (t) => Math.exp(-t / .02), sr), 'bp', 1500, .7, sr), 1.6); env(x, (t) => Math.min(1, t / .007) * Math.exp(-t / .13), sr); B.stac = tail(norm(body(x)), sr, .08); }
  yield B;
  const pad = (f, v, lp) => { const x = ensemble(N(6.8), f, v, 14, .0028, sr, r), z = pink(N(6.8), r); filt(z, 'bp', 2100, .5, sr); add(x, z, .5); filt(filt(x, 'lp', lp, .6, sr), 'hp', f * .6, .7, sr); env(x, (t) => .86 + .14 * Math.sin(TAU * t / 3.2 + 1), sr); return norm(seam(body(x), N(.8))); };
  B.padL = pad(73.42, 9, 1300); yield B; B.padH = pad(220, 12, 3600); yield B;
  { const n = N(4.4), x = new Float32Array(n); for (let v = 0; v < 4; v++) { const det = semi((r() - .5) * .14), on = r() * .03, vp = r() * TAU; let p = r(); for (let i = 0; i < n; i++) { const t = i / sr - on; if (t < 0) continue; const e = Math.min(1, t / .1) * (.82 + .18 * Math.min(1, t / 1.2)), br = .3 + .5 * e * (1 - .28 * Math.min(1, t / .5)); p += 146.83 * det * (1 - .018 * Math.exp(-t / .03) + .0022 * Math.sin(TAU * 5.1 * t + vp) * Math.min(1, t / .9)) / sr; const w = TAU * p; let y = 0, a = 1; for (let h = 1; h <= 9; h++) { y += a * Math.sin(w * h); a *= br * (h === 1 ? 1.5 : 1.06); } x[i] += y * e; } } filt(filt(x, 'pk', 420, 1, sr, 4), 'lp', 2600, .6, sr); B.horn = tail(norm(x), sr, .5); }
  yield B;
  { const n = N(5.8), x = ensemble(n, 293.66, 9, 16, .006, sr, r), o = new Float32Array(n); for (const [f, q, g] of [[560, 5, 1], [930, 6, .55], [2650, 8, .16], [3300, 8, .08]]) add(o, filt(x.slice(), 'bp', f, q, sr), g); const z = filt(pink(n, r), 'bp', 1800, .8, sr); add(o, z, .12); B.choir = norm(seam(o, N(.8))); }
  yield B;
  { const n = N(3.6), x = new Float32Array(n); const A = [1, .62, .3, .22, .1, .08, .05, .03, .02]; for (let h = 1; h <= 9; h++) { const f = 293.66 * h * Math.sqrt(1 + .00006 * h * h), d = 1.25 / (1 + .32 * (h - 1)); for (let i = 0; i < n; i++) { const t = i / sr; x[i] += A[h - 1] * Math.sin(TAU * f * t) * Math.exp(-t / d) * Math.min(1, t / .0025); } } add(x, filt(env(white(N(.02), r), (t) => Math.exp(-t / .003), sr), 'bp', 2400, 1, sr), .5); B.dan = tail(norm(x), sr, .4); }
  { const n = N(5.5), x = new Float32Array(n); for (const [m, a, d] of [[.5, .7, 3.2], [1, 1, 2.1], [1.19, .55, 1.6], [1.5, .3, 1.2], [2, .5, 1.1], [2.52, .28, .7], [2.66, .2, .6], [3.01, .2, .45], [4.1, .14, .3], [5.4, .09, .18]]) for (let j = 0; j < 2; j++) { const f = 196 * m * (1 + j * .0022), ph = r(); for (let i = 0; i < n; i++) { const t = i / sr; x[i] += a * .5 * Math.sin(TAU * f * t + ph) * Math.exp(-t / d) * Math.min(1, t / .001); } } add(x, filt(env(white(N(.03), r), (t) => Math.exp(-t / .004), sr), 'lp', 3800, .7, sr), .7); B.bell = tail(norm(x), sr, .8); }
  yield B;
  // trời, dê, lửa, người
  B.thNear = thunder(7, .05); yield B; B.thMid = thunder(7.5, .45); B.thFar = thunder(8, .95); yield B;
  { const n = N(.95), x = pink(n, r); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = 31 - 13 * t; ph += f / sr; const fl = .32 + .68 * Math.pow(.5 + .5 * Math.sin(TAU * ph), 1.6); x[i] *= Math.min(1, t / .035) * Math.exp(-Math.pow(Math.max(0, t - .1) / .36, 1.5)) * fl; } const lo = filt(x.slice(), 'bp', 330, 1.6, sr); filt(x, 'bp', 1050, .55, sr); add(x, lo, 1.2); B.snort = tail(norm(x), sr, .1); }
  // tiếng dê "be be": dây thanh rung cả độ cao lẫn độ to, đi qua ba khoang cộng hưởng của họng, miệng và mũi. Ba giọng: non, vừa, trầm
  for (let v = 0; v < 3; v++) {
    const len = [.85, 1.05, 1.25][v], f0 = [430, 300, 205][v], n = N(len), x = new Float32Array(n), br = white(n, r), tr = [10.5, 9, 7.5][v]; let p = 0, q = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, u = t / len, on = Math.min(1, Math.max(0, (t - .07) / .10)); q += tr * (1 + .12 * Math.sin(t * 13 + v)) / sr; const w = Math.sin(TAU * q);
      p += f0 * (.90 + .22 * Math.sin(Math.PI * Math.min(1, u * 1.35)) - .14 * u + .045 * on * w) / sr; const s = p - Math.floor(p), g = s < .62 ? Math.sin(Math.PI * s / .62) ** 2 * (1 - .3 * s) : -.35 * Math.exp(-(s - .62) * 14);
      x[i] = (g + .10 * br[i]) * (1 - on * .42 * (1 - w)) * Math.min(1, t / .035) * Math.min(1, (len - t) / .16) ** 1.5;
    }
    filt(x, 'hp', 180, .7, sr); const k = [1.18, 1, .86][v], y = new Float32Array(n); for (const [f, bw, a] of [[640, 6, 1], [1750, 8, .75], [2650, 9, .42], [3900, 8, .16]]) add(y, filt(x.slice(), 'bp', f * k, bw, sr), a); add(y, filt(x.slice(), 'lp', 900, .7, sr), .22); B['be' + v] = tail(norm(y), sr, .05);
  }
  { const x = env(pink(N(.36), r), (t) => Math.sin(Math.PI * Math.min(1, t / .36)) ** 1.6, sr); filt(filt(x, 'bp', 780, .8, sr), 'lp', 2600, .7, sr); B.breath = norm(x); }
  { const x = white(N(1.5), r); sweep(x, (t) => 240 + 1900 * Math.exp(-Math.pow((t - .55) / .3, 2)), 1.3, sr, 1); env(x, (t) => Math.exp(-Math.pow((t - .6) / (t < .6 ? .24 : .34), 2)), sr); B.whoosh = tail(norm(x), sr, .2); }
  { const n = N(1.7), x = brown(n, r); sweep(x, (t) => 160 + 1500 * Math.exp(-Math.pow((t - .14) / .22, 2)), .8, sr, 0); env(x, (t) => Math.min(1, t / .05) * Math.exp(-t / .42) * (.7 + .3 * Math.sin(TAU * 11 * t + 3 * Math.sin(t * 17))), sr); norm(x); for (let k = 0; k < 26; k++) add(x, filt(env(white(N(.02), r), (t) => Math.exp(-t / .0025), sr), 'bp', 1400 + r() * 2600, 1.6, sr), .2 + r() * .35, N(.04 + r() * r() * 1.4)); B.flame = tail(norm(x), sr, .2); }
  { const n = N(4.6), x = norm(filt(brown(n, r), 'lp', 380, .7, sr)); env(x, (t) => .3 + .1 * Math.sin(t * 9 + 2 * Math.sin(t * 3.1)), sr); for (let k = 0; k < 95; k++) add(x, filt(env(white(N(.03), r), (t) => Math.exp(-t / (.0015 + r() * .00001 + (k % 7 ? 0 : .005))), sr), 'bp', 900 + r() * 3200, 1.4, sr), .15 + r() * r() * .9, N(r() * 4.5)); B.fire = norm(seam(x, N(.4))); }
  yield B;
  { const x = pink(N(5.8), r); filt(x, 'hp', 70, .7, sr); B.wind = norm(seam(x, N(.8))); const y = filt(filt(white(N(4.6), r), 'hp', 900, .6, sr), 'lp', 6800, .6, sr); for (let i = 0; i < y.length; i++) y[i] *= .3; for (let k = 0; k < 520; k++) add(y, filt(env(white(N(.012), r), (t) => Math.exp(-t / .0018), sr), 'bp', 1600 + r() * 3600, 2.5, sr), r() * 1.1, N(r() * 4.5)); B.rain = norm(seam(y, N(.5))); }
  { const n = N(4.8), x = new Float32Array(n), q = [0, 1, 2, 3, 4].map((k) => filt(B['hoof' + k].slice(), 'lp', 1100, .6, sr)); for (let k = 0; k < 330; k++) add(x, q[k % 5], .25 + r() * .75, N(r() * 4.75)); filt(x, 'hp', 85, .7, sr); B.pack = norm(seam(x, N(.5))); }
  yield B;
  { const n = N(6.8), o = new Float32Array(n); for (let v = 0; v < 26; v++) { const f0 = (v % 3 ? 135 : 235) * (.85 + r() * .4), F = .9 + r() * .25, rt = .25 + r() * .5, ph = r() * 9; const x = ensemble(n, f0, 1, 5, .02, sr, r); env(x, (t) => Math.pow(.5 + .5 * Math.sin(TAU * rt * t + ph), 1.5), sr); const y = filt(x.slice(), 'bp', 720 * F, 5, sr); add(y, filt(x, 'bp', 1180 * F, 6, sr), .7); add(o, y, .6 + r() * .6); if (v % 9 === 8) yield B; } norm(o); const z = filt(pink(n, r), 'bp', 1300, .5, sr); env(z, (t) => .7 + .3 * Math.sin(t * 2.3) * Math.sin(t * .9), sr); add(o, norm(z), .5); B.crowd = norm(seam(o, N(.8))); }
  yield B;
}
const LOOPS = new Set(['padL', 'padH', 'choir', 'wind', 'rain', 'pack', 'crowd', 'fire']);
/** Đáp ứng vang của thung lũng: vài phản xạ sớm rồi đuôi tối dần. */
function impulse(ctx, len = 3.1) {
  const sr = ctx.sampleRate, n = len * sr | 0, b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const r = rngOf(77 + c * 13), d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.exp(-i / sr / .62) * Math.min(1, i / sr / .03); sweep(d, (t) => 500 + 5200 * Math.exp(-t / .5), .75, sr, 0); filt(d, 'hp', 130, .7, sr); for (let k = 0; k < 9; k++) d[(.011 + r() * .085) * sr | 0] += (r() < .5 ? -1 : 1) * .5 * (1 - k * .08); let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e; }
  return b;
}

/* ================= DÀN NHẠC (dùng chung) ================= */
class Rig {
  constructor(ctx, bank, out) {
    this.ctx = ctx; this.b = {}; this.r = rngOf(9);
    for (const k in bank) { const a = ctx.createBuffer(1, bank[k].length, ctx.sampleRate); a.copyToChannel(bank[k], 0); this.b[k] = a; }
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const E = (type, f, gain, to, Q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = gain; b.Q.value = Q; b.connect(to); return b; };
    this.out = G(1, E('highpass', 32, 0, E('lowshelf', 95, -5, E('peaking', 1500, 3, E('highshelf', 3200, 6, out))))); this.q = null; this.music = G(.7, this.out); this.sfx = G(1, this.out); this.amb = G(1, this.out);
    this.verb = ctx.createConvolver(); this.verb.normalize = false; this.verb.buffer = impulse(ctx); this.verb.connect(G(.9, this.out)); this.send = G(1, this.verb);
  }
  /** Phát một mẫu. o: g, rate, pan, dur, atk, rel, wet, lp, bend:[[t,rate]…], bus */
  play(name, t, o = {}) {
    if (this.q) { this.q.push([t, name, o]); return null; }
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), v = o.g ?? 1; s.buffer = this.b[name]; if (!s.buffer) return null; const rate = o.rate || 1; s.playbackRate.value = rate; t = Math.max(t, c.currentTime);
    let len = s.buffer.duration / rate; if (LOOPS.has(name)) { s.loop = true; len = o.dur || 4; } else if (o.dur) len = Math.min(len, o.dur);
    const atk = o.atk ?? .002, rel = o.rel ?? .03; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); if (LOOPS.has(name) || o.dur) { g.gain.setValueAtTime(v, Math.max(t + atk, t + len - rel)); g.gain.linearRampToValueAtTime(0, t + len); }
    if (o.bend) { s.playbackRate.setValueAtTime(rate * o.bend[0][1], t); for (const [bt, br] of o.bend) s.playbackRate.linearRampToValueAtTime(rate * br, t + Math.max(.001, bt)); }
    let n = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = .5; n.connect(f); n = f; } n.connect(g); n = g;
    if (o.pan) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); n.connect(p); n = p; }
    n.connect(this[o.bus || 'sfx']); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; n.connect(w); w.connect(this.send); }
    s.start(t, o.off || 0); s.stop(t + len + .01); return s;
  }
  m(name, t, o) { o.bus = 'music'; return this.play(name, t, o); }
  hoof(t, g, pan = 0, wet = 0, wood = false) { const k = this.r(); this.play(wood ? 'wood' + (k * 3 | 0) : 'hoof' + (k * 5 | 0), t, { g: g * (.85 + this.r() * .3), rate: .92 + this.r() * .16, pan, wet: .05 + (wood ? .1 : 0) }); if (wet > .15 && !wood) this.play('splash', t, { g: g * wet * .3, rate: .9 + this.r() * .3, pan }); }
  /** nốt đàn bầu, st = nửa cung tính từ D4, có nhấn nhá */
  dan(t, st, g, len = 2.4, slide = 0) { const b = [[0, semi(slide)]]; if (slide) b.push([.06, semi(slide)], [.2, 1]); for (let q = .34; q < len; q += .045) b.push([q, 1 + .0085 * Math.min(1, (q - .3) * 2) * Math.sin(TAU * 5.2 * q)]); this.m('dan', t, { g, rate: semi(st), wet: .5, bend: b, dur: len, rel: .5, pan: .12 }); }
  chord(t, dur, root, minor, g, hi = 1) {
    const third = minor ? 3 : 4; this.m('padL', t, { g: g * .36, rate: semi(root), dur: dur + .5, atk: .35, rel: .6, wet: .25 }); this.m('padL', t, { g: g * .25, rate: semi(root + 7), dur: dur + .5, atk: .4, rel: .6, pan: -.3, wet: .25, off: 1.1 });
    if (hi > 0) { [[root - 7 + 12, -.4], [root - 7 + third, .4], [root - 7 + 7, 0]].forEach(([s, p], i) => { while (s > 7) s -= 12; while (s < -8) s += 12; this.m('padH', t, { g: g * .2 * hi, rate: semi(s), dur: dur + .5, atk: .45, rel: .7, pan: p, wet: .4, off: i * 1.7 }); }); }
  }
  horns(t, dur, notes, g) { notes.forEach((s, i) => this.m('horn', t + i * .008, { g: g / Math.sqrt(notes.length), rate: semi(s), dur: Math.min(dur, 4), atk: .05, rel: .35, pan: -.25 + i * .22, wet: .45, lp: 1700 + g * 4200 })); }
  thunder(t, dist = 1500, g = 1) { const k = dist < 450 ? 'thNear' : dist < 1400 ? 'thMid' : 'thFar'; this.play(k, t, { g: g * (dist < 450 ? 1.35 : dist < 1400 ? .7 : .55), rate: .9 + this.r() * .2, pan: (this.r() - .5) * .8, wet: .25 }); }
  riser(t, dur, g = 1) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.b.wind; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(3800, t + dur); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g * .9, t + dur); a.gain.linearRampToValueAtTime(0, t + dur + .05); s.connect(f); f.connect(a); a.connect(this.sfx); a.connect(this.send); s.start(t); s.stop(t + dur + .1);
    this.m('padH', t, { g: g * .3, rate: semi(-7), dur, atk: dur * .9, rel: .06, wet: .4, bend: [[0, 1], [dur, semi(7)]] }); const n = Math.max(6, dur * 9 | 0); for (let i = 0; i < n; i++) { const u = i / n; this.play('taiko2', t + dur * (1 - Math.pow(1 - u, 1.35)), { g: g * (.05 + .5 * u * u), wet: .2, pan: i & 1 ? .25 : -.25 }); }
  }
  hit(t, g = 1) { this.play('boom', t, { g: .85 * g, wet: .15 }); this.play('taiko', t, { g: .8 * g, wet: .35 }); this.play('taiko2', t + .006, { g: .5 * g, wet: .35, pan: .3 }); this.horns(t, 1.6, [-12, -5, 0], .55 * g); }
  /** Một ô nhịp (8 bước) khớp với 1 nhịp gõ = 2 sải vó. k = số thứ tự; lv = độ dồn 0..1; fin = chặng cuối. */
  drive(t, per, k, lv, fin) {
    const s = per / 8, R = [0, -4, 3, -2, 0, -4, -7, -5], ci = (k >> 2) % 8, root = R[ci], minor = root === 0 || root === -7, q = k & 3, h = (a) => a * (.9 + this.r() * .2);
    const P = [[0, 3, 6], [0, 3, 4, 6], [0, 3, 6], [0, 2, 3, 4, 6, 7]][q]; for (const i of P) this.m(i ? 'taiko2' : 'taiko', t + i * s, { g: h(i ? .24 + .24 * lv : .38 + .24 * lv), pan: i ? (i & 1 ? .3 : -.3) : 0, wet: .22, rate: i ? 1 : .98 });
    if (lv > .4) for (let i = 0; i < 8; i++) this.m('shime', t + i * s, { g: h((i === 0 || i === 3 || i === 6 ? .34 : .15) * (lv - .2)), pan: .42, wet: .1 });
    for (const i of [0, 2, 3, 4, 6, 7]) { const n = root + (i === 3 ? 7 : i === 6 ? (minor ? 3 : 4) + 12 : i === 7 ? 7 : 0); this.m('stac', t + i * s, { g: h((i % 3 ? .3 : .44) * (.6 + .4 * lv)), rate: semi(n), pan: -.2, wet: .16, lp: 1700 + 5200 * lv }); if (lv > .55) this.m('stac', t + i * s, { g: h(.17 * lv), rate: semi(n + 12), pan: .28, wet: .2 }); }
    if (q === 0) { this.chord(t, per * 4, root, minor, .5 + .3 * lv, .4 + .9 * lv); if (lv > .5) this.horns(t, per * 3.6, [root < -4 ? root + 12 : root, (root < -4 ? root + 12 : root) + (root > 0 ? 4 : 7)], .2 + .34 * lv); if (fin) this.m('choir', t, { g: .3 * lv, rate: semi(root < -4 ? root + 12 : root), dur: per * 4 + .4, atk: .4, rel: .6, wet: .6 }); if (ci % 4 === 0 && lv > .3) this.m('boom', t, { g: .28 * lv, wet: .1 }); }
    // giai điệu: điệu buồn D F G A C, đàn bầu lúc thoáng, kèn lúc cao trào
    const M = { 0: [0, 7, 3], 2: [2, 5, .8], 4: [0, 3, 2], 6: [0, 5, 1], 7: [0, 3, 1], 8: [0, 7, 1.5], 9: [4, 10, 2], 12: [0, 12, 3], 14: [4, 10, .8], 15: [0, 7, 1], 16: [0, 15, 3], 18: [2, 12, .8], 20: [0, 10, 2], 22: [0, 7, 1], 24: [0, 5, 2], 26: [0, 7, 1], 28: [0, 3, 1.5], 30: [0, 2, 2] }[k % 32];
    if (M && lv > .22) { const at = t + M[0] * s; if (fin || lv > .8) this.horns(at, M[2] * per * .9, [M[1] - (M[1] > 9 ? 12 : 0)], .5); this.dan(at, M[1], lv > .8 ? .22 : .34, Math.min(3.2, M[2] * per + .5), k % 3 ? 0 : -2); }
  }
  /** Nền chậm: màn hình chính, mở đầu phim. */
  calm(t, per, k, lv, mood = 0) {
    const q = k & 3, R = mood > 0 ? [-4, -2, 0, 0] : mood < 0 ? [0, -4, -7, 0] : [0, 0, -4, -2], root = R[(k >> 2) % 4], minor = mood > 0 ? false : root === 0 || root === -7;
    if (q === 0) { this.chord(t, per * 4, root, minor, .5 + .25 * lv, .5 + lv * .6); if (mood > 0) { this.m('choir', t, { g: .26, rate: semi(root), dur: per * 4 + .4, atk: .7, rel: .8, wet: .7 }); this.horns(t, per * 3.8, [root < 0 ? root + 12 : root, root + 7], .42); this.m('taiko', t, { g: .4, wet: .4 }); } else this.m('taiko', t, { g: .16 + .3 * lv, wet: .5, lp: 700 }); }
    if (q === 2 && lv > .4) { this.m('taiko', t, { g: .28 * lv, wet: .5, lp: 700 }); this.m('taiko', t + per * .25, { g: .2 * lv, wet: .5, lp: 600 }); }
    const P = mood > 0 ? { 1: [12, 0], 2: [16, 0], 3: [19, -2], 5: [14, 0], 7: [12, 0], 9: [16, -2], 11: [12, 0], 13: [7, 0] } : mood < 0 ? { 1: [12, -2], 3: [10, 0], 5: [7, -2], 7: [5, 0], 9: [3, 0], 11: [0, -2] } : { 1: [7, -2], 3: [12, 0], 4: [10, 0], 5: [7, 0], 9: [5, -2], 10: [7, 0], 11: [3, 0], 13: [0, -2] };
    const n = P[k % 16]; if (n) this.dan(t, n[0], .34, 3.3, n[1]);
  }
  bed(name, g, lp) { const c = this.ctx, s = c.createBufferSource(), a = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.b[name]; s.loop = true; f.type = 'lowpass'; f.frequency.value = lp || 9000; f.Q.value = .4; a.gain.value = g; s.connect(f); f.connect(a); a.connect(this.amb); s.start(0); return { s, a: a.gain, f: f.frequency }; }
}

/* ================= TRONG GAME ================= */
/**
 * createAudio() -> { ready, prepare(cb), unlock(), mute(b), pause(b), update(sim, st, dt), event(ev), music(state), hoof(gain, pan, wet), thunder(dist, gain), tick(kind), playBuffer(buf) }
 * prepare() có thể gọi lúc tải (cb nhận 0..1); unlock() phải gọi trong một thao tác của người chơi.
 */
export function createAudio() {
  let ctx = null, rig = null, comp, master, bank = null, building = null, muted = false, paused = false, state = 'title', beds = null, k = 0, next = 0, per = .86, anchor = 0, lv = .3, want = .3, fin = false, timer = 0, crowdT = 0, lastFlash = 0, now = 0, buf = null, slow = 0;
  const SR = 44100, str = new Float64Array(12), PH = HOOF_PHASES;
  const prepare = (cb) => building || (building = (async () => { let n = 0; const g = synth(SR); for (; ;) { const q = g.next(); if (q.done) break; bank = q.value; cb && cb(Math.min(1, ++n / 17)); await new Promise((r) => setTimeout(r, 0)); } if (ctx) wire(); return true; })());
  const wire = () => { if (rig || !ctx || !bank || !bank.crowd) return; rig = new Rig(ctx, bank, comp); bank = null; beds = { wind: rig.bed('wind', 0, 500), rain: rig.bed('rain', 0, 6000), pack: rig.bed('pack', 0, 1100), crowd: rig.bed('crowd', 0, 2600), fire: rig.bed('fire', 0, 5000) }; next = ctx.currentTime + .15; timer = setInterval(sched, 45); };
  const unlock = () => {
    if (!ctx) {
      const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ sampleRate: SR, latencyHint: 'interactive' }); } catch { ctx = new A(); }
      master = ctx.createGain(); master.gain.value = muted ? 0 : .56; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12; lim.knee.value = 0; comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 2.6; comp.attack.value = .012; comp.release.value = .22; comp.connect(master); master.connect(lim); lim.connect(ctx.destination); prepare().then(wire);
    }
    if (ctx.state !== 'running' && !paused) ctx.resume().catch(() => { });
  };
  const set = (p, v, tc = .15) => p.setTargetAtTime(v, now, tc);
  const sched = () => {
    if (!rig || ctx.state !== 'running' || paused) return; const c = ctx.currentTime; if (next < c - .3) next = c + .05;
    while (next < c + .16) {
      const race = state === 'race' || state === 'final';
      if (race && anchor) { const m = Math.round((next - anchor) / per), a = anchor + m * per; if (Math.abs(a - next) < per * .5) next = Math.max(a, c); }
      lv += clamp(want - lv, -.12, .16);
      if (state !== 'off') { if (race) rig.drive(next, per, k, lv, fin); else rig.calm(next, per, k, state === 'intro' ? .55 : .3, state === 'win' ? 1 : state === 'lose' ? -1 : 0); }
      k++; next += per;
    }
  };
  const music = (s) => { if (s === state) return; const race = s === 'race' || s === 'final', was = state === 'race' || state === 'final'; state = s; fin = s === 'final'; if (!race) { per = .86; anchor = 0; } if (race && was) return; k = 0; lv = want = race ? .3 : .3; if (!rig) return; next = ctx.currentTime + (s === 'win' || s === 'lose' ? .5 : .08); if (s === 'win') { rig.hit(ctx.currentTime, .9); crowd(1, 7); } if (s === 'lose') rig.play('boom', ctx.currentTime, { g: .5, wet: .4 }); };
  const crowd = (g, d) => { crowdT = Math.max(crowdT, g); if (rig) rig.play('crowd', ctx.currentTime, { g: .5 * g, dur: d, atk: .5, rel: d * .6, wet: .3, rate: 1.06 }); };
  const thunder = (dist = 1200, g = 1) => { if (rig) rig.thunder(ctx.currentTime + Math.min(3.2, dist / 343), dist, g); };
  const update = (sim, st, dt = .016) => {
    if (!rig || ctx.state !== 'running') return; now = ctx.currentTime; const hs = sim && sim.horses, P = sim && sim.player, race = state === 'race' || state === 'final';
    if (st && st.flash !== undefined) { if (st.flash > .55 && lastFlash <= .55) thunder(st.flashDist || 500 + rig.r() * 1500, .8); lastFlash = st.flash; }
    if (P && race && P.speed > 6) { const f = P.speed / strideLen(P.speed), u = P.strides / 2; per = clamp(2 / f, .6, 1.1); anchor = now + (1 - (u - Math.floor(u))) * per; }   // nhạc bám theo nhịp phi của con đang theo dõi
    const v = P ? P.speed || 0 : 0, gap = P && st && st.stormS !== undefined ? P.s - st.stormS : 300, near = clamp(1 - gap / 110, 0, 1), storm = Math.max(near, (st && st.storm) || 0);
    // tiếng vó: bám đúng pha sải của từng dê, người chơi rõ nhất
    if (hs) for (let i = 0; i < hs.length && i < 12; i++) {
      const h = hs[i], a = str[i], b = h.strides, me = h === P; str[i] = b; if (b < a || b - a > .9 || !(h.speed > .6) || h.h > .05) continue;
      const ds = h.s - P.s, dd = h.d - P.d, dist = Math.hypot(ds, dd * 1.2); if (!me && dist > 13) continue;
      for (let f = 0; f < 4; f++) if (Math.floor(b - PH[f]) > Math.floor(a - PH[f])) { const at = me ? 1 : 1 / (1 + dist * .42); if (!me && at < .2) break; rig.hoof(now, (.42 + .4 * clamp(h.speed / 18, 0, 1)) * (f === 0 ? 1 : f === 3 ? .92 : .74) * at * (me ? 1 : .5), me ? (f & 1 ? .1 : -.1) : clamp(dd / 7, -.8, .8), (st && st.wet) || 0, onBridge(h.s)); if (me && f === 1 && v > 8) rig.play('breath', now, { g: .05 + .05 * (1 - P.stamina) + (P.burst ? .05 : 0), rate: .95 + rig.r() * .12 }); }
    }
    slow -= dt; if (slow > 0) return; slow = .1; let pk = 0; if (hs) for (let i = 0; i < hs.length; i++) if (hs[i] !== P && hs[i].state === 'race') pk += (hs[i].speed || 0) / 18 / (1 + Math.abs(hs[i].s - P.s) * .09);
    const u = clamp(v / 19, 0, 1.1); set(beds.wind.a, .03 + .1 * u * u + .11 * storm + (P && P.gust ? .07 : 0)); set(beds.wind.f, 260 + 900 * u + 700 * storm + (P && P.gust ? 700 : 0), .3); set(beds.rain.a, .16 * storm * storm + .1 * ((st && st.wet) || 0), .5);
    set(beds.pack.a, Math.min(.13, pk * .026), .25); const ar = P ? clamp((P.s - 1450) / 420, 0, 1) : 0; crowdT *= .97; set(beds.crowd.a, .22 * ar * ar + .14 * crowdT, .4); set(beds.fire.a, state === 'title' ? .06 : ar > .8 ? .05 : .012);
    if (P && race) { const q = sim.leader.s; want = clamp(.26 + .42 * clamp(q / 2000, 0, 1) + .2 * near + (P.burst ? .1 : 0) + (fin ? .3 : 0), 0, 1); if (sim.running === false) want = .3; if (q > 1500 && state === 'race') { state = 'final'; fin = true; } }
  };
  const SC = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
  let focus = 0;
  const event = (ev) => {
    if (!rig || ctx.state !== 'running') return; const t = ctx.currentTime, y = ev.type, mine = ev.horse == null || ev.horse === focus, p = rig;
    if (y === 'POT' && mine) { p.hoof(t, .85, 0, .1); p.play('taiko2', t, { g: .16, rate: 1.3, lp: 500 }); } else if (y === 'SINK' && mine) { p.play('taiko2', t, { g: .3, rate: .7, lp: 420 }); p.play('snort', t + .08, { g: .16, rate: 1.1 }); for (let i = 0; i < 4; i++) p.hoof(t + [0, .04, .13, .18][i], .7 - i * .1, 0, .25); }
    else if (y === 'STUMBLE' && mine) { p.play('wood0', t, { g: .7 }); p.play('snort', t + .05, { g: .2 }); p.play('be1', t + .1, { g: .32, rate: 1.12 }); p.play('taiko2', t, { g: .4, lp: 600 }); } else if (y === 'SPLASH' && mine) { p.play('splash', t, { g: .5, rate: .7 }); p.play('splash', t + .07, { g: .35, rate: .9, pan: .3 }); }
    else if (y === 'BUMP' && (mine || ev.other === focus)) { p.play('taiko2', t, { g: clamp(.15 + ev.power * .12, .15, .5), rate: .8, lp: 700 }); p.play('be' + (Math.random() * 3 | 0), t + .04, { g: .22, rate: .95 + Math.random() * .15 }); } else if (y === 'SLIP' && mine) p.play('splash', t, { g: .3, rate: .6 }); else if (y === 'SPRINT' && mine) p.play('whoosh', t, { g: .2, rate: 1.1 }); else if (y === 'LEAD' && mine) p.play('whoosh', t, { g: .13, rate: 1.3, pan: .4 });
    else if (y === 'GATE_SHUT') { p.play('bell', t, { g: .42, wet: .5, rate: .84 }); p.play('boom', t, { g: .7 }); p.thunder(t + .05, 200, .9); }
    else if (y === 'FINISH') { if (ev.place === 1) { p.play('bell', t, { g: .4, wet: .5 }); p.play('flame', t, { g: .6 }); } crowd(mine ? 1 : .5, 5); } else if (y === 'START' || y === 'GO') { p.play('bell', t, { g: .4, rate: 1.33, wet: .3 }); p.hit(t, .5); crowd(.6, 4); }
    else if (y === 'COUNT') { p.play('taiko', t, { g: .6, wet: .4 }); p.play('snort', t + .2, { g: .14 }); p.play('be' + (ev.n ?? Math.random() * 3 | 0) % 3, t + .32, { g: .16, wet: .3, pan: Math.random() - .5 }); } else if (y === 'LIGHTNING') thunder(ev.dist, ev.gain ?? 1);
  };
  const tick = (kind) => { unlock(); if (rig && ctx.state === 'running') rig.play('rim', ctx.currentTime, kind === 'press' ? { g: .3, rate: .8 } : { g: .07, rate: 1.4 }); };
  const api = {
    prepare, unlock, tick, thunder, event, music, get context() { return ctx; }, get ready() { return !!rig; }, get state() { return state; },
    mute(b) { muted = !!b; if (master) master.gain.setTargetAtTime(b ? 0 : .56, ctx.currentTime, .04); },
    pause(b) { paused = !!b; if (ctx) { if (b) ctx.suspend(); else { ctx.resume(); next = ctx.currentTime + .1; } } },
    update(sim, st, dt) { focus = sim.player.i; update(sim, st, dt); },
    hoof(g = .5, pan = 0, wet = 0) { if (rig && ctx.state === 'running') rig.hoof(ctx.currentTime, g, pan, wet); },
    /** phát nhạc phim đã dựng sẵn (AudioBuffer); trả về hàm dừng */
    playBuffer(b, at = 0) { if (!ctx) return () => { }; if (buf) buf(); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g); g.connect(master); s.start(0, at); const stop = () => { g.gain.setTargetAtTime(0, ctx.currentTime, .12); s.stop(ctx.currentTime + .7); buf = null; }; buf = stop; return stop; },
    dispose() { clearInterval(timer); if (ctx) ctx.close(); } };
  return api;
}

/* ================= NHẠC PHIM INTRO (dựng offline) ================= */
const lufs = (L, R, sr) => { // ITU-R BS.1770 có cổng
  const K = [L, R].map((c) => { const x = c.slice(), w = TAU * 1681.97 / sr, A = 10 ** (3.99984 / 40), al = Math.sin(w) / (2 * .70718), co = Math.cos(w), q = 2 * Math.sqrt(A) * al, a0 = (A + 1) - (A - 1) * co + q, b = [A * ((A + 1) + (A - 1) * co + q) / a0, -2 * A * ((A - 1) + (A + 1) * co) / a0, A * ((A + 1) + (A - 1) * co - q) / a0, 2 * ((A - 1) - (A + 1) * co) / a0, ((A + 1) - (A - 1) * co - q) / a0]; let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b[0] * v + z1; z1 = b[1] * v - b[3] * y + z2; z2 = b[2] * v - b[4] * y; x[i] = y; } return filt(x, 'hp', 38.135, .50033, sr); });
  const n = .4 * sr | 0, h = n >> 2, P = []; for (let i = 0; i + n <= L.length; i += h) { let s = 0; for (const x of K) for (let j = i; j < i + n; j++) s += x[j] * x[j]; P.push(s / n); } const lk = (p) => -.691 + 10 * Math.log10(p + 1e-12), mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1); const g = P.filter((p) => lk(p) > -70), th = lk(mean(g)) - 10; return lk(mean(g.filter((p) => lk(p) > th))); };
const limit = (ch, sr, ceil) => { // giới hạn đỉnh nhìn trước 4 ms, ước lượng đỉnh thật bằng nội suy
  const n = ch[0].length, W = Math.round(.004 * sr), g = new Float32Array(n).fill(1); for (const x of ch) for (let i = 1; i < n - 2; i++) { const m = Math.abs((-x[i - 1] + 9 * x[i] + 9 * x[i + 1] - x[i + 2]) / 16), p = Math.max(Math.abs(x[i]), m); if (p > ceil) g[i] = Math.min(g[i], ceil / p); }
  const mn = new Float32Array(n), dq = new Int32Array(n); let a = 0, b = 0; for (let i = 0; i < n + W; i++) { if (i < n) { while (b > a && g[dq[b - 1]] >= g[i]) b--; dq[b++] = i; } const c = i - W; if (c >= 0) { while (dq[a] < c - W) a++; mn[c] = g[dq[a]]; } }
  const rel = 1 - Math.exp(-1 / (.09 * sr)); let e = 1; for (let i = 0; i < n; i++) { e = mn[i] < e ? mn[i] : e + (mn[i] - e) * rel; g[i] = e; } let s = 0; const D = W; const out = new Float32Array(n); for (let i = -D; i < n; i++) { s += g[Math.min(n - 1, i + D)]; if (i - D - 1 >= 0) s -= g[i - D - 1]; if (i >= 0) out[i] = s / Math.min(2 * D + 1, i + 2 * D + 1); } for (const x of ch) for (let i = 0; i < n; i++) x[i] *= Math.min(1, out[i]); };
/**
 * Dựng nhạc + tiếng động cho phim intro. cues = [{t, type, g?, dur?, dist?, pan?, speed?, n?, bpm?}], xem CUES bên dưới.
 * Bố cục tự suy ra: nền chậm -> 'drop' (hoặc gallopStart đầu tiên) dồn dập -> 'title' kết hợp âm lớn. -14 LUFS, đỉnh thật < -1 dB.
 */
export async function renderIntroScore(durationSec, cues = [], sampleRate = 48000) {
  let bank; for (const b of synth(sampleRate)) bank = b;
  const D = durationSec, ctx = new OfflineAudioContext(2, Math.ceil(D * sampleRate), sampleRate), comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 1.7; comp.attack.value = .03; comp.release.value = .25; comp.connect(ctx.destination);
  const R = new Rig(ctx, bank, comp); R.q = []; const C = [...cues].sort((a, b) => a.t - b.t), at = (ty) => C.find((c) => c.type === ty)?.t;
  const drop = at('drop') ?? at('gallopStart') ?? D * .4, title = Math.max(drop + 1, at('title') ?? D - 5);
  const pa = .86; for (let i = Math.floor(drop / pa), k = 0; i >= 1; i--, k++) { const t = drop - i * pa, u = 1 - i * pa / drop; R.calm(t, pa, k, .25 + .6 * u); if (u > .62) for (const s of [0, 2, 3, 4, 6, 7]) R.m('stac', t + s * pa / 8, { g: .3 * (u - .5) * (s % 3 ? .7 : 1), wet: .2, lp: 700 + 1500 * u }); }
  if (drop % pa > .05) R.m('padL', 0, { g: .3, dur: drop % pa + .8, atk: .2, rel: .6, wet: .3 });
  const nb = Math.max(1, Math.round((title - drop) / .75)), pd = (title - drop) / nb; for (let k = 0; k < nb; k++) { const u = k / nb; R.drive(drop + k * pd, pd, k, clamp(.55 + .5 * u, 0, 1), u > .55); }
  // nền gió, mưa, tiếng đàn dê
  const wind = R.bed('wind', .1, 500); wind.a.setValueAtTime(.05, 0); wind.a.linearRampToValueAtTime(.09, drop); wind.a.linearRampToValueAtTime(.09, title); wind.a.linearRampToValueAtTime(.05, D); wind.f.setValueAtTime(420, 0); wind.f.linearRampToValueAtTime(1500, title); const rain = R.bed('rain', 0, 5200); rain.a.setValueAtTime(0, 0); const t1 = at('thunder'); if (t1 !== undefined) { rain.a.setValueAtTime(0, t1); rain.a.linearRampToValueAtTime(.05, Math.min(D, t1 + 4)); }
  const cut = (t, v, tc) => R.out.gain.setTargetAtTime(v, t, tc); const pack = R.bed('pack', 0, 1100);
  C.forEach((c, i) => {
    const t = c.t, g = c.g ?? 1, nx = C[i + 1]?.t ?? D;
    switch (c.type) {
      case 'hit': R.hit(t, g); break;
      case 'riser': { const d = c.dur ?? clamp(nx - t, .6, 5); R.riser(t, d, .75 * g); break; }
      case 'thunder': R.thunder(t, c.dist ?? 300, g); break;
      case 'gallopStart': {
        const stop = C.find((q, j) => j > i && q.type === 'gallopStop')?.t ?? D, sp = c.speed ?? 17, on = t >= drop - .05, sd = c.stride ?? (on ? pd / 2 : strideLen(sp) / Math.max(sp, 3)), t0 = on ? drop + Math.ceil((t - drop) / sd - .02) * sd : t, n = c.n ?? 4, ph = HOOF_PHASES;
        for (let h = 0; h < n; h++) { const dt = h ? sd * (.9 + R.r() * .2) : sd, off = h ? R.r() * sd : t0 - t, G = h ? .14 + R.r() * .1 : .72, pn = h ? (h & 1 ? 1 : -1) * (.25 + R.r() * .55) : 0; for (let q = t + off; q < stop; q += dt) for (let f = 0; f < 4; f++) { const w = q + ph[f] * dt; if (w < stop) R.hoof(w, g * G * (f === 0 ? 1 : f === 3 ? .92 : .74), pn + (h ? 0 : f & 1 ? .1 : -.1), c.wet ?? .2, !!c.wood); } }
        for (let q = t0; q < stop; q += sd * 2) R.play('breath', q + .13 * sd, { g: .07 * g, rate: 1 }); pack.a.setTargetAtTime(.07 * g * Math.min(1, n / 4), t, .15); pack.a.setTargetAtTime(0, stop, .08); break; }
      case 'gallopStop': break;
      case 'heartbeat': { const n = c.n ?? 1, b = 60 / (c.bpm ?? 62); for (let j = 0; j < n; j++) R.play('heart', t + j * b, { g: .9 * g, wet: .08 }); break; }
      case 'snort': R.play('snort', t, { g: .45 * g, pan: c.pan ?? .15, wet: .15 }); break;
      case 'bleat': R.play('be' + (c.v ?? 1), t, { g: .42 * g, pan: c.pan ?? .1, wet: c.wet ?? .22 }); break;
      case 'bell': R.play('bell', t, { g: .4 * g, wet: .5 }); break;
      case 'whoosh': R.play('whoosh', Math.max(0, t - .3), { g: .42 * g, pan: c.pan ?? 0, wet: .2 }); break;
      case 'drop': R.hit(t, 1.1 * g); R.play('flame', t, { g: .35 * g }); break;
      case 'title': R.hit(t, 1.15 * g); R.play('bell', t, { g: .3 * g, wet: .6 }); R.chord(t, D - t, 0, false, .75, 1.3); R.horns(t + .01, 4, [0, 4, 7], .7); R.m('choir', t, { g: .34, dur: D - t, atk: .15, rel: 1.6, wet: .7 }); [[.9, 7, -2], [1.5, 12, 0], [2.1, 16, -2], [3.1, 14, 0], [3.7, 12, 0]].forEach(([q, s, b]) => { if (t + q < D - .8) R.dan(t + q, s, .4, 3, b); }); if (D - t > 3.4) R.m('taiko', t + 2.1, { g: .3, wet: .5 }); break;
      case 'fire': { const d = c.dur ?? 3; R.play('fire', t, { g: .3 * g, dur: d, atk: .25, rel: Math.min(1, d * .4) }); R.play('flame', t, { g: .45 * g }); break; }
      case 'crowd': { const d = c.dur ?? 4; R.play('crowd', t, { g: .34 * g, dur: d, atk: .6, rel: d * .5, wet: .3 }); break; }
      case 'silence': { const p = c.music ? R.music.gain : R.out.gain, v = c.music ? .7 : 1; p.setValueAtTime(v, t); p.setTargetAtTime(.0001, t, c.music ? .05 : .02); p.setTargetAtTime(v, c.dur ? t + c.dur : nx, .004); break; }
    }
  });
  const end = D - Math.min(1.6, D * .1); R.out.gain.setTargetAtTime(0, end, .45);
  // xếp lịch theo từng giây để đồ thị luôn nhỏ (dựng nhanh hơn nhiều lần)
  const Q = R.q.sort((a, b) => a[0] - b[0]); R.q = null; let qi = 0; const feed = (to) => { while (qi < Q.length && Q[qi][0] < to) { const e = Q[qi++]; R.play(e[1], e[0], e[2]); } };
  feed(1.1); for (let s = 1; s < D; s++) ctx.suspend(s).then(() => { feed(s + 1.1); ctx.resume(); });
  const buf = await ctx.startRendering(), ch = [buf.getChannelData(0), buf.getChannelData(1)]; for (const x of ch) filt(x, 'hp', 28, .7, sampleRate);
  for (let i = 0; i < 3; i++) { const g = 10 ** ((-14 - lufs(ch[0], ch[1], sampleRate)) / 20); for (const x of ch) for (let j = 0; j < x.length; j++) x[j] *= g; limit(ch, sampleRate, .82); }
  const nf = .25 * sampleRate | 0; for (const x of ch) for (let i = 0; i < nf; i++) x[x.length - 1 - i] *= i / nf; return buf;
}
