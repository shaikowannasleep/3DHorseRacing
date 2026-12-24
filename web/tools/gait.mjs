// Đo bước chân của từng clip trong public/models/horse.glb: pha chạm đất, quãng đường mỗi sải, độ trượt móng.
// node tools/gait.mjs
import fs from 'fs'; import * as T from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
globalThis.self = globalThis;
const b = fs.readFileSync('public/models/horse.glb'), g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); let m; g.scene.traverse((o) => { if (o.isSkinnedMesh) m = o; });
const mix = new T.AnimationMixer(g.scene), feet = ['Rear_HoofL', 'Rear_HoofR', 'Front_HoofL', 'Front_HoofR'], bones = m.skeleton.bones, p = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, v = new T.Vector3();
const vs = feet.map((n) => { const k = bones.findIndex((x) => x.name === n), r = []; for (let i = 0; i < p.count; i++) for (let e = 0; e < 4; e++) if (si.getComponent(i, e) === k && sw.getComponent(i, e) > .6 && p.getY(i) < .06) r.push(i); return r.filter((_, i) => i % 3 === 0); });
for (const c of g.animations) {
  mix.stopAllAction(); mix.clipAction(c).reset().play(); const N = 60, Z = feet.map(() => []), Y = feet.map(() => []);
  for (let f = 0; f <= N; f++) { mix.setTime(Math.min(c.duration - 1e-5, f / N * c.duration)); g.scene.updateMatrixWorld(true); m.skeleton.update(); vs.forEach((L, k) => { let y = 9, z = 0; for (const i of L) { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); y = Math.min(y, v.y); z += v.z / L.length; } Y[k].push(y); Z[k].push(z); }); }
  const lo = Math.min(...Y.flat()); console.log('\n' + c.name, 'dài', c.duration.toFixed(3), 's, thấp nhất', lo.toFixed(3));
  feet.forEach((n, k) => { const y0 = Math.min(...Y[k]); let on = Y[k].map((y) => y < y0 + .03); const vel = []; for (let f = 0; f < N; f++) if (on[f] && on[f + 1]) vel.push(-(Z[k][f + 1] - Z[k][f]) * N / c.duration); vel.sort((a, b) => a - b); const md = vel[vel.length >> 1] || 0; console.log(' ', n.padEnd(12), 'đất', y0.toFixed(3), 'pha', on.map((x) => (x ? '#' : '.')).join(''), 'tốc độ đất', md.toFixed(2), 'm/s (', (vel[0] || 0).toFixed(1), '..', (vel.at(-1) || 0).toFixed(1), ') sải', (md * c.duration).toFixed(2), 'm; z', Math.min(...Z[k]).toFixed(2), Math.max(...Z[k]).toFixed(2)); });
  const d = c.tracks.map((t) => { const s = t.getValueSize(), a = t.values.slice(0, s), e = t.values.slice(-s); return [Math.hypot(...a.map((x, i) => x - e[i])), t.name]; }).sort((a, b2) => b2[0] - a[0])[0]; console.log('  hở vòng lặp lớn nhất', d[0].toFixed(3), d[1]);
}
