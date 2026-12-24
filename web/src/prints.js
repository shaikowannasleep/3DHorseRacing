// Dấu móng in trên mặt đường: vòng đệm các ô vuông nằm sát đất, nhân màu xuống nền. Đất khô in nông, đất ướt in sâu và lâu mất.
import * as THREE from 'three';
const V = /* glsl */`attribute vec4 iA, iB; uniform float uTime; varying vec2 vQ; varying float vK, vS;
void main(){ float age = uTime - iB.x; vK = iB.y * smoothstep( 0., .05, age ) * ( 1. - smoothstep( 26., 40., age ) ); vS = iB.z; float c = cos( iA.w ), s = sin( iA.w ); vec2 q = position.xz * .15; vQ = position.xz;
 vec3 p = vec3( iA.x + q.x * c + q.y * s, iA.y + .008 - iB.w * q.y, iA.z - q.x * s + q.y * c ); vec4 m = viewMatrix * vec4( p, 1. ); vK *= smoothstep( 34., 12., -m.z ); gl_Position = projectionMatrix * m; if ( vK < .01 ) gl_Position = vec4( 2., 2., 2., 1. ); }`;
const F = /* glsl */`varying vec2 vQ; varying float vK, vS; void main(){ vec2 q = vQ * vec2( 1.14, 1. ) + .06 * sin( vQ.yx * 7. + vS * 40. ); float r = length( q ), wall = ( 1. - smoothstep( .10, .30, abs( r - .58 ) ) ) * smoothstep( -.75, -.35, q.y ), sole = 1. - smoothstep( .5, .8, r ), rim = ( 1. - smoothstep( 0., .16, abs( r - .88 ) ) ) * smoothstep( .5, -.6, q.y );
 float a = clamp( wall * .40 + sole * .30, 0., .46 ) * vK; gl_FragColor = vec4( vec3( 1. ) - a * vec3( .82, .92, 1. ) + vec3( .34, .28, .22 ) * rim * vK * ( 1. - a ), 1. ); }`;   // vành móng lún sâu, gót hở, đất đùn lên phía sau
export function createPrints(ctx) {
  const CAP = [240, 800, 1600, 3000], N = CAP[3], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-999), 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', A); g.setAttribute('iB', B);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { uTime: ctx.U.uTime }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'prints'; m.matrixAutoUpdate = false;
  let head = 0, cap = CAP[ctx.quality], dirty = false; g.instanceCount = cap;
  return {
    mesh: m,
    add(x, y, z, yaw, slope, wet, t) { const i = head * 4; A.array[i] = x; A.array[i + 1] = y; A.array[i + 2] = z; A.array[i + 3] = yaw; B.array[i] = t; B.array[i + 1] = .8 + .2 * wet; B.array[i + 2] = Math.random(); B.array[i + 3] = slope; head = (head + 1) % cap; dirty = true; },
    flush() { if (dirty) { A.needsUpdate = B.needsUpdate = true; dirty = false; } },
    clear() { for (let i = 0; i < N; i++) B.array[i * 4] = -999; dirty = true; },
    setQuality(q) { cap = CAP[q]; g.instanceCount = cap; head = 0; },
  };
}
