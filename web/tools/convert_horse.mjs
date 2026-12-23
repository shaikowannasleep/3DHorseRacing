// Chuyển rig + animation ngựa Unity (FBX + .anim YAML) trong repo sang GLB cho three.js, với lưới nặn lại (tools/horse_sculpt.mjs).
// node tools/convert_horse.mjs   -> public/models/horse.glb  (3 LOD, 43 xương hướng nghỉ = đơn vị, clip 30 fps, lượng tử hoá)
globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
import fs from 'fs';
import * as T from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SC from './horse_sculpt.mjs';

const A = '../Assets/LPHorse_Version_2_9/Version_2_9/';
const S = 0.0078; // cm trong FBX -> mét, vai ngựa cao ~1.65 m
const CLIPS = {
  idle: 'Primary_Cycles/Rig_Idle_Center', walk: 'Primary_Cycles/Rig_Collected_Walk_RM', trot: 'Primary_Cycles/Rig_Extended_Trot_RM',
  canter: 'Primary_Cycles/Rig_Left_Lead_Canter_RootMotion', gallop: 'Primary_Cycles/Rig_Gallop_Steady_RootMotion',
  gallopHarsh: 'Primary_Cycles/Rig_Gallop_Harsh_RootMotion', jump: 'Primary_Actions/Rig_Jump_Low_Left',
  rear: 'Primary_Actions/Rig_RearUp_Full_Left', shy: 'Primary_Actions/Rig_Shy_Left',
};
const buf = fs.readFileSync(A + 'Mesh/LP_Horse_Mesh_2_9.fbx');
const src = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
src.updateMatrixWorld(true);
let sk; src.traverse((o) => { if (o.isSkinnedMesh) sk = o; });

// --- hình học: gộp đỉnh, vật liệu -> thuộc tính part (0 thân, 1 mắt, 2 miệng)
const g0 = sk.geometry, n = g0.attributes.position.count, part = new Float32Array(n);
for (const gr of g0.groups) part.fill(gr.materialIndex, gr.start, gr.start + gr.count);
const M = new T.Matrix4().makeScale(S, S, S).multiply(sk.matrixWorld);
const sIdx = new Uint8Array(n * 4), sW = new Float32Array(n * 4), si = g0.attributes.skinIndex.array, sw = g0.attributes.skinWeight.array;
const need = new Set();
for (let i = 0; i < n * 4; i++) if (sw[i] > 1e-3) for (let b = sk.skeleton.bones[si[i]]; b && b.isBone; b = b.parent) need.add(b);
const old = sk.skeleton.bones, keep = [...need], map = new Map(keep.map((b, i) => [b.name, i]));
for (let i = 0; i < n; i++) {
  let s = 0; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w > 1e-3) s += w; }
  for (let k = 0; k < 4; k++) { const j = i * 4 + k; if (sw[j] > 1e-3) { sIdx[j] = map.get(old[si[j]].name); sW[j] = sw[j] / s; } }
}
let geo = new T.BufferGeometry();
geo.setAttribute('position', new T.BufferAttribute(new Float32Array(g0.attributes.position.array), 3));
geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(g0.attributes.normal.array), 3));
geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(g0.attributes.uv.array), 2));
geo.setAttribute('_part', new T.BufferAttribute(part, 1));
geo.setAttribute('skinIndex', new T.BufferAttribute(sIdx, 4));
geo.setAttribute('skinWeight', new T.BufferAttribute(sW, 4));
geo.applyMatrix4(M);
geo = mergeVertices(toCreasedNormals(geo, 1.25), 1e-4); // bản gốc là flat-shaded, làm mượt lại

// --- khung xương rút gọn
const root = new T.Group(); root.name = 'Horse';
const nodes = new Map();
const mk = (b) => { const o = new T.Bone(); o.name = b.name; o.position.copy(b.position); o.quaternion.copy(b.quaternion); o.scale.copy(b.scale); nodes.set(b.name, o); return o; };
let rigSrc = keep[0]; while (rigSrc.parent.isBone) rigSrc = rigSrc.parent; rigSrc = rigSrc.parent;
const rig = new T.Bone(); rig.name = 'Rig'; rig.quaternion.copy(rigSrc.quaternion); rig.position.copy(rigSrc.position).multiplyScalar(S); rig.scale.copy(rigSrc.scale).multiplyScalar(S);
root.add(rig);
for (const b of keep) mk(b);
for (const b of keep) (b.parent.isBone ? nodes.get(b.parent.name) : rig).add(nodes.get(b.name));
root.updateMatrixWorld(true);
const Minv = M.clone().invert();
const inv = keep.map((b) => sk.skeleton.boneInverses[old.indexOf(b)]?.clone() ?? b.matrixWorld.clone().invert()).map((m) => m.multiply(sk.bindMatrix).multiply(Minv));
const mesh = new T.SkinnedMesh(geo, new T.MeshStandardMaterial({ name: 'coat' })); mesh.name = 'HorseMesh';
root.add(mesh); mesh.bind(new T.Skeleton(keep.map((b) => nodes.get(b.name)), inv), new T.Matrix4());

