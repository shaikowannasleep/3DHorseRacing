// Dò bề mặt lưới ngựa gốc ở tư thế nghỉ: bắn tia, lấy điểm + pháp tuyến + trọng số xương nội suy. Dùng để gắn bờm và may đồ vừa khít.
export function createSurface(P, N, J, W, I, keep = () => true) {
  const T = []; for (let t = 0; t < I.length; t += 3) if (keep(I[t], I[t + 1], I[t + 2])) T.push(I[t] * 3, I[t + 1] * 3, I[t + 2] * 3);
  // gom tam giác gần nhau thành cụm có hộp bao, tia chỉ thử những cụm nó đi qua
  { const c = (i, k) => Math.floor(((P[T[i * 3] + k] + P[T[i * 3 + 1] + k] + P[T[i * 3 + 2] + k]) / 3 + 4) * 12), mort = (i) => { let m = 0; const q = [c(i, 0), c(i, 1), c(i, 2)]; for (let b = 6; b >= 0; b--) for (let k = 0; k < 3; k++) m = m * 2 + (q[k] >> b & 1); return m; }, o = Array.from({ length: T.length / 3 }, (_, i) => [mort(i), i]).sort((x, y) => x[0] - y[0]), T2 = o.flatMap(([, i]) => [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]]); for (let i = 0; i < T.length; i++) T[i] = T2[i]; }
  const CH = 24, B = []; for (let t = 0; t < T.length; t += CH * 3) { const b = [9, 9, 9, -9, -9, -9]; for (let i = t; i < Math.min(T.length, t + CH * 3); i++) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P[T[i] + k] - 1e-5); b[k + 3] = Math.max(b[k + 3], P[T[i] + k] + 1e-5); } B.push(b); }
  const hit = (b, o, d) => { let lo = 0, hi = 1e9; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-12) { if (o[k] < b[k] || o[k] > b[k + 3]) return false; continue; } const x = (b[k] - o[k]) / d[k], y = (b[k + 3] - o[k]) / d[k]; lo = Math.max(lo, Math.min(x, y)); hi = Math.min(hi, Math.max(x, y)); } return hi >= lo; };
  const n = T.length / 3, E = new Float32Array(n * 9); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { E[t * 9 + k] = P[T[t * 3] + k]; E[t * 9 + 3 + k] = P[T[t * 3 + 1] + k] - E[t * 9 + k]; E[t * 9 + 6 + k] = P[T[t * 3 + 2] + k] - E[t * 9 + k]; }
  /** Trộn trọng số tối đa 4 xương: list = [[chỉ số đỉnh, hệ số]] */
  const blend = (list) => { const m = new Map(); for (const [v, k] of list) for (let e = 0; e < 4; e++) { const w = W[v * 4 + e] * k; if (w > 1e-4) m.set(J[v * 4 + e], (m.get(J[v * 4 + e]) || 0) + w); } const a = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = a.reduce((x, y) => x + y[1], 0) || 1, j = [0, 0, 0, 0], w = [0, 0, 0, 0]; a.forEach((x, i) => { j[i] = x[0]; w[i] = x[1] / s; }); return { j, w }; };
  const at = (t, u, v, l, p) => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], q = 1 - u - v, nn = [0, 1, 2].map((k) => N[a + k] * q + N[b + k] * u + N[c + k] * v), L = Math.hypot(...nn) || 1; return { p, n: nn.map((x) => x / L), t: l, ...blend([[a / 3, q], [b / 3, u], [c / 3, v]]) }; };
  return {
    /** far = lấy giao điểm xa nhất (đi từ trong ra) */
    ray(o, d, far = false, max = 9) {
      let bt = far ? 0 : max, bi = -1, bu = 0, bv = 0; const [ox, oy, oz] = o, [dx, dy, dz] = d;
      for (let i = 0, k = 0; i < n; i++, k += 9) { if (i % CH === 0 && !hit(B[i / CH], o, d)) { i += CH - 1; k += (CH - 1) * 9; continue; } const ex = E[k + 3], ey = E[k + 4], ez = E[k + 5], fx = E[k + 6], fy = E[k + 7], fz = E[k + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det < 1e-10 && det > -1e-10) continue; const s = 1 / det, tx = ox - E[k], ty = oy - E[k + 1], tz = oz - E[k + 2], u = (tx * px + ty * py + tz * pz) * s; if (u < 0 || u > 1) continue; const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) * s; if (v < 0 || u + v > 1) continue; const l = (fx * qx + fy * qy + fz * qz) * s; if (l > 1e-4 && l < max && (far ? l > bt : l < bt)) { bt = l; bi = i; bu = u; bv = v; } }
      return bi < 0 ? null : at(bi, bu, bv, bt, [ox + dx * bt, oy + dy * bt, oz + dz * bt]);
    },
    /** đỉnh gần nhất: đủ dùng cho phụ kiện cứng */
    near(p) { let bd = 1e9, b = 0; for (let i = 0; i < T.length; i++) { if (i % (CH * 3) === 0) { const q = B[i / (CH * 3)]; let e = 0; for (let k = 0; k < 3; k++) e += Math.max(q[k] - p[k], 0, p[k] - q[k + 3]) ** 2; if (e >= bd) { i += CH * 3 - 1; continue; } } const k = T[i], d = (P[k] - p[0]) ** 2 + (P[k + 1] - p[1]) ** 2 + (P[k + 2] - p[2]) ** 2; if (d < bd) { bd = d; b = k; } } return { p: [P[b], P[b + 1], P[b + 2]], n: [N[b], N[b + 1], N[b + 2]], ...blend([[b / 3, 1]]) }; },
  };
}
