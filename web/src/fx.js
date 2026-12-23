// Hạt và hiệu ứng: bụi vó, đất văng, nước, lá, gió giật, mưa, phấn hoa, tàn lửa, hơi thở, tường bão, cột sáng Đài Lửa.
// Mọi hạt "bắn ra" nằm chung MỘT vòng đệm instanced (1 draw call), chuyển động giải tích trong vertex shader.
import * as THREE from 'three';
import { FOG_GLSL, fogP, noise2D, noise3D, rng } from './atmosphere.js';
import { frame, toWorld, onBridge, BRIDGE, HALF_W } from './course.js';

const DUST = 0, CLOD = 1, DROP = 2, EMBER = 3, STEAM = 4, RING = 5, LEAF = 6, STREAK = 7, MIST = 8, FLAME = 9;
const COMMON = `uniform float uTime, uStorm, uFlash, uPx; uniform vec3 uSunDir, uSunColor, uCam, uWind, uAmb; ${FOG_GLSL}`;
const POOL_V = /* glsl */`
attribute vec4 iP, iV, iK; // iP xyz + lúc sinh | iV vận tốc + đời | iK loại, cỡ, hạt giống, cao mặt đất
${COMMON} varying vec2 vQ; varying vec4 vC; varying vec3 vRel; varying vec4 vS; // vS: loại, tuổi 0..1, seed, cao trên đất
varying vec2 vL;
void main() {
  float a = uTime - iP.w, u = a / iV.w; int T = int( iK.x + .5 ); vQ = position.xy; vS = vec4( iK.x, u, iK.z, 0. ); vC = vec4( 1. ); vL = vec2( 0. );
  if ( u < 0. || u >= 1. || iV.w <= 0. ) { gl_Position = vec4( 2., 2., 2., 1. ); return; }
  float drag = 1., grav = 0., wind = .5, size = iK.y; vec3 v = iV.xyz;
  if ( T == 0 ) { drag = 2.6; grav = -.28; size *= .30 + 1.55 * pow( u, .6 ); wind = .55; }
  else if ( T == 1 ) { drag = .25; grav = 9.8; wind = 0.; }
  else if ( T == 2 ) { drag = .5; grav = 9.8; wind = .05; size *= 1. - .5 * u; }
  else if ( T == 3 ) { drag = 1.1; grav = -1.1; wind = .7; size *= 1. - u * .7; }
  else if ( T == 4 ) { drag = 2.2; grav = -.35; size *= .35 + 2.2 * u; wind = .4; }
  else if ( T == 5 ) { size *= .15 + u; wind = 0.; drag = 9.; }
  else if ( T == 6 ) { drag = .35; grav = .55; wind = .8; }
  else if ( T == 7 ) { drag = .15; wind = 0.; }
  else if ( T == 9 ) { drag = 1.4; grav = -5.; size *= .55 + .9 * u; wind = .35; }
  else { drag = 1.6; grav = .9; size *= .4 + 1.6 * sqrt( u ); wind = .5; }
  float e = ( 1. - exp( -drag * a ) ) / drag; vec3 p = iP.xyz + v * e; p.y -= .5 * grav * a * a; p += uWind * wind * ( a - e );
  float s = iK.z * 6.283;
  if ( T == 3 ) p += vec3( sin( a * 7. + s ), sin( a * 5.3 + s * 2. ) * .5, cos( a * 6.1 + s * 3. ) ) * .10 * a;
  if ( T == 6 ) p += vec3( sin( a * 2.7 + s ), .6 * sin( a * 3.9 + s * 2. ), cos( a * 2.1 + s ) ) * .55 * min( a, 1. );
  if ( T == 1 || T == 6 ) p.y = max( p.y, iK.w + .02 );
  if ( T == 0 || T == 8 ) p.y = max( p.y, iK.w + size * .28 );
  vS.w = p.y - iK.w; vec3 rel = p - uCam; vec4 mv = viewMatrix * vec4( p, 1. ); vec2 q = position.xy;
  if ( T == 5 ) { mv = viewMatrix * vec4( p + vec3( q.x, .012, q.y ) * size, 1. ); }
  else if ( T == 2 || T == 3 || T == 7 ) { // kéo dài theo vận tốc
    vec3 vv = v * exp( -drag * a ) + vec3( 0., -grav * a, 0. ) + uWind * wind * .5; float sp = length( vv ); vec4 m2 = viewMatrix * vec4( p + vv / max( sp, .01 ) * ( T == 7 ? 3.6 : max( size, sp * ( T == 3 ? .022 : .016 ) ) ), 1. );
    vec2 d = normalize( m2.xy / -m2.z - mv.xy / -mv.z + 1e-5 ); mv = mix( mv, m2, q.y * .5 + .5 ); mv.xy += vec2( -d.y, d.x ) * q.x * max( size * ( T == 7 ? 1. : .5 ), -mv.z * uPx * .55 ); }
  else { float r = ( T == 1 || T == 6 ) ? s + a * ( 6. + 9. * fract( iK.z * 7.3 ) ) * ( vS.w < .05 ? 0. : 1. ) : s + a * .25 * ( fract( iK.z * 3.7 ) - .5 ); float c = cos( r ), n = sin( r );
    vec2 qq = q; if ( T == 6 ) qq.y *= .25 + .75 * abs( sin( a * 5. + s ) ); qq = mat2( c, n, -n, c ) * qq; mv.xy += qq * size; vec2 ls = ( mat3( viewMatrix ) * uSunDir ).xy; vL = vec2( dot( ls, vec2( c, n ) ), dot( ls, vec2( -n, c ) ) ); }
  vRel = rel; gl_Position = projectionMatrix * mv;
  float m = dot( normalize( rel ), uSunDir ), ph = .30 + .95 * pow( max( m, 0. ), 5. ) + 1.4 * pow( max( m, 0. ), 28. ); // ngược nắng bụi rực vàng
  float near = smoothstep( .9, 4.2, -mv.z ), wet = 0.;
  vec3 am = uAmb * ( 1. + uFlash * 5. );
  if ( T == 0 ) { vec3 al = mix( vec3( .56, .40, .26 ), vec3( .40, .31, .23 ), fract( iK.z * 5.1 ) ); vC.rgb = al; vC.a = near * smoothstep( 0., .06, u ) * pow( 1. - u, 1.7 ) * .40 * clamp( .9 / iK.y, .4, 1. ); vS.x = ph; vC.rgb *= 1.; }
  else if ( T == 1 ) { vC.rgb = vec3( .070, .046, .030 ) * ( am * 1.3 + uSunColor * .10 ); vC.a = smoothstep( 1., .85, u ) * smoothstep( .6, 1.6, -mv.z ); }
  else if ( T == 2 ) { vC.rgb = am * .8 + uSunColor * ph * .28; vC.a = ( 1. - u ) * .75 * near; }
  else if ( T == 3 ) { float f = .6 + .4 * sin( a * 31. + s * 9. ); vC.rgb = mix( vec3( 9., 1.3, .12 ), vec3( 22., 9., 2.2 ), pow( 1. - u, 3. ) ) * f; vC.a = smoothstep( 1., .6, u ) * smoothstep( .15, .8, -mv.z ); }
  else if ( T == 4 ) { vC.rgb = am * .9 + uSunColor * ph * .11; vC.a = near * smoothstep( 0., .12, u ) * pow( 1. - u, 1.8 ) * .26; }
  else if ( T == 5 ) { vC.rgb = am * 1.1 + uSunColor * ph * .06; vC.a = ( 1. - u ) * .24; }
  else if ( T == 6 ) { vec3 al = mix( vec3( .30, .17, .045 ), vec3( .13, .15, .04 ), fract( iK.z * 9.7 ) ); vC.rgb = al * ( am + uSunColor * ( .10 + .20 * pow( max( m, 0. ), 3. ) ) ); vC.a = smoothstep( 0., .1, u ) * smoothstep( 1., .85, u ) * near; }
  else if ( T == 7 ) { vC.rgb = am * .7 + uSunColor * ph * .10; vC.a = sin( u * 3.14 ) * .20 * near; }
  else if ( T == 9 ) { vC.rgb = mix( vec3( 7., 2.6, .55 ), vec3( 2.6, .38, .03 ), u ); vC.a = smoothstep( 0., .1, u ) * ( 1. - u ); }
  else { vC.rgb = ( am * .8 + uSunColor * ph * .12 ) * vec3( .92, .84, .74 ); vC.a = near * pow( 1. - u, 1.7 ) * .19; }
}`;
const POOL_F = /* glsl */`
${COMMON} uniform sampler2D tN; uniform float uSunMul; varying vec2 vQ, vL; varying vec4 vC, vS; varying vec3 vRel; flat varying int vT;
void main() {
  int T = vT; float r = length( vQ ), al = 0.; vec3 c = vC.rgb;
  if ( T == 0 || T == 4 || T >= 8 ) {
    vec2 u = vQ * .24 + vec2( vS.z * 7.1, vS.z * 3.3 ); float n = texture2D( tN, u ).r, n2 = texture2D( tN, u * 2.7 + vS.y * .12 ).g;
    float d = clamp( ( 1. - r ) * 1.6 - ( 1. - n ) * 1.7 - ( 1. - n2 ) * 1.1 + 1.02 - vS.y * .22, 0., 1. ); if ( d < .004 ) discard;
    if ( T == 0 ) { float nl = texture2D( tN, u + vL * .055 ).r, sh = exp( -max( nl - n + .12, 0. ) * 8. - d * 1.1 ); // tự che bóng về phía nắng
      c = vC.rgb * ( uAmb * ( .75 + uFlash * 1.6 ) * ( .7 + .3 * n ) + uSunColor * uSunMul * vS.x * sh * .40 ); }
    if ( T == 9 ) { float k = vC.a * smoothstep( .1, .8, d ); gl_FragColor = vec4( c * k * ( .3 + d ), k * .25 ); return; }
    al = vC.a * smoothstep( 0., .55, d ) * smoothstep( -.02, .22, vS.w + vQ.y * .1 + .1 );
  } else if ( T == 1 ) { float n = texture2D( tN, vQ * .11 + vS.z ).r; vec2 cu = abs( vQ + ( texture2D( tN, vQ * .05 + vS.z ).rb - .5 ) * 1.5 ); al = vC.a * step( max( cu.x * 1.25 + cu.y * .35, cu.y ), .62 ); c *= .5 + 1.1 * n; }
  else if ( T == 6 ) { float w = ( 1. - vQ.y * vQ.y ) * .46; al = vC.a * smoothstep( w, w - .1, abs( vQ.x ) ); c *= .75 + .5 * step( 0., vQ.x ); }
  else if ( T == 5 ) { al = vC.a * smoothstep( .16, .0, abs( r - .8 ) ); }
  else if ( T == 7 ) { al = vC.a * ( 1. - vQ.x * vQ.x ) * ( 1. - vQ.y * vQ.y ) * ( .4 + texture2D( tN, vec2( vS.z, vQ.y * .3 + vS.y * .3 ) ).b ); }
  else { al = vC.a * smoothstep( 1., .2, abs( vQ.x ) ) * smoothstep( 1., .3, abs( vQ.y ) ); }
  if ( al < .002 ) discard;
  if ( T == 3 ) { gl_FragColor = vec4( c * al, al * .2 ); return; }
  vec4 f = voFog( vRel, uCam ); gl_FragColor = vec4( mix( c, f.rgb, f.a ) * al, al );
}`;
// Mưa + phấn hoa: hộp hạt lặp quanh camera, không cần CPU
const RAIN_V = /* glsl */`attribute vec4 iR; ${COMMON} uniform vec3 uCamV; varying vec2 vQ; varying float vA; varying vec3 vRel;
void main(){ vec3 B = vec3( 22., 16., 22. ), v = vec3( uWind.x, -11. - 3. * iR.w, uWind.z ) ; vec3 p = iR.xyz * B + v * uTime; p = mod( p - uCam + B * .5, B ) - B * .5; vec4 m1 = viewMatrix * vec4( p + uCam, 1. ), m2 = viewMatrix * vec4( p + uCam + ( v - uCamV * .8 ) * .034, 1. );
 vec2 d = normalize( m2.xy / -m2.z - m1.xy / -m1.z + 1e-5 ); vec4 m = mix( m1, m2, position.y * .5 + .5 ); m.xy += vec2( -d.y, d.x ) * position.x * max( .0045, -m.z * uPx * .62 ); vQ = position.xy; vRel = p; float on = step( iR.w, uStorm * 1.25 - .25 );
 vA = on * smoothstep( .4, 1.6, -m1.z ) * smoothstep( 11., 6., length( p.xz ) ) * .24; gl_Position = on > 0. && m1.z < -.2 && m2.z < -.2 ? projectionMatrix * m : vec4( 2., 2., 2., 1. ); }`;