// --- animation YAML của Unity (hệ trục trái -> phải)
function parse(fn) {
  const out = { q: {}, p: {}, s: {} }; let sec = null, keys = [], k = null;
  for (const l of fs.readFileSync(fn, 'utf8').split('\n')) {
    const m = l.match(/^ {2}(m_\w+):/);
    if (m) { sec = { m_RotationCurves: 'q', m_PositionCurves: 'p', m_ScaleCurves: 's' }[m[1]]; keys = []; continue; }
    if (!sec) continue;
    const t = l.trim(), v = () => [...t.matchAll(/[xyzw]: ([-\d.eE+]+|Infinity|-Infinity)/g)].map((x) => (isFinite(+x[1]) ? +x[1] : 0));
    if (t.startsWith('time:')) keys.push((k = { t: +t.slice(5) }));
    else if (t.startsWith('value:')) k.v = v(); else if (t.startsWith('inSlope:')) k.i = v(); else if (t.startsWith('outSlope:')) k.o = v();
    else if (t.startsWith('path:')) { out[sec][t.slice(5).trim().split('/').pop().replace(/\./g, '')] = keys; keys = []; }
  }
  return out;
}
function at(K, t) {
  let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++;
  const a = K[i], b = K[Math.min(i + 1, K.length - 1)], d = b.t - a.t; if (d <= 0) return a.v;
  const u = Math.min(1, Math.max(0, (t - a.t) / d)), u2 = u * u, u3 = u2 * u;
  return a.v.map((_, c) => (2 * u3 - 3 * u2 + 1) * a.v[c] + (u3 - 2 * u2 + u) * d * a.o[c] + (-2 * u3 + 3 * u2) * b.v[c] + (u3 - u2) * d * b.i[c]);
}
const clips = [], meta = {};
for (const [name, file] of Object.entries(CLIPS)) {
  const c = parse(A + 'Animations/' + file + '.anim'); let dur = 0;
  for (const K of Object.values(c.q)) dur = Math.max(dur, K.at(-1).t);
  const N = Math.max(2, Math.round(dur * 30) + 1), times = Float32Array.from({ length: N }, (_, i) => (i / (N - 1)) * dur), tracks = [];
  const add = (Cls, bone, prop, f, rest, eps) => {
    const v = []; for (const t of times) v.push(...f(t));
    const sz = v.length / N; let varies = false, off = false;
    for (let i = 0; i < v.length; i++) { if (Math.abs(v[i] - v[i % sz]) > eps) varies = true; if (Math.abs(v[i] - rest[i % sz]) > eps) off = true; }
    if (varies) tracks.push(new Cls(`${bone}.${prop}`, times, v));
    else if (off) tracks.push(new Cls(`${bone}.${prop}`, [0], v.slice(0, sz)));
  };
  for (const b of nodes.values()) {
    if (c.q[b.name]) { let pv = null; add(T.QuaternionKeyframeTrack, b.name, 'quaternion', (t) => { const [x, y, z, w] = at(c.q[b.name], t); const q = new T.Quaternion(x, -y, -z, w).normalize(); if (pv && pv.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); pv = q; return q.toArray(); }, b.quaternion.toArray(), 1e-4); }
    if (c.p[b.name]) {
      if (b.name === 'Root_Motion') { const a = at(c.p.Root_Motion, 0), z = at(c.p.Root_Motion, dur); meta[name] = { dur: +dur.toFixed(4), stride: +(Math.hypot(...z.map((v, i) => v - a[i])) * 100 * rigSrc.scale.x * S).toFixed(3) };
        add(T.VectorKeyframeTrack, b.name, 'position', (t) => { const p = at(c.p.Root_Motion, t); return [0, 0, p[2] * 100]; }, b.position.toArray(), 1e-3);
      } else add(T.VectorKeyframeTrack, b.name, 'position', (t) => { const [x, y, z] = at(c.p[b.name], t); return [-x * 100, y * 100, z * 100]; }, b.position.toArray(), 2e-3);
    }
    if (c.s[b.name]) add(T.VectorKeyframeTrack, b.name, 'scale', (t) => at(c.s[b.name], t), b.scale.toArray(), 5e-3);
  }
  clips.push(new T.AnimationClip(name, dur, tracks));
}

