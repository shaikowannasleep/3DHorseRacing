// Chuyển rig + animation ngựa Unity (FBX + .anim YAML) trong repo sang GLB cho three.js. Giữ nguyên từng đỉnh, từng tam giác, trọng số da và xương của bản gốc.
// node tools/convert_horse.mjs   -> public/models/horse.glb  (xương, co giãn và clip 30 fps đúng bản Unity)
globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
import fs from 'fs';
import * as T from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const A = '../Assets/LPHorse_Version_2_9/Version_2_9/';
const S = 0.0078; // cm trong FBX -> mét, vai ngựa cao ~1.65 m
const CLIPS = {
  idle: 'Primary_Cycles/Rig_Idle_Center', walk: 'Primary_Cycles/Rig_Collected_Walk_RM', trot: 'Primary_Cycles/Rig_Extended_Trot_RM',
  canter: 'Primary_Cycles/Rig_Left_Lead_Canter_RootMotion', gallop: 'Primary_Cycles/Rig_Gallop_Steady_RootMotion',
  gallopHarsh: 'Primary_Cycles/Rig_Gallop_Harsh_RootMotion', jump: 'Primary_Actions/Rig_Jump_Low_Left', collected: 'Primary_Cycles/Rig_Collected_Trot_RM',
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
  for (const l of fs.readFileSync(fn, 'utf8').replace(/(\{[^{}\n]*)\n\s+([^{}\n]*\})/g, '$1 $2').split('\n')) {   // Unity ngắt dòng các khoá dài: nối lại trước khi đọc
    const m = l.match(/^ {2}(m_\w+):/);
    if (m) { sec = { m_RotationCurves: 'q', m_PositionCurves: 'p', m_ScaleCurves: 's' }[m[1]]; keys = []; continue; }
    if (!sec) continue;
    const t = l.trim(), v = () => [...t.matchAll(/[xyzw]: ([-\d.eE+]+|Infinity|-Infinity)/g)].map((x) => (isFinite(+x[1]) ? +x[1] : 0));
    if (t.startsWith('time:')) keys.push((k = { t: +t.slice(5) }));
    else if (t.startsWith('value:')) k.v = v(); else if (t.startsWith('inSlope:')) k.i = v(); else if (t.startsWith('outSlope:')) k.o = v();
    else if (t.startsWith('path:')) { out[sec][t.slice(5).trim().split('/').pop().replace(/\./g, '')] = keys; keys = []; }
  }
  // chặn khoá thiếu số
  for (const s of Object.values(out)) for (const [n, K] of Object.entries(s)) { const N = K[0]?.v?.length, good = K.filter((k) => [k.v, k.i, k.o].every((q) => q && q.length === N && q.every(Number.isFinite))); if (good.length !== K.length) console.log('  khoá hỏng', fn.split('/').pop(), n, K.length - good.length + '/' + K.length); if (good.length) s[n] = good; else delete s[n]; }
  return out;
}
function at(K, t) {
  let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++;
  const a = K[i], b = K[Math.min(i + 1, K.length - 1)], d = b.t - a.t; if (d <= 0) return a.v; if (d > 1e3) return a.v;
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

// ================= khung xương gốc đầy đủ: mỗi khung giữ đúng xoay, dịch và co giãn của từng xương =================
const B = [], bi = new Map(), v3 = new T.Vector3(), P3 = new T.Vector3(), rest = new T.Vector3(), FPS = 30, out = {}, mixer = new T.AnimationMixer(root);
root.updateMatrixWorld(true); mesh.skeleton.update();
const walk = (o, par) => { const id = B.length; B.push({ o, name: o.name, par, w: rest.setFromMatrixPosition(o.matrixWorld).toArray(), t: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray() }); bi.set(o, id); for (const c of o.children) if (c.isBone) walk(c, id); };
walk(rig, -1);
const own = keep.map((b) => bi.get(nodes.get(b.name))), ibms = B.map((b) => { const k = keep.findIndex((x) => x.name === b.name); return k < 0 ? b.o.matrixWorld.clone().invert() : inv[k]; });
for (const c of clips) {
  const n = Math.max(2, Math.round(c.duration * FPS) + 1), Q = B.map(() => []), P = B.map(() => []), Z = B.map(() => []);
  mixer.stopAllAction(); mixer.clipAction(c).reset().play();
  for (let f = 0; f < n; f++) { mixer.setTime(Math.min(c.duration - 1e-5, f / (n - 1) * c.duration));
    B.forEach((b, i) => { const q = b.o.quaternion, pv = Q[i].slice(-4), sg = pv.length && pv[0] * q.x + pv[1] * q.y + pv[2] * q.z + pv[3] * q.w < 0 ? -1 : 1; Q[i].push(q.x * sg, q.y * sg, q.z * sg, q.w * sg); P[i].push(...b.o.position.toArray()); Z[i].push(...b.o.scale.toArray()); }); }
  out[c.name] = { n, dur: c.duration, Q, P, Z };
}

// ================= lưới gốc: đỉnh, tam giác, trọng số không đổi; chỉ tính thêm vùng da và bóng khuất =================
const gp = geo.attributes.position, gn = geo.attributes.normal, gu = geo.attributes.uv, gw = geo.attributes.skinWeight, gs = geo.attributes.skinIndex, gi = geo.index.array, gpt = geo.attributes._part, NV = gp.count, NT = gi.length / 3;
// vùng: 0 thân, 1 mắt, 2 miệng, 3 móng, 4 bờm/đuôi, 5 mõm. Lấy theo ô màu trong texture gốc + mảnh rời
const PV = (i) => [gp.getX(i), gp.getY(i), gp.getZ(i)], key = (i) => PV(i).map((v) => Math.round(v * 5e3)).join(), id = new Map(), par = [], find = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
const pid = Array.from({ length: NV }, (_, i) => { const k = key(i); if (!id.has(k)) { id.set(k, par.length); par.push(par.length); } return id.get(k); });
for (let t = 0; t < NT; t++) { const [a, b, c] = [0, 1, 2].map((e) => find(pid[gi[t * 3 + e]])); par[a] = par[b] = find(c); par[c] = find(c); }
const comp = new Map(); for (let i = 0; i < NV; i++) { const r = find(pid[i]), q = comp.get(r) ?? { n: 0, mn: [9, 9, 9], mx: [-9, -9, -9], part: gpt.getX(i) }; q.n++; PV(i).forEach((v, k) => { q.mn[k] = Math.min(q.mn[k], v); q.mx[k] = Math.max(q.mx[k], v); }); comp.set(r, q); }
for (const c of comp.values()) if (c.n > 20) console.log('  mảnh', c.n, 'đỉnh, loại', c.part, c.mn.map((v) => v.toFixed(2)).join(' '), '|', c.mx.map((v) => v.toFixed(2)).join(' '));
const cell = (i) => [Math.floor(gu.getX(i) * 4 + 1e-4), 1 - gu.getY(i)], tone = new Float32Array(NV), region = new Uint8Array(NV);
for (let t = 0; t < NT; t++) { const V = [0, 1, 2].map((e) => gi[t * 3 + e]), c = V.reduce((a, i) => a.map((v, k) => v + PV(i)[k] / 3), [0, 0, 0]), u = V.reduce((a, i) => a + gu.getX(i) / 3, 0), v = 1 - V.reduce((a, i) => a + gu.getY(i) / 3, 0), q = comp.get(find(pid[V[0]])), col = Math.floor(u * 4), low = v > .5;
  let r = 0, tn = .5; if (q.part > .5) r = q.part; else if (c[2] < -1.08 || (c[2] < -.95 && Math.abs(c[0]) < .1 && c[1] > 1.45)) r = 4; else if (q.mn[1] > 1.95 && q.mx[1] < 2.3 && q.n < 1500 && q.mn[2] > 1.1) r = 4; else if (col === 0 && !low && c[1] < .2) r = 3; else if (c[1] < .055) r = 3; else if (col === 1 && !low) r = 5;
  else if (col === 3 && low && v < .75 && Math.abs(c[0]) < .06 && c[1] > 1.62 && c[2] > .3 && c[2] < 1.32) r = 4; tn = col === 3 && !low ? 1 : col === 1 && low ? .75 : col === 2 && low ? .2 : col === 3 && low ? .35 : .5;
  for (const i of V) { region[i] = Math.max(region[i], r); tone[i] = tn; } }
// bóng khuất từng đỉnh: bắn tia nửa cầu vào chính lưới gốc
const BT = []; for (let t = 0; t < NT; t++) if (gpt.getX(gi[t * 3]) < .5) BT.push([0, 1, 2].flatMap((e) => PV(gi[t * 3 + e]))); const DIR = Array.from({ length: 28 }, (_, i) => { const z = 1 - 2 * (i + .5) / 28, a = i * 2.39996, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; });
const aoMap = new Map(), hit = (o, d) => { for (const t of BT) { const ex = t[3] - t[0], ey = t[4] - t[1], ez = t[5] - t[2], fx = t[6] - t[0], fy = t[7] - t[1], fz = t[8] - t[2], px = d[1] * fz - d[2] * fy, py = d[2] * fx - d[0] * fz, pz = d[0] * fy - d[1] * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-9) continue; const s = 1 / det, tx = o[0] - t[0], ty = o[1] - t[1], tz = o[2] - t[2], u = (tx * px + ty * py + tz * pz) * s; if (u < 0 || u > 1) continue; const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (d[0] * qx + d[1] * qy + d[2] * qz) * s; if (v < 0 || u + v > 1) continue; const l = (fx * qx + fy * qy + fz * qz) * s; if (l > .004 && l < .45) return l; } return 0; };
const ao = Float32Array.from({ length: NV }, (_, i) => { if (region[i] === 1 || region[i] === 2) return region[i] === 1 ? 1 : .25; const n = [gn.getX(i), gn.getY(i), gn.getZ(i)], k = key(i) + n.map((v) => Math.round(v * 8)); if (aoMap.has(k)) return aoMap.get(k); const p = PV(i).map((v, q) => v + n[q] * .006); let s = 0, w = 0; for (const d of DIR) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < .1) continue; w += c; const h = hit(p, d); s += c * (h ? h / .45 : 1); } const v = w ? s / w : 1; aoMap.set(k, v); return v; });