const RAIN_F = `${COMMON} varying vec2 vQ; varying float vA; varying vec3 vRel; void main(){ float a = vA * ( 1. - abs( vQ.x ) ) * ( 1. - vQ.y * vQ.y ), m = max( dot( normalize( vRel ), uSunDir ), 0. ); gl_FragColor = vec4( ( uAmb * ( 1.3 + uFlash * 6. ) + uSunColor * ( .02 + .26 * pow( m, 6. ) ) ) * a, a * .25 ); }`;
const MOTE_V = /* glsl */`attribute vec4 iR; ${COMMON} varying vec2 vQ; varying vec3 vC;
void main(){ vec3 B = vec3( 18., 7., 18. ), p = iR.xyz * B + uWind * uTime * .35 + vec3( sin( uTime * .7 + iR.w * 40. ), sin( uTime * .5 + iR.w * 70. ), cos( uTime * .6 + iR.w * 50. ) ) * .5; p = mod( p - uCam + B * .5, B ) - B * .5; vec4 mv = viewMatrix * vec4( p + uCam, 1. );
 float m = max( dot( normalize( p ), uSunDir ), 0. ), s = ( .004 + .008 * iR.w * iR.w ); float tw = .5 + .5 * sin( uTime * ( 2. + 5. * iR.w ) + iR.x * 50. ); s = max( s, -mv.z * uPx * .8 ); mv.xy += position.xy * s; vQ = position.xy;
 vC = uSunColor * ( .015 + .30 * pow( m, 7. ) ) * tw * smoothstep( .5, 1.5, -mv.z ) * smoothstep( 9., 5., length( p ) ) * ( 1. - uStorm * .9 ); gl_Position = projectionMatrix * mv; }`;