// ================= khung xương sạch: mét, hướng nghỉ = đơn vị, bỏ xương lưỡi/môi/hàm/mi mắt =================
const drop = /Tongue|Lip|Jaw|EyeL|EyeR|EyeLid|Nose|EarLower|^Neck_Adj$/, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const HIND = .22;                                                    // thân gốc dài 1.92 m -> kéo chân sau lên 22 cm cho đúng tỉ lệ ngựa đua
const warp = (p, tail) => [p[0] * .8, p[1] - (tail ? .10 : 0), p[2] + HIND * (1 - sm(-.25, .42, p[2]))];
const B = [], bi = new Map(), rest = new T.Vector3(), wq = new Map();
root.updateMatrixWorld(true);
const walk = (o, par) => { let id = par; if (o !== rig && !drop.test(o.name)) { id = B.length; const w = warp(rest.setFromMatrixPosition(o.matrixWorld).toArray(), /Tail/.test(o.name)); if (/Front_UpperLeg/.test(o.name)) w[0] = Math.sign(w[0]) * .166; if (/^Root_/.test(o.name)) { w[1] = rest.y; w[2] = rest.z; } if (/^(Root_|Chest|Neck|Head|Back)/.test(o.name)) w[0] = 0; B.push({ o, name: o.name, par, w, wo: rest.toArray(), rq: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(o.matrixWorld)) }); } bi.set(o, id); for (const c of o.children) if (c.isBone) walk(c, id); };
walk(rig, -1);
const own = keep.map((b) => { let o = nodes.get(b.name); while (bi.get(o) < 0) o = o.parent; return bi.get(o); });     // xương cũ -> xương mới
B.forEach((b) => { b.lp = b.w.map((v, k) => v - (b.par < 0 ? 0 : B[b.par].w[k])); });
// clip -> bảng quaternion/vị trí theo khung 30 fps
const FPS = 30, out = {}, mixer = new T.AnimationMixer(root), v3 = new T.Vector3(), P3 = new T.Vector3(), q4 = new T.Quaternion(), Mx = new T.Matrix4();
const restLocal = B.map((b) => { const p = b.par < 0 ? [0, 0, 0] : B[b.par].wo; return new T.Vector3(b.wo[0] - p[0], b.wo[1] - p[1], b.wo[2] - p[2]); });
for (const c of clips) {
  const n = Math.max(2, Math.round(c.duration * FPS) + 1), Q = B.map(() => []), P = B.map(() => []);
  mixer.stopAllAction(); mixer.clipAction(c).reset().play();
  for (let f = 0; f < n; f++) {
    mixer.setTime(Math.min(c.duration - 1e-5, f / (n - 1) * c.duration)); root.updateMatrixWorld(true);
    B.forEach((b, i) => { b.D = new T.Quaternion().setFromRotationMatrix(Mx.extractRotation(b.o.matrixWorld)).multiply(b.rq.clone().invert()).normalize(); b.P = new T.Vector3().setFromMatrixPosition(b.o.matrixWorld); });
    B.forEach((b, i) => { const pD = b.par < 0 ? new T.Quaternion() : B[b.par].D, pi = pD.clone().invert(); q4.copy(pi).multiply(b.D).normalize(); const pv = Q[i].slice(-4); if (pv.length && pv[0] * q4.x + pv[1] * q4.y + pv[2] * q4.z + pv[3] * q4.w < 0) q4.set(-q4.x, -q4.y, -q4.z, -q4.w); Q[i].push(q4.x, q4.y, q4.z, q4.w);
      v3.copy(b.P); if (b.par >= 0) v3.sub(B[b.par].P); v3.applyQuaternion(pi).sub(restLocal[i]); P[i].push(v3.x + b.lp[0], v3.y + b.lp[1], v3.z + b.lp[2]); });
  }
  out[c.name] = { n, dur: c.duration, Q, P };
}
{ const j = out.jump.P[B.findIndex((b) => b.name === 'Root_Motion')], o2 = out.jump.P[B.findIndex((b) => b.name === 'Root_Origin')]; let m = 0, m2 = 0; for (let i = 1; i < j.length; i += 3) { m = Math.max(m, j[i]); m2 = Math.max(m2, o2[i]); } console.log('jump: root cao', m.toFixed(3), m2.toFixed(3)); }

