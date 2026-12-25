// Cọ vẽ tay: tìm điểm trên da dưới con trỏ rồi vẽ nét thẳng vào texture hình xăm (tattoo.js), hai bên thân soi gương.
import * as THREE from 'three';

const CA = Math.cos(-.395), SA = Math.sin(-.395), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Điểm trên da ở tư thế gốc -> toạ độ trên texture: thân [z, độ cao trải phẳng], mặt [dọc sống mũi, vòng ra má]. Khớp với shader lông trong horse.js. */
export function unwrap([x, y, z]) {
  const s = (z - 1.30) * CA + (y - 2.06) * SA, u = -(z - 1.30) * SA + (y - 2.06) * CA; if (s > -.04 && y > 1.62 && z > 1.05) return { f: 1, p: [s, Math.min(.199, Math.abs(Math.atan2(x, u + .012 + .05 * Math.max(0, (s - .15) / .2)) * .095))] };
  const back = 1 - sm(.45, .62, z), an = Math.atan2(Math.abs(x), y - 1.36); return { f: 0, p: [z, y > 1.36 ? y + (1.36 + (1.5708 - an) * .275 - y) * back : y] };
}
export function createBrush(W) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), px = new Float32Array(4), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), clear = new THREE.Color();
  const mat = new THREE.ShaderMaterial({ vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vR; void main() { vR = position; vec3 transformed = position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\n gl_Position = projectionMatrix * modelViewMatrix * vec4( transformed, 1. ); }', fragmentShader: 'varying vec3 vR; void main() { gl_FragColor = vec4( vR, 1. ); }' }); let mesh = null;
  return {
    /** x, y: 0..1 trên canvas. Trả về điểm da ở tư thế gốc hoặc null. */
    pick(i, x, y) {
      const H = W.horses.horses[i], R = W.renderer; if (!mesh) { mesh = new THREE.SkinnedMesh(H.body.geometry, mat); mesh.bindMode = THREE.DetachedBindMode; mesh.bind(H.skel, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh); }
      mesh.geometry = H.body.geometry; mesh.skeleton = H.skel; mesh.matrix.copy(H.body.matrixWorld); const k = 4096; cam.copy(W.camera); cam.setViewOffset(k, k, x * k - .5, y * k - .5, 1, 1); cam.updateMatrixWorld(); cam.matrixAutoUpdate = false;
      R.getClearColor(clear); const a = R.getClearAlpha(), s = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, 1, 1, px); R.setRenderTarget(null); R.setClearColor(clear, a); R.shadowMap.autoUpdate = s; return px[3] > .5 ? [px[0], px[1], px[2]] : null;
    } };
}