const MOTE_F = `varying vec2 vQ; varying vec3 vC; void main(){ gl_FragColor = vec4( vC * smoothstep( 1., .1, length( vQ ) ), 0. ); }`;
// Tường bão: lưới cong phủ ngang thung lũng, mỗi điểm ảnh đi tia vài bước vào khối bụi
const WALL_V = /* glsl */`uniform float uTime; varying vec3 vP, vW; varying vec2 vU;
void main(){ vU = uv; vec3 p = position; vP = p; vec4 w = modelMatrix * vec4( p, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WALL_F = /* glsl */`precision highp sampler3D; ${COMMON} uniform sampler3D t3; uniform mat4 uInv; uniform float uBrk, uSeed, uNear; varying vec3 vP, vW; varying vec2 vU;
float kd( vec3 p, float hi, out float n ) { // p: x ngang, y cao, z trước mặt (m); dương = trong khối bụi
  float hh = clamp( p.y / 85., 0., 1. ); vec3 q = p * vec3( .0082, .0098, .0082 ); q.y -= uTime * .016; q.z -= uTime * .040 * ( 1. - hh ); q.x += uTime * .005; float a = texture( t3, q ).r, b = texture( t3, q * 2.7 + vec3( 0., uTime * -.05, uTime * -.09 ) ).g; n = a * .48 + b * .52;
  if ( hi > .5 ) n += ( texture( t3, q * 7.9 + vec3( uTime * .03, uTime * -.13, uTime * -.2 ) ).g - .55 ) * .26 + ( texture( t3, q * 21. - vec3( 0., uTime * .2, uTime * .3 ) ).g - .55 ) * .10;
  return -13. - .0016 * p.x * p.x - 20. * hh * hh + 6. * exp( -p.y * .20 ) + ( n - .56 ) * 34. - p.z; // mép trước cuộn, chân tường đùn ra
}
void main(){
  vec3 ro = ( uInv * vec4( uCam, 1. ) ).xyz, rd = normalize( vP - ro ); float jit = fract( 52.98 * fract( dot( gl_FragCoord.xy, vec2( .0671, .00584 ) ) ) );
  float T = 1., n, nn, k, t = 0., tm = 60.; vec3 c = vec3( 0. ), am = uAmb * vec3( .54, .45, .37 ), fp = vec3( ( fract( uSeed * 7.31 ) - .5 ) * 90., 14. + 26. * fract( uSeed * 3.7 ), -26. );
  t = jit * 1.2; for ( int i = 0; i < STEPS; i++ ) { vec3 p = vP + rd * t; if ( p.y < -6. || t > tm ) break; k = kd( p, 1., n );
    if ( k > 0. ) { float h = clamp( p.y / 60., 0., 1. ), dt = 1.6 + t * .03; float o1 = smoothstep( -13., 19., k - kd( p + vec3( -2.4, 3.2, 1.8 ), 1., nn ) ), o2 = exp( -max( kd( p + vec3( -7., 11., 8. ), 0., nn ) + 7., 0. ) * .085 );
      float a = ( 1. - exp( -min( k * .22, 1. ) * dt * .62 ) ); vec3 al = mix( vec3( .30, .20, .125 ), vec3( .15, .152, .155 ), h );
      vec3 li = am * ( .04 + 2.3 * o1 * o1 * ( .3 + .7 * o2 ) ) * ( .55 + .6 * h ) + uSunColor * .020 * o1 * o2 * ( .2 + .8 * h );
      vec3 q = p - fp; li += uFlash * vec3( .72, .84, 1. ) * ( 1.0 * exp( -dot( q, q ) * .0030 ) * ( .15 + 1.1 * ( 1. - o1 ) ) + .05 * o1 );
      c += T * a * al * li * 2.6; T *= 1. - a; if ( T < .02 ) break; t += dt; } else t += max( -k * .55, .9 ); }
  { float fl = smoothstep( 82., 40., vP.y + ( texture( t3, vP * .02 ).r - .5 ) * 60. ) * .96 * smoothstep( .12, .5, -rd.z ); c += T * fl * am * vec3( .030, .026, .024 ); T *= 1. - fl; }
  float al = 1. - T; al *= smoothstep( 1., .55, vU.y ) * smoothstep( 0., .16, vU.x ) * smoothstep( 1., .84, vU.x ) * ( 1. - uBrk ) * uNear; if ( al < .003 ) discard;
  vec4 f = voFog( vW - uCam, uCam ); f.a *= .55; c = c / max( 1. - T, .01 ); gl_FragColor = vec4( mix( c, f.rgb, f.a ) * al, al );
}`;
// Cột sáng Đài Lửa: các quạt sáng quay chậm + vòng sóng
const RAY_V = `attribute vec4 iA; uniform float uTime, uB; varying vec2 vQ; varying float vI; void main(){ float an = iA.x + uTime * iA.y, h = iA.z * ( .25 + .75 * uB ); vec3 o = ( modelMatrix * vec4( 0., 0., 0., 1. ) ).xyz; vec3 d = normalize( vec3( cos( an ) * iA.w, 1., sin( an ) * iA.w ) ); vec4 A = viewMatrix * vec4( o, 1. ), B = viewMatrix * vec4( o + d * h, 1. );
 float y = position.y * .5 + .5; vec2 t = normalize( B.xy / max( -B.z, .1 ) - A.xy / max( -A.z, .1 ) + 1e-5 ); vec4 m = mix( A, B, y ); m.xy += vec2( -t.y, t.x ) * position.x * ( .5 + y * h * .10 ); vQ = vec2( position.x, y ); vI = .5 + .5 * sin( uTime * 1.7 + iA.x * 5. ); gl_Position = projectionMatrix * m; }`;
const RAY_F = `uniform float uB; varying vec2 vQ; varying float vI; void main(){ float a = pow( max( 1. - abs( vQ.x ), 0. ), 2. ) * pow( 1. - vQ.y, 1.6 ) * smoothstep( 0., .02, vQ.y ) * uB; gl_FragColor = vec4( vec3( 3.2, 1.35, .38 ) * a * ( .35 + .65 * vI ), 0. ); }`;

export async function create(ctx) {
  const { U, camera } = ctx, group = new THREE.Group(); group.name = 'fx'; let quality = ctx.quality ?? 1; const rnd = rng(4242), r1 = () => rnd() * 2 - 1;
  const uAmb = { value: new THREE.Vector3(.4, .42, .45) }, uSunMul = { value: 1 }, uPx = { value: .0016 }, buf = new THREE.Vector2(), tN = { value: noise2D() };
  const base = { uTime: U.uTime, uStorm: U.uStorm, uFlash: U.uFlash, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uCam: U.uCam, uWind: U.uWind, uAmb, uPx, fogP: { value: fogP } };
  const quad = (g) => { g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const pre = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, side: THREE.DoubleSide };
  const add = (geo, vs, fs, un, order, name, defines) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...base, tN, ...un }, defines: defines || {}, ...pre })); m.frustumCulled = false; m.renderOrder = order; m.name = name; m.matrixAutoUpdate = false; group.add(m); return m; };

  /* --- vòng đệm hạt --- */
  const CAP = [900, 2200, 4000, 8000], N = CAP[3], g = quad(new THREE.InstancedBufferGeometry()), mk = () => { const b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); b.setUsage(THREE.DynamicDrawUsage); b.full = true; b.onUpload(() => { b.full = false; }); return b; }, iP = mk(), iV = mk(), iK = mk(); g.setAttribute('iP', iP); g.setAttribute('iV', iV); g.setAttribute('iK', iK);
  let cap = CAP[quality], head = 0, dirty0 = -1, dirtyN = 0, now = 0, budget = 1;
  add(g, POOL_V.replace('varying vec2 vL;', 'varying vec2 vL; flat varying int vT;').replace('vQ = position.xy; vS', 'vT = T; vQ = position.xy; vS'), POOL_F, { uSunMul }, 1010, 'particles');
  function put(type, x, y, z, vx, vy, vz, life, size, gy, delay = 0) { const i = head * 4; iP.array[i] = x; iP.array[i + 1] = y; iP.array[i + 2] = z; iP.array[i + 3] = now + delay; iV.array[i] = vx; iV.array[i + 1] = vy; iV.array[i + 2] = vz; iV.array[i + 3] = life; iK.array[i] = type; iK.array[i + 1] = size; iK.array[i + 2] = rnd(); iK.array[i + 3] = gy; if (dirty0 < 0) dirty0 = head; dirtyN++; head = (head + 1) % cap; }
  function flush() { if (dirty0 < 0) return; for (const b of [iP, iV, iK]) { if (b.updateRanges.length > 40) { b.clearUpdateRanges(); b.full = true; } /* nhiều khung không vẽ: tải cả vòng đệm */ if (!b.full && dirtyN < cap) { const e = dirty0 + dirtyN; b.addUpdateRange(dirty0 * 4, (Math.min(e, cap) - dirty0) * 4); if (e > cap) b.addUpdateRange(0, (e - cap) * 4); } b.needsUpdate = true; } dirty0 = -1; dirtyN = 0; }
  const far = (p) => { const c = U.uCam.value, dx = p.x - c.x, dz = p.z - c.z; return dx * dx + dz * dz; };

  /* --- mưa, phấn hoa --- */
  const box = (n) => { const q = quad(new THREE.InstancedBufferGeometry()), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); q.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); return q; };
  const uCamV = { value: new THREE.Vector3() }, RN = [900, 2600, 5000, 11000], MN = [90, 260, 420, 900], gR = box(RN[3]), gM = box(MN[3]);
  const rain = add(gR, RAIN_V, RAIN_F, { uCamV }, 1020, 'rain'), motes = add(gM, MOTE_V, MOTE_F, {}, 1015, 'motes');

  /* --- tường bão --- */
  const wg = new THREE.PlaneGeometry(420, 100, 48, 10), wp = wg.attributes.position; for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), y = wp.getY(i) + 46; wp.setXYZ(i, x, y, 9 - .0016 * x * x - Math.max(0, y) ** 2 * .0016); } wg.computeBoundingSphere();
  const uInv = { value: new THREE.Matrix4() }, uBrk = { value: 0 }, uSeed = { value: 0 }, uNear = { value: 1 }, ST = [14, 20, 30, 56];
  const wall = add(wg, WALL_V, WALL_F, { t3: { value: noise3D() }, uInv, uBrk, uSeed, uNear }, 1000, 'stormwall', { STEPS: ST[quality] }); wall.material.side = THREE.FrontSide; wall.frustumCulled = true; wall.visible = false;

  /* --- cột sáng --- */
  const rg = quad(new THREE.InstancedBufferGeometry()), ra = new Float32Array(18 * 4); for (let i = 0; i < 18; i++) ra.set([i / 18 * 6.283 + rnd() * .3, (rnd() - .5) * .22, 60 + 150 * rnd(), .12 + .95 * rnd() ** 1.5], i * 4); rg.setAttribute('iA', new THREE.InstancedBufferAttribute(ra, 4));
  const uB = { value: 0 }, rays = add(rg, RAY_V, RAY_F, { uB }, 1030, 'beacon'); rays.visible = false; const bPos = new THREE.Vector3(); let bT = -1;

  const params = { dust: 1, sun: null, rain: 1, autoBreath: false }; let gusts = [], gAcc = 0, rAcc = 0, wAcc = 0, bAcc = 0, st0 = null; const tmp = [], f0 = {}, last = new THREE.Vector3(); let hasLast = false, flashOn = false;
  const px = (p, k, i) => p[k] ?? p[i];
  const movers = ctx.movers = { n: 0, pos: new Float32Array(48), vel: new Float32Array(48) };
  const api = {
    group, params, movers,
    /** Vó chạm đất tại p. speed m/s, wet 0..1; dir = [vx,vz] hướng chạy (mặc định theo +Z). */
    emitHoof(p, speed = 15, wet = U.uWet.value, dir) {
      const x = px(p, 'x', 0), y = px(p, 'y', 1), z = px(p, 'z', 2), D = far({ x, z }); if (D > 160 * 160) return; const k = Math.min(1, speed / 17), lod = D > 3600 ? .5 : 1, dx = dir ? dir[0] : 0, dz = dir ? dir[1] : 1, dry = 1 - wet;
      const nd = Math.max(1, Math.round((quality === 0 ? 1.2 : 2.6 + quality * .6) * k * lod * params.dust)); for (let i = 0; i < nd; i++) if (rnd() < .25 + .75 * dry) { const v = speed * (.10 + .22 * rnd()); put(DUST, x + r1() * .16, y + .06, z + r1() * .2, dx * v + r1() * 1.1, .5 + 1.5 * rnd() * k, dz * v + r1() * .9, .8 + 1.2 * rnd(), (.38 + .40 * rnd()) * (.6 + .5 * k), y, rnd() * .03); }
      if (lod === 1) { const nc = Math.round((quality === 0 ? 1 : 3 + quality) * k * (.45 + .9 * wet)); for (let i = 0; i < nc; i++) { const b = 1 + 4 * rnd(); put(CLOD, x + r1() * .06, y + .04, z, dx * (speed * .25 - b) + r1() * 1.3, 1.6 + 3.4 * rnd() * k, dz * (speed * .25 - b) + r1() * .8, .8 + .5 * rnd(), .010 + .030 * rnd() * rnd(), y); }
        if (wet > .45) { put(MIST, x, y + .05, z, dx * speed * .2 + r1(), 1 + rnd(), dz * speed * .2, .45 + .2 * rnd(), .26, y); for (let i = 0; i < 2 + quality; i++) put(DROP, x, y + .04, z, dx * speed * .2 + r1() * 2, 1.5 + 2.5 * rnd(), dz * speed * .2 + r1() * 2, .5, .012, y); } }
    },
    /** Giẫm vũng nước: vương miện giọt + sương + vòng sóng. */
    splash(p, power = 1, dir) { const x = px(p, 'x', 0), y = px(p, 'y', 1), z = px(p, 'z', 2), n = [10, 22, 34, 60][quality] * power, dx = dir ? dir[0] * 3 : 0, dz = dir ? dir[1] * 3 : 3; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = 1 + 3.2 * rnd(); put(DROP, x, y + .03, z, Math.cos(a) * v + dx, 1.8 + 3.6 * rnd() * power, Math.sin(a) * v + dz, .55 + .35 * rnd(), .011 + .014 * rnd(), y); } for (let i = 0; i < 4; i++) put(MIST, x + r1() * .2, y + .1, z + r1() * .2, dx * .6 + r1() * 1.5, 1.6 + 1.2 * rnd(), dz * .6 + r1() * 1.5, .5 + .3 * rnd(), .42 * power, y); for (let i = 0; i < 2; i++) put(RING, x, y, z, 0, 0, 0, .7 + .4 * i, .9 + .5 * i, y, i * .09); },
    /** Đáp đất sau cú nhảy. */
    landing(p, speed = 15, wet = U.uWet.value) { for (let i = 0; i < 5; i++) api.emitHoof({ x: px(p, 'x', 0) + r1() * .5, y: px(p, 'y', 1), z: px(p, 'z', 2) + r1() * .7 }, speed * 1.15, wet); const n = [5, 12, 18, 34][quality]; for (let i = 0; i < n; i++) { const a = i / n * 6.283; put(wet > .5 ? MIST : DUST, px(p, 'x', 0), px(p, 'y', 1) + .1, px(p, 'z', 2), Math.cos(a) * 3.6, .5, Math.sin(a) * 3.6 + speed * .25, 1.2 + rnd() * .5, .55, px(p, 'y', 1)); } },
    /** Luồng gió giật đang mở: [{s0,s1,d,w}] (d tâm làn, w bề rộng). */
    setGusts(l) { gusts = l || []; },
    /** Tàn lửa từ đèn; gọi mỗi khung khi bứt tốc (n hạt). */
    emitEmber(p, v, n = 2) { for (let i = 0; i < n; i++) put(EMBER, px(p, 'x', 0) + r1() * .06, px(p, 'y', 1) + r1() * .06, px(p, 'z', 2) + r1() * .06, (v ? px(v, 'x', 0) * .45 : 0) + r1() * .7, (v ? px(v, 'y', 1) * .3 : 0) + .5 + rnd() * .9, (v ? px(v, 'z', 2) * .45 : 0) + r1() * .7, .6 + 1.1 * rnd(), .008 + .010 * rnd(), -99, rnd() * .016); },
    /** Hơi thở từ lỗ mũi. */
    breath(p, v) { for (let i = 0; i < 2; i++) put(STEAM, px(p, 'x', 0), px(p, 'y', 1), px(p, 'z', 2), (v ? px(v, 'x', 0) * .8 : 0) + r1() * .25, -.25 + r1() * .15, (v ? px(v, 'z', 2) * .8 : 0) + .7, .6 + .4 * rnd(), .15 + .08 * rnd(), -99, i * .05); },
    /** Đài Lửa bừng cháy tại p, bão tách đôi. */
    beacon(p) { bPos.set(px(p, 'x', 0), px(p, 'y', 1), px(p, 'z', 2)); bT = now; rays.position.copy(bPos); rays.updateMatrix(); rays.matrixWorldNeedsUpdate = true; rays.visible = true; ctx.atmosphere?.breakOpen(1); const n = [80, 220, 420, 900][quality]; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = 1 + 6 * rnd(); put(EMBER, bPos.x + r1() * .8, bPos.y + r1() * .8, bPos.z + r1() * .8, Math.cos(a) * v, 2 + 10 * rnd(), Math.sin(a) * v, 1.5 + 3 * rnd(), .05 + .09 * rnd(), -99, rnd() * .8); } for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; put(DUST, bPos.x + Math.cos(a) * 4, bPos.y - 8, bPos.z + Math.sin(a) * 4, Math.cos(a) * 14, 1.5, Math.sin(a) * 14, 2.6, 1.7, bPos.y - 12, rnd() * .1); } },
    endBeacon() { bT = -1; rays.visible = false; ctx.atmosphere?.breakOpen(0); },
    update(dt = 0, t = 0, st) {
      now = t; st0 = st || st0; const s = U.uStorm.value, cam = U.uCam.value; camera.getWorldPosition(cam); ctx.renderer.getDrawingBufferSize(buf); uPx.value = 2 / (camera.projectionMatrix.elements[5] * Math.max(buf.y, 1)); uAmb.value.set(lerp(.44, .17, s), lerp(.44, .18, s), lerp(.45, .195, s));
      if (dt > 0 && hasLast) { uCamV.value.subVectors(cam, last).divideScalar(dt); if (uCamV.value.lengthSq() > 2500) uCamV.value.set(0, 0, 0); } last.copy(cam); hasLast = true;
      const fs = st?.focusS ?? U.uFocusS.value; uSunMul.value = params.sun ?? lerp(1, .5, band(fs, 400, 900, 60)); rain.visible = s > .2 && params.rain > 0; motes.visible = s < .95;
      // vận tốc ngựa cho motion blur (post đọc ctx.movers)
      const H = st?.horses; if (H) { const n = movers.n = Math.min(12, H.length); for (let i = 0; i < n; i++) { const h = H[i], o = i * 4; if (!h || h.s === undefined) { movers.pos[o + 3] = 0; continue; } toWorld(h.s, h.d || 0, (h.h || 0) + 1.25, tmp); frame(h.s, f0); movers.pos[o] = tmp[0]; movers.pos[o + 1] = tmp[1]; movers.pos[o + 2] = tmp[2]; movers.pos[o + 3] = 1.9; const v = h.speed || 0; movers.vel[o] = Math.sin(f0.yaw) * v; movers.vel[o + 2] = Math.cos(f0.yaw) * v; movers.vel[o + 1] = 0; } }
      if (dt > 0) {
        // gió giật: vệt gió + lá
        gAcc += Math.min(dt, .1) * [10, 26, 40, 70][quality]; while (gAcc > 1) { gAcc--; if (gusts.length) { const q = gusts[(rnd() * gusts.length) | 0], a = Math.max(q.s0, fs - 12), b = Math.min(q.s1, fs + 75); if (b > a) { const S = a + rnd() * (b - a), leaf = rnd() < .42; toWorld(S, q.d + r1() * (q.w || 3) * .5, 0, tmp); frame(S, f0); const v = 17 + 9 * rnd(), vx = Math.sin(f0.yaw) * v, vz = Math.cos(f0.yaw) * v; leaf ? put(LEAF, tmp[0], tmp[1] + .1 + 1.6 * rnd(), tmp[2], vx * .9, .8 + rnd(), vz * .9, 1.8 + rnd(), .035 + .045 * rnd(), tmp[1]) : put(rnd() < .22 ? DUST : STREAK, tmp[0], tmp[1] + .12 + 2.1 * rnd() * rnd(), tmp[2], vx * 1.4, 0, vz * 1.4, .55 + .4 * rnd(), .030 + .035 * rnd(), tmp[1]); } } }
        // vòng mưa trên mặt đường
        if (rain.visible) { rAcc += Math.min(dt, .1) * s * [20, 110, 190, 420][quality]; while (rAcc > 1) { rAcc--; const S = fs - 6 + 30 * rnd() ** 1.4; if (!onBridge(S) || rnd() < .4) { toWorld(S, r1() * HALF_W, .01, tmp); put(RING, tmp[0], tmp[1], tmp[2], 0, 0, 0, .28 + .2 * rnd(), .06 + .10 * rnd(), tmp[1]); } } }
        // mảnh vụn bay trước tường bão
        if (st?.stormS !== undefined && fs - st.stormS < 130) { wAcc += Math.min(dt, .1) * [10, 36, 60, 130][quality]; while (wAcc > 1) { wAcc--; const S = Math.max(-158, st.stormS) + 1 + 9 * rnd(); toWorld(S, r1() * 26, 0, tmp); frame(S, f0); const v = 13 + 12 * rnd(), k = rnd(); put(k < .55 ? DUST : k < .8 ? LEAF : CLOD, tmp[0], tmp[1] + .3 + 7 * rnd() * rnd(), tmp[2], Math.sin(f0.yaw) * v + r1() * 5, 1 + 4 * rnd(), Math.cos(f0.yaw) * v, 1.3 + rnd(), k < .55 ? 1.6 + 2.6 * rnd() : k < .8 ? .05 + .08 * rnd() : .03 + .06 * rnd(), tmp[1]); } }
        if (bT >= 0) { bAcc += Math.min(dt, .1) * [30, 90, 140, 300][quality]; while (bAcc > 1) { bAcc--; const a = rnd() * 6.283; put(EMBER, bPos.x + Math.cos(a) * 1.2, bPos.y, bPos.z + Math.sin(a) * 1.2, Math.cos(a) * 1.5, 5 + 7 * rnd(), Math.sin(a) * 1.5, 1.5 + 2 * rnd(), .04 + .07 * rnd(), -99); if (rnd() < .5) put(FLAME, bPos.x + Math.cos(a) * 1.3, bPos.y + .4, bPos.z + Math.sin(a) * 1.3, r1(), 3 + 3 * rnd(), r1(), .7 + .5 * rnd(), 1.6 + 1.6 * rnd(), -99); } }
      }
      if (bT >= 0) { const a = Math.max(0, t - bT); uB.value = (1 - Math.exp(-a * 1.6)) * (1 + 1.6 * Math.exp(-a * 1.1)); }
      // tường bão
      const S = st?.stormS; if (S !== undefined && S > -900 && fs - S < 420) { const cl = Math.max(-158, S); frame(cl, f0); wall.position.set(f0.x, f0.y - 2, f0.z + Math.min(0, S + 158)); wall.rotation.y = f0.yaw; wall.updateMatrix(); wall.updateMatrixWorld(true); uInv.value.copy(wall.matrixWorld).invert(); const e = uInv.value.elements, zc = e[2] * cam.x + e[6] * cam.y + e[10] * cam.z + e[14]; uNear.value = Math.min(1, Math.max(0, (zc - 9.5) / 5)); wall.visible = zc > 9.5 && uBrk.value < .99; } else wall.visible = false;
      const fl = U.uFlash.value > .04; if (fl && !flashOn) uSeed.value = rnd(); flashOn = fl; const bg = ctx.atmosphere ? (bT >= 0 ? 1 : 0) : 0; uBrk.value = lerp(uBrk.value, bg, 1 - Math.exp(-.9 * dt));
      flush();
    },
    setQuality(q) { quality = q; cap = CAP[q]; if (head >= cap) head = 0; iV.array.fill(0); for (const b of [iP, iV, iK]) { b.clearUpdateRanges(); b.full = true; b.needsUpdate = true; } dirty0 = -1; dirtyN = 0; g.instanceCount = cap; gR.instanceCount = RN[q]; gM.instanceCount = MN[q]; if (wall.material.defines.STEPS !== ST[q]) { wall.material.defines.STEPS = ST[q]; wall.material.needsUpdate = true; } },
  };
  const lerp = (a, b, t) => a + (b - a) * t, band = (x, a, b, w) => Math.min(1, Math.max(0, (x - a) / w)) * Math.min(1, Math.max(0, (b - x) / w));
  api.setQuality(quality); ctx.fx = api; return api;
}