// ================= lưới nặn + trọng số lấy từ điểm gần nhất trên lưới gốc =================
const gp = geo.attributes.position, gw = geo.attributes.skinWeight, gs = geo.attributes.skinIndex, gi = geo.index.array, gpt = geo.attributes._part, tris = [];
const dense = (i) => { const w = new Float32Array(B.length); for (let k = 0; k < 4; k++) w[own[gs.getComponent(i, k)]] += gw.getComponent(i, k); return w; };
const D = Array.from({ length: gp.count }, (_, i) => dense(i)), tb = B.map((b) => /Tail/.test(b.name));
const WP = D.map((w, i) => { let tw = 0; tb.forEach((t, k) => { if (t) tw += w[k]; }); return warp([gp.getX(i), gp.getY(i), gp.getZ(i)], tw > .5); });
for (let t = 0; t < gi.length; t += 3) if (gpt.getX(gi[t]) < .5) tris.push([gi[t], gi[t + 1], gi[t + 2]]);
const a3 = new T.Vector3(), b3 = new T.Vector3(), c3 = new T.Vector3(), tri = new T.Triangle(), cp = new T.Vector3(), bc = new T.Vector3();
const TB = tris.map((t) => { const q = t.map((i) => new T.Vector3(...WP[i])), c = q[0].clone().add(q[1]).add(q[2]).divideScalar(3); return { t, q, c, r: Math.max(...q.map((v) => v.distanceTo(c))) }; });
// vai/cổ: trọng số thiết kế theo giải phẫu (lưới gốc quá thô ở đây nên bị gập nếp)
const bx = (n) => B.findIndex((b) => b.name === n), NCH = [[-.02, bx('Chest_Pull')], [.32, bx('Neck_Back')], [.55, bx('Neck_Middle')], [.80, bx('Neck_Upper')], [.95, bx('Head')]];
function weightsAt(p) { const w = weights0(p), [x, y, z] = p, t = (y - 1.33) * .733 + (z - .58) * .68 + Math.min(0, (y - 1.33) * .68 - (z - .58) * .733 + .05) * .85, hd = sm(.0, .06, (z - 1.185) * Math.cos(SC.HEAD.a) + (y - 2.055) * Math.sin(SC.HEAD.a)) * sm(1.6, 1.68, y), m = sm(.48, .66, z) * sm(1.0, 1.16, y) * (1 - hd); if (m < .001) return w;
  const d = new Float32Array(B.length); let i = 0; while (i < 3 && t > NCH[i + 1][0]) i++; const u = Math.min(1, Math.max(0, (t - NCH[i][0]) / (NCH[i + 1][0] - NCH[i][0]))); d[NCH[i][1]] += 1 - u; d[NCH[i + 1][1]] += u; const s = sm(.03, .13, Math.abs(x)) * sm(1.56, 1.26, y) * (1 - sm(.10, .30, t)) * .42; for (let k = 0; k < d.length; k++) d[k] *= 1 - s; d[bx(x < 0 ? 'ShoulderR' : 'ShoulderL')] += s; return w.map((v, k) => v + (d[k] - v) * m); }
function weights0(p) { let bd = 1e9, bt = null; const bb = new T.Vector3(); a3.set(...p);
  for (const k of TB) { const d0 = a3.distanceTo(k.c) - k.r; if (d0 > 0 && d0 * d0 >= bd) continue; if (Math.abs(p[0]) > .05 && p[1] < 1 && k.c.x * p[0] < 0) continue; tri.set(...k.q); tri.closestPointToPoint(a3, cp); const d = cp.distanceToSquared(a3); if (d < bd) { bd = d; bt = k; tri.getBarycoord(cp, bb); } }
  const w = new Float32Array(B.length); [bb.x, bb.y, bb.z].forEach((v, k) => D[bt.t[k]].forEach((x, i) => { w[i] += v * x; })); return w; }
