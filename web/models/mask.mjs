// Mũ trùm mặt nạ cho ngựa. "Tờ mẫu" là chính đầu ngựa gốc: đo mặt cắt quanh trục đầu, sculta dựng vỏ khít theo số đo, rồi đo lại độ lọt da.
// node models/mask.mjs  -> models/mask.sculta, public/models/mask.glb
import fs from 'fs'; import { execFileSync } from 'child_process'; import { createSurface } from '../src/surface.js';
const SCULTA = process.env.SCULTA || '/home/user/tools/sculta/target/release/sculta';
const glb = fs.readFileSync('public/models/horse.glb'), jl = glb.readUInt32LE(12), J = JSON.parse(glb.slice(20, 20 + jl)), bin = glb.slice(28 + jl);
const acc = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = { 5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]; return new T(new Uint8Array(bin.subarray((v.byteOffset || 0) + (a.byteOffset || 0))).slice(0, n * T.BYTES_PER_ELEMENT).buffer); };
const pr = J.meshes[0].primitives[0], P = acc(pr.attributes.POSITION), N = acc(pr.attributes.NORMAL), C = acc(pr.attributes.COLOR_0), Jt = acc(pr.attributes.JOINTS_0), W = acc(pr.attributes.WEIGHTS_0), I = acc(pr.indices);
const REG = (v) => C[v * 4 + 1], skin = createSurface(P, N, Jt, W, I, (a, b, c) => [a, b, c].every((v) => !(REG(v) === 4 && P[v * 3 + 2] > 1.1)));
// hệ toạ độ đầu: s dọc sống mũi (0 = gáy), u hướng lên mặt, x ngang
const CA = Math.cos(-.395), SA = Math.sin(-.395), O = [0, 2.06, 1.30];
const toH = (p) => { const dz = p[2] - O[2], dy = p[1] - O[1]; return [p[0], dz * CA + dy * SA, -dz * SA + dy * CA]; };
const fromH = (x, s, u) => [x, O[1] + s * SA + u * CA, O[2] + s * CA - u * SA];
const UP = [0, CA, -SA];
const S0 = -.055, S1 = .345, NS = 30, NA = 48, f = (v) => v.toFixed(5), mix = (a, b, t) => a + (b - a) * t;
// mỗi mặt cắt là bao lồi của da đầu quanh trạm đó (như vải căng), nên không đỉnh nào thò ra
const isEar = (v) => P[v * 3 + 1] > 2.10 && Math.abs(P[v * 3]) > .03 && P[v * 3 + 2] > 1.12 && P[v * 3 + 2] < 1.36;
// lưới gốc ít đa giác, đỉnh thưa: phải lấy mẫu dày trên mặt tam giác mới đo đúng
const pts = []; for (let t = 0; t < I.length; t += 3) { const id = [I[t], I[t + 1], I[t + 2]], p = id.map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); if (p.every((q) => q[2] < .95 || q[1] < 1.6) || id.every((v) => REG(v) === 4 && P[v * 3 + 2] > 1.1)) continue; const e = Math.max(...[0, 1, 2].map((k) => Math.hypot(...[0, 1, 2].map((q) => p[k][q] - p[(k + 1) % 3][q])))), n = Math.max(1, Math.ceil(e / .007));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) pts.push([0, 1, 2].map((q) => p[0][q] + (p[1][q] - p[0][q]) * i / n + (p[2][q] - p[0][q]) * j / n)); }
const inEar = (p) => p[1] > 2.175 && Math.abs(p[0]) > .035 && p[2] < 1.31;
const head = []; for (const q of pts) { if (inEar(q)) continue; const [x, s, u] = toH(q); if (s > S0 - .03 && s < S1 + .03 && u > (s < .09 ? -.19 : -.30) && u < .2 && Math.abs(x) < .19) head.push([x, s, u]); }
export const cu = (s) => -.012 - .05 * Math.max(0, (s - .15) / .2);
const dirA = (a) => [Math.sin(a), UP[1] * Math.cos(a), UP[2] * Math.cos(a)];
let H = Array.from({ length: NS + 1 }, (_, i) => { const s = mix(S0, S1, i / NS), c = cu(s), sl = head.filter((h) => Math.abs(h[1] - s) < .009); return Array.from({ length: NA }, (_, k) => { const a = k / NA * 6.283185; let m = .03; for (const h of sl) m = Math.max(m, h[0] * Math.sin(a) + (h[2] - c) * Math.cos(a)); return m; }); });
for (let n = 0; n < 2; n++) H = H.map((r, i) => r.map((v, k) => Math.max(v * .97, (H[Math.max(0, i - 1)][k] + v * 2 + H[Math.min(NS, i + 1)][k]) / 4)));
const R = H.map((r) => r.map((_, k) => { let m = 9; for (let j = -10; j <= 10; j++) { const d = j / NA * 6.283185; m = Math.min(m, r[(k + j + NA) % NA] / Math.cos(d)); } return m; }));
const OFF = .011, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const L = [], out = (name, mat, rows, t = .003) => L.push(`${name}__${mat} = sheet([${rows.map((r) => '[' + r.map((p) => `(${p.map(f).join(',')})`).join(',') + ']').join(',')}], t=${t}) | mat("${mat}") | smooth(70)`);
for (const kind of ['spider', 'bat']) {
  const rows = R.map((r, i) => { const s = mix(S0, S1, i / NS), o = fromH(0, s, cu(s)); return Array.from({ length: NA + 1 }, (_, k) => { const a = (k % NA) / NA * 6.283185, sa = Math.abs(a > Math.PI ? a - 6.283185 : a), d = dirA(a);
    let e = OFF + (i === NS || i === 0 ? .004 : 0); if (kind === 'bat') e += .022 * bump(s, .085 - .03 * sa, .022) * bump(sa, .75, .45) + .010 * bump(sa, 0, .14) * bump(s, .22, .1);   // gờ lông mày và sống mũi
    const rr = r[k % NA] + e; return [o[0] + d[0] * rr, o[1] + d[1] * rr, o[2] + d[2] * rr]; }); });
  out('hood_' + kind, kind, rows);
}
// tai: bọc đúng phần chóp tai nhô trên đỉnh đầu, mỗi lát một elip đo theo tâm riêng; Batman kéo chóp nhọn dài thêm
for (const side of ['L', 'R']) {
  const sg = side === 'L' ? 1 : -1, V = pts.filter((p) => p[1] > 2.155 && p[0] * sg > .035 && p[2] > 1.19 && p[2] < 1.31);
  const y0 = Math.min(...V.map((p) => p[1])), y1 = Math.max(...V.map((p) => p[1])); const NE = 10;
  const sl = Array.from({ length: NE + 1 }, (_, j) => { const y = mix(y0, y1, j / NE), n = V.filter((p) => Math.abs(p[1] - y) < (y1 - y0) / NE * .8); const xs = n.map((p) => p[0]), zs = n.map((p) => p[2]); return { y, x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, rx: (Math.max(...xs) - Math.min(...xs)) / 2, rz: (Math.max(...zs) - Math.min(...zs)) / 2 }; });
  console.log('tai', side, y0.toFixed(3), y1.toFixed(3), sl.filter((_, j) => j % 3 === 0).map((c) => c.rx.toFixed(3) + '/' + c.rz.toFixed(3)).join(' '));
  for (const [kind, extra] of [['spider', .006], ['bat', .08]]) {
    const top = sl[NE], lean = [top.x - sl[NE - 3].x, top.z - sl[NE - 3].z].map((v) => v / (top.y - sl[NE - 3].y || 1)), rows = [];
    for (let j = 0; j <= NE + 4; j++) { const up = Math.max(0, j - NE) / 4, c = sl[Math.min(j, NE)], y = c.y + up * extra, k = 1 - up, rx = (c.rx + .008) * k + .0012, rz = (c.rz + .008) * k + .0012;
      rows.push(Array.from({ length: 17 }, (_, q) => { const a = q / 16 * 6.283185; return [c.x + lean[0] * up * extra + Math.cos(a) * rx, y, c.z + lean[1] * up * extra + Math.sin(a) * rz]; })); }
    out(`ear${side.toLowerCase()}_${kind}`, kind, rows, .0025);
  }
}
fs.writeFileSync('models/mask.sculta', '# sinh bởi models/mask.mjs — đừng sửa tay\n' + L.join('\n') + '\n');
const RAW = '/tmp/mask_raw.glb'; console.log(execFileSync(SCULTA, ['eval', '--scene', '--no-strict', '--out', RAW, 'models/mask.sculta'], { encoding: 'utf8' }).split('\n').filter((l) => /^(ERR|WARN)|OK/.test(l)).slice(0, 6).join('\n'));
fs.copyFileSync(RAW, 'public/models/mask.glb');
// đo lại: đỉnh da nào còn thò ra ngoài vỏ
let bad = 0, worst = 0, n = 0; for (const [x, s2, u] of head) { if (s2 < S0 || s2 > S1) continue; n++; const c = cu(s2), r = Math.hypot(x, u - c), ti = (s2 - S0) / (S1 - S0) * NS, i = Math.min(NS - 1, ti | 0), tk = ((Math.atan2(x, u - c) / 6.283185 * NA) % NA + NA) % NA, k = tk | 0, q = (ii) => mix(R[ii][k], R[ii][(k + 1) % NA], tk - k), shell = mix(q(i), q(i + 1), ti - i) + OFF - .0015; if (r > shell) { bad++; worst = Math.max(worst, r - shell); } }
console.log('đỉnh da kiểm:', n, '| thò ra ngoài:', bad, '| sâu nhất (mm):', (worst * 1000).toFixed(1));
const eye = [.092, .137, .006]; fs.writeFileSync('src/maskfit.js', `// sinh bởi models/mask.mjs: số đo đầu ngựa để shader vẽ đúng chỗ\nexport const FIT = { s0: ${S0}, s1: ${S1}, eye: [${eye[1]}, ${(Math.atan2(eye[0], eye[2] - cu(eye[1])) * .095).toFixed(4)}] };\n`);
