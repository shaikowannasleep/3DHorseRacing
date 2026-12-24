// Dò bề mặt lưới ngựa gốc ở tư thế nghỉ: bắn tia, lấy điểm + pháp tuyến + trọng số xương nội suy. Dùng để gắn bờm và may đồ vừa khít.
export function createSurface(P, N, J, W, I, keep = () => true) {
  const T = []; for (let t = 0; t < I.length; t += 3) if (keep(I[t], I[t + 1], I[t + 2])) T.push(I[t] * 3, I[t + 1] * 3, I[t + 2] * 3);
  const n = T.length / 3, E = new Float32Array(n * 9); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { E[t * 9 + k] = P[T[t * 3] + k]; E[t * 9 + 3 + k] = P[T[t * 3 + 1] + k] - E[t * 9 + k]; E[t * 9 + 6 + k] = P[T[t * 3 + 2] + k] - E[t * 9 + k]; }
  /** Trộn trọng số tối đa 4 xương: list = [[chỉ số đỉnh, hệ số]] */
  const blend = (list) => { const m = new Map(); for (const [v, k] of list) for (let e = 0; e < 4; e++) { const w = W[v * 4 + e] * k; if (w > 1e-4) m.set(J[v * 4 + e], (m.get(J[v * 4 + e]) || 0) + w); } const a = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = a.reduce((x, y) => x + y[1], 0) || 1, j = [0, 0, 0, 0], w = [0, 0, 0, 0]; a.forEach((x, i) => { j[i] = x[0]; w[i] = x[1] / s; }); return { j, w }; };
  const at = (t, u, v, l, p) => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], q = 1 - u - v, nn = [0, 1, 2].map((k) => N[a + k] * q + N[b + k] * u + N[c + k] * v), L = Math.hypot(...nn) || 1; return { p, n: nn.map((x) => x / L), t: l, ...blend([[a / 3, q], [b / 3, u], [c / 3, v]]) }; };
  return {
    /** far = lấy giao điểm xa nhất (đi từ trong ra) */
    ray(o, d, far = false, max = 9) {
      let bt = far ? 0 : max, bi = -1, bu = 0, bv = 0; const [ox, oy, oz] = o, [dx, dy, dz] = d;
      for (let i = 0, k = 0; i < n; i++, k += 9) { const ex = E[k + 3], ey = E[k + 4], ez = E[k + 5], fx = E[k + 6], fy = E[k + 7], fz = E[k + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det < 1e-10 && det > -1e-10) continue; const s = 1 / det, tx = ox - E[k], ty = oy - E[k + 1], tz = oz - E[k + 2], u = (tx * px + ty * py + tz * pz) * s; if (u < 0 || u > 1) continue; const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) * s; if (v < 0 || u + v > 1) continue; const l = (fx * qx + fy * qy + fz * qz) * s; if (l > 1e-4 && l < max && (far ? l > bt : l < bt)) { bt = l; bi = i; bu = u; bv = v; } }
      return bi < 0 ? null : at(bi, bu, bv, bt, [ox + dx * bt, oy + dy * bt, oz + dz * bt]);
    },
    /** đỉnh gần nhất: đủ dùng cho phụ kiện cứng */
    near(p) { let bd = 1e9, b = 0; for (let i = 0; i < T.length; i++) { const k = T[i], d = (P[k] - p[0]) ** 2 + (P[k + 1] - p[1]) ** 2 + (P[k + 2] - p[2]) ** 2; if (d < bd) { bd = d; b = k; } } return { p: [P[b], P[b + 1], P[b + 2]], n: [N[b], N[b + 1], N[b + 2]], ...blend([[b / 3, 1]]) }; },
  };
}