const full = SC.build(); console.log('sdf', full.T.length / 3);
const wt = (x, y, z) => (z > 1.15 && y > 1.6 ? (y > 1.98 && z > 1.3 && z < 1.5 ? 9 : 4.5) : y < .8 ? 2.2 : 1);
const lods = [11000, 3400, 1300].map((n, li) => {
  const d = SC.decimate(full, n, li ? (x, y, z) => (y < .8 ? 2 : z > 1.15 && y > 1.6 ? 2 : 1) : wt), m = d.P.length / 3; let W = Array.from({ length: m }, (_, i) => weightsAt([d.P[i * 3], d.P[i * 3 + 1], d.P[i * 3 + 2]]));
  const nb = Array.from({ length: m }, () => new Set()); for (let i = 0; i < d.T.length; i += 3) for (let e = 0; e < 3; e++) { const a = d.T[i + e], b = d.T[i + (e + 1) % 3]; nb[a].add(b); nb[b].add(a); }
  const soft = (i) => { const y = d.P[i * 3 + 1], z = d.P[i * 3 + 2]; return y > .93 && y < 1.8 && z < 1.05; }, throat = (i) => { const y = d.P[i * 3 + 1], z = d.P[i * 3 + 2]; return z < -.45 && y > 1.05 && y < 1.62; };
  for (let it = 0; it < [90, 30, 12][li]; it++) W = W.map((w, i) => { if (it >= [6, 2, 2][li] && !(it < [30, 12, 6][li] ? soft(i) : throat(i))) return w; const o = w.map((v) => v * .5), k = .5 / nb[i].size; for (const j of nb[i]) W[j].forEach((v, q) => { o[q] += v * k; }); return o; });
  const V = [], I = [...d.T]; const swapLR = B.map((b) => { const n2 = b.name.replace(/([LR])$/, (c) => (c === 'L' ? 'R' : 'L')); const j = B.findIndex((x) => x.name === n2); return /[LR]$/.test(b.name) && j >= 0 ? j : B.indexOf(b); });
  const seam = new Map(); for (let i = 0; i < m; i++) { const p = [d.P[i * 3], d.P[i * 3 + 1], d.P[i * 3 + 2]], n3 = SC.grad(...p); let w = W[i]; if (p[0] === 0) { n3[0] = 0; const l = Math.hypot(...n3); n3[1] /= l; n3[2] /= l; const s = w.map((v, k) => (v + w[swapLR[k]]) / 2); w = s; } V.push({ p, n: n3, w, ao: SC.ao(p, n3), part: 0 }); }
  const mir = []; for (let i = 0; i < m; i++) { const v = V[i]; if (v.p[0] === 0) { mir.push(i); continue; } mir.push(V.length); V.push({ p: [-v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]], w: v.w.map((_, k) => v.w[swapLR[k]]), ao: v.ao, part: 0 }); }
  for (let i = 0; i < d.T.length; i += 3) I.push(mir[d.T[i]], mir[d.T[i + 2]], mir[d.T[i + 1]]);
  // nhãn cầu
  const E = SC.EYE, hb = B.findIndex((b) => b.name === 'Head'), su = [16, 8, 5][li], sv = [12, 6, 4][li];
  for (const s of [1, -1]) { const b0 = V.length; for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) { const th = j / sv * 1.75, ph = i / su * 2 * Math.PI, n3 = [Math.cos(th) * s, Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph) * s]; const w = new Float32Array(B.length); w[hb] = 1; V.push({ p: [E.c[0] * s + n3[0] * E.r, E.c[1] + n3[1] * E.r, E.c[2] + n3[2] * E.r], n: n3, w, ao: 1, part: 1 }); }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const a = b0 + j * (su + 1) + i, b = a + su + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  return { V, I };
});
// ================= ghi GLB (lượng tử hoá: vị trí i16, pháp tuyến i8, trọng số u8, quaternion i16) =================
const PS = 2.4, bin = [], views = [], acc = []; let off = 0;
const put = (arr, comp, type, count, extra = {}, stride, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(stride ? { byteStride: stride } : {}), ...(target ? { target } : {}) }); bin.push(b, Buffer.alloc(pad)); off += b.length + pad; acc.push({ bufferView: views.length - 1, componentType: comp, count, type, ...extra }); return acc.length - 1; };
const meshes = lods.map(({ V, I }, li) => {
  const n = V.length, p = new Int16Array(n * 4), nn = new Int8Array(n * 4), c = new Uint8Array(n * 4), j = new Uint8Array(n * 4), w = new Uint8Array(n * 4), mn = [9, 9, 9], mx = [-9, -9, -9];
  V.forEach((v, i) => { for (let k = 0; k < 3; k++) { p[i * 4 + k] = Math.round(v.p[k] / PS * 32767); mn[k] = Math.min(mn[k], p[i * 4 + k]); mx[k] = Math.max(mx[k], p[i * 4 + k]); nn[i * 4 + k] = Math.round(v.n[k] * 127); }
    c[i * 4] = Math.round(v.ao * 255); c[i * 4 + 1] = v.part * 255; c[i * 4 + 3] = 255; const o = [...v.w].map((x, k) => [x, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = o.reduce((a, b) => a + b[0], 0); let left = 255; o.forEach(([x, k], q) => { const u = q === 3 ? left : Math.min(left, Math.round(x / s * 255)); w[i * 4 + q] = u; j[i * 4 + q] = u ? k : 0; left -= u; }); if (left > 0) w[i * 4] += left; });
  return { name: 'Horse_LOD' + li, primitives: [{ attributes: { POSITION: put(p, 5122, 'VEC3', n, { normalized: true, min: mn, max: mx }, 8, 34962), NORMAL: put(nn, 5120, 'VEC3', n, { normalized: true }, 4, 34962), COLOR_0: put(c, 5121, 'VEC4', n, { normalized: true }, 4, 34962), JOINTS_0: put(j, 5121, 'VEC4', n, {}, 4, 34962), WEIGHTS_0: put(w, 5121, 'VEC4', n, { normalized: true }, 4, 34962) }, indices: put(Uint16Array.from(I), 5123, 'SCALAR', I.length, {}, 0, 34963), material: 0 }] };
});
const ibm = new Float32Array(B.length * 16); B.forEach((b, i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.w[0], -b.w[1], -b.w[2], 1], i * 16)); const ibmA = put(ibm, 5126, 'MAT4', B.length);
const jn = [{ name: 'Horse', children: [], extras: { clips: meta, posScale: PS } }]; B.forEach((b, i) => { jn.push({ name: b.name, translation: b.lp.map((v) => +v.toFixed(5)), ...(B.some((x) => x.par === i) ? { children: B.map((x, k) => [x, k]).filter(([x]) => x.par === i).map(([, k]) => k + 1) } : {}) }); if (b.par < 0) jn[0].children.push(i + 1); });
meshes.forEach((m, i) => { jn[0].children.push(jn.length); jn.push({ name: m.name, mesh: i, skin: 0 }); });
const tacc = {}, anims = Object.entries(out).map(([name, c]) => { const time = put(Float32Array.from({ length: c.n }, (_, i) => i / (c.n - 1) * c.dur), 5126, 'SCALAR', c.n, { min: [0], max: [c.dur] }), samplers = [], channels = [];
  B.forEach((b, i) => { let mq = 0, mp = 0; const q = c.Q[i], p = c.P[i]; for (let k = 0; k < q.length; k += 4) mq = Math.max(mq, 1 - Math.abs(q[k + 3])); for (let k = 0; k < p.length; k++) mp = Math.max(mp, Math.abs(p[k] - b.lp[k % 3]));
    if (mq > 1e-7) { samplers.push({ input: time, output: put(Int16Array.from(q, (v) => Math.round(v * 32767)), 5122, 'VEC4', c.n, { normalized: true }) }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'rotation' } }); }
    if (mp > .002) { samplers.push({ input: time, output: put(Float32Array.from(p), 5126, 'VEC3', c.n) }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'translation' } }); if (name === 'gallop') console.log('  vị trí động:', b.name, mp.toFixed(3)); } });
  return { name, samplers, channels }; });
const json = { asset: { version: '2.0', generator: 'vo-bao convert_horse' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: jn, meshes, materials: [{ name: 'coat' }], skins: [{ joints: B.map((_, i) => i + 1), inverseBindMatrices: ibmA }], animations: anims, buffers: [{ byteLength: off }], bufferViews: views, accessors: acc };
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const bb = Buffer.concat(bin), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bb.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bb.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync('public/models/horse.glb', Buffer.concat([h, js, h2, bb]));
console.log('xương', B.length, 'LOD', lods.map((l) => l.I.length / 3 + ' tam giác'), meta, ((28 + js.length + bb.length) / 1e6).toFixed(2), 'MB'); B.forEach((b, i) => console.log(i, b.name, b.w.map((v) => v.toFixed(3)).join(' ')));