// ================= ghi GLB: đỉnh float32 đúng bản gốc, quaternion i16 =================
const bin = [], views = [], acc = []; let off = 0;
const put = (arr, comp2, type, count, extra = {}, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); bin.push(b, Buffer.alloc(pad)); off += b.length + pad; acc.push({ bufferView: views.length - 1, componentType: comp2, count, type, ...extra }); return acc.length - 1; };
const c4 = new Uint8Array(NV * 4), j4 = new Uint8Array(NV * 4), mn = [9, 9, 9], mx = [-9, -9, -9];
for (let i = 0; i < NV; i++) { PV(i).forEach((v, k) => { mn[k] = Math.min(mn[k], Math.fround(v)); mx[k] = Math.max(mx[k], Math.fround(v)); }); c4.set([ao[i] * 255, region[i], tone[i] * 255, 255], i * 4); for (let k = 0; k < 4; k++) j4[i * 4 + k] = own[gs.getComponent(i, k)]; }
const prim = { attributes: { POSITION: put(new Float32Array(gp.array), 5126, 'VEC3', NV, { min: mn, max: mx }, 34962), NORMAL: put(new Float32Array(gn.array), 5126, 'VEC3', NV, {}, 34962), TEXCOORD_0: put(new Float32Array(gu.array), 5126, 'VEC2', NV, {}, 34962), COLOR_0: put(c4, 5121, 'VEC4', NV, { normalized: true }, 34962), JOINTS_0: put(j4, 5121, 'VEC4', NV, {}, 34962), WEIGHTS_0: put(new Float32Array(gw.array), 5126, 'VEC4', NV, {}, 34962) }, indices: put(Uint16Array.from(gi), 5123, 'SCALAR', gi.length, {}, 34963), material: 0 };
const ibm = new Float32Array(B.length * 16); ibms.forEach((m, i) => ibm.set(m.elements, i * 16)); const ibmA = put(ibm, 5126, 'MAT4', B.length);
const jn = [{ name: 'Horse', children: [], extras: { clips: meta } }]; B.forEach((b, i) => { const ch = B.flatMap((x, k) => (x.par === i ? [k + 1] : [])); jn.push({ name: b.name, translation: b.t, rotation: b.q, scale: b.s, ...(ch.length ? { children: ch } : {}) }); if (b.par < 0) jn[0].children.push(i + 1); });
jn[0].children.push(jn.length); jn.push({ name: 'HorseMesh', mesh: 0, skin: 0 });
const anims = Object.entries(out).map(([name, c]) => { const time = put(Float32Array.from({ length: c.n }, (_, i) => i / (c.n - 1) * c.dur), 5126, 'SCALAR', c.n, { min: [0], max: [Math.fround(c.dur)] }), samplers = [], channels = [];
  B.forEach((b, i) => { const q = c.Q[i], p = c.P[i], z = c.Z[i], far = (A, R, n) => A.reduce((m, v, k) => Math.max(m, Math.abs(v - R[k % n])), 0), mq = far(q, b.q, 4), mp = far(p, b.t, 3), mz = far(z, b.s, 3);
    if (mq > 1e-5) { samplers.push({ input: time, output: put(Int16Array.from(q, (v) => Math.round(v * 32767)), 5122, 'VEC4', c.n, { normalized: true }) }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'rotation' } }); }
    if (mz > 1e-3) { samplers.push({ input: time, output: put(Float32Array.from(z), 5126, 'VEC3', c.n) }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'scale' } }); }
    if (mp > 1e-3) { samplers.push({ input: time, output: put(Float32Array.from(p), 5126, 'VEC3', c.n) }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'translation' } }); } });
  return { name, samplers, channels }; });
const json = { asset: { version: '2.0', generator: 'vo-bao convert_horse' }, scene: 0, scenes: [{ nodes: [0] }], nodes: jn, meshes: [{ name: 'HorseMesh', primitives: [prim] }], materials: [{ name: 'coat' }], skins: [{ joints: B.map((_, i) => i + 1), inverseBindMatrices: ibmA }], animations: anims, buffers: [{ byteLength: off }], bufferViews: views, accessors: acc };
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const bb = Buffer.concat(bin), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bb.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bb.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync('public/models/horse.glb', Buffer.concat([h, js, h2, bb]));
console.log('tam giác gốc', g0.attributes.position.count / 3, '-> xuất', NT, '| xương', B.length, '| đỉnh', NV, '| vùng', [0, 1, 2, 3, 4, 5].map((r) => region.filter((x) => x === r).length).join('/'), '|', ((28 + js.length + bb.length) / 1e6).toFixed(2), 'MB'); console.log(JSON.stringify(meta)); if (process.argv[2]) B.forEach((b, i) => console.log(i, b.name, b.w.map((v) => v.toFixed(3)).join(' ')));
