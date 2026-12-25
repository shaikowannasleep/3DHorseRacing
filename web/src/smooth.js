// Làm mịn lưới da: chia nhỏ cạnh dài theo mặt cong PN. Mọi đỉnh gốc của bản Unity giữ nguyên chỗ, chỉ thêm đỉnh ở giữa
// và uốn theo pháp tuyến hai đầu, nên dáng ngựa y như cũ nhưng ánh sáng chạy êm, không còn mảng gãy hình tam giác.
export function refine(m, edge, passes = 2, hoof = edge) {
  const P = [...m.P], N = [...m.N], W = [...m.W], J = [...m.J], C = [...m.C], R = [...m.R], G = [...m.G]; let I = [...m.I];
  const key = (i) => Math.round(P[i * 3] * 1e4) + ',' + Math.round(P[i * 3 + 1] * 1e4) + ',' + Math.round(P[i * 3 + 2] * 1e4), id = new Map(), wd = [], hard = [], first = [];
  const add = (i) => { const k = key(i); let w = id.get(k); if (w === undefined) { w = first.length; id.set(k, w); first.push(i); hard.push(false); } else { const f = first[w]; if (N[i * 3] * N[f * 3] + N[i * 3 + 1] * N[f * 3 + 1] + N[i * 3 + 2] * N[f * 3 + 2] < .94) hard[w] = true; } wd[i] = w; };
  for (let i = 0; i < P.length / 3; i++) add(i);
  for (let q = 0; q < passes; q++) {
    const cut = new Map(), bend = new Map();
    // cạnh được chia và độ cong tính theo đỉnh đã hàn, để hai bên đường nối luôn khớp nhau
    const need = (a, b) => { const u = wd[a], v = wd[b], k = u < v ? u * 1e6 + v : v * 1e6 + u; let h = bend.get(k); if (h !== undefined) return h; const x = first[u] * 3, y = first[v] * 3, d = [P[y] - P[x], P[y + 1] - P[x + 1], P[y + 2] - P[x + 2]], l = Math.hypot(...d); h = null;
      if (l > (P[x + 1] < .13 && P[y + 1] < .13 ? hoof : edge)) { h = [0, 0, 0]; if (!hard[u] && !hard[v]) { const s = d[0] * N[x] + d[1] * N[x + 1] + d[2] * N[x + 2], t = d[0] * N[y] + d[1] * N[y + 1] + d[2] * N[y + 2]; for (let e = 0; e < 3; e++) h[e] = (t * N[y + e] - s * N[x + e]) / 8; const z = Math.hypot(...h), mx = l * .16; if (z > mx) h = h.map((c) => c * mx / z); } } bend.set(k, h); return h; };
    const split = (a, b) => { const h = need(a, b); if (!h) return -1; const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = cut.get(k); if (i !== undefined) return i; i = P.length / 3; cut.set(k, i); let vn = 0, dd = 0; const n = [0, 0, 0];
      for (let e = 0; e < 3; e++) { const d = P[b * 3 + e] - P[a * 3 + e]; dd += d * d; vn += d * (N[a * 3 + e] + N[b * 3 + e]); } for (let e = 0; e < 3; e++) { const d = P[b * 3 + e] - P[a * 3 + e]; n[e] = N[a * 3 + e] + N[b * 3 + e] - 2 * vn / dd * d * .75; P.push((P[a * 3 + e] + P[b * 3 + e]) / 2 + h[e]); } const l = Math.hypot(...n) || 1; for (const c of n) N.push(c / l);
      const w = new Map(); for (const v of [a, b]) for (let e = 0; e < 4; e++) if (W[v * 4 + e]) w.set(J[v * 4 + e], (w.get(J[v * 4 + e]) || 0) + W[v * 4 + e]); const t = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = t.reduce((x, y) => x + y[1], 0) || 1; for (let e = 0; e < 4; e++) { J.push(t[e]?.[0] ?? 0); W.push((t[e]?.[1] ?? 0) / s); }
      for (let e = 0; e < 4; e++) { C.push((C[a * 4 + e] + C[b * 4 + e]) / 2); G.push((G[a * 4 + e] + G[b * 4 + e]) / 2); } R.push(R[a] === R[b] ? R[a] : Math.min(R[a], R[b])); wd[i] = -1; return i; };
    const out = []; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], x = split(a, b), y = split(b, c), z = split(c, a), n = (x >= 0) + (y >= 0) + (z >= 0);
      if (!n) out.push(a, b, c); else if (n === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z); else { const [i, j, k, u, w] = x >= 0 && (n === 1 || y >= 0) ? [a, b, c, x, y] : y >= 0 && (n === 1 || z >= 0) ? [b, c, a, y, z] : [c, a, b, z, x]; if (n === 1) out.push(i, u, k, u, j, k); else out.push(u, j, w, i, u, w, i, w, k); } }
    for (let i = 0; i < wd.length; i++) if (wd[i] === -1) add(i); const done = out.length === I.length; I = out; if (done) break;
  }
  // vuốt êm pháp tuyến theo đỉnh kề (trừ mép sắc như mắt, móng): xoá vệt chéo do cách chia tam giác của lưới gốc
  const nb = first.map(() => new Set()); for (let t = 0; t < I.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = wd[I[t + a]], v = wd[I[t + b]]; if (u !== v) { nb[u].add(v); nb[v].add(u); } }
  let F = first.map((i) => [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); for (let q = 0; q < 4; q++) F = F.map((n, u) => { if (hard[u] || !nb[u].size) return n; const s = [0, 0, 0], k = nb[u].size; for (const v of nb[u]) for (let e = 0; e < 3; e++) s[e] += F[v][e] / k; for (let e = 0; e < 3; e++) s[e] += n[e] * .6; const l = Math.hypot(...s) || 1; return s.map((c) => c / l); });
  for (let i = 0; i < wd.length; i++) if (!hard[wd[i]]) for (let e = 0; e < 3; e++) N[i * 3 + e] = F[wd[i]][e];
  return { P: new Float32Array(P), N: new Float32Array(N), W: new Float32Array(W), J: Uint8Array.from(J), C: new Float32Array(C), R: Uint8Array.from(R), G: Uint8Array.from(G), I: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
