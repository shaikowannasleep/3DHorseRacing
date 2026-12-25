// Bầu trời, nắng, sương mù, bão, sét. PHẢI import đầu tiên trong main: file này vá fog chunk của three cho mọi vật liệu fog:true.
import * as THREE from 'three';
import { frame } from './course.js';

/* ---------- 1. Sương mù toàn cục ----------
 fogP là Float32Array dùng chung: cloneUniforms giữ nguyên tham chiếu typed array nên mọi material đều đọc cùng một vùng nhớ,
 kể cả material có onBeforeCompile riêng. ShaderMaterial không merge UniformsLib.fog thì fogP = 0 -> tự lùi về fog thường.
 [0] xyz hướng nắng, w bật | [1] màu hắt nắng, w mật độ | [2] màu khói xa, w độ giảm theo cao | [3] màu bão, w mức bão
 [4] xz pháp tuyến mặt bão, z.. offset, w mật độ bụi trong tường bão (vật ở sau mặt bão bị nuốt dần) */
export const fogP = new Float32Array(20);
const FOG_FN = /* glsl */`
vec3 voHaze( vec3 dir ) {
  float m = max( dot( dir, fogP[0].xyz ), 0. ), back = smoothstep( .15, -.75, dir.z );
  vec3 c = mix( fogP[2].rgb, fogP[1].rgb, .28 * m * m + .72 * pow( m, 9. ) );
  return mix( c, fogP[3].rgb, back * fogP[3].w );
}
float voFront( vec3 rel, vec3 cam ) {
  float L = length( rel ) + 1e-4, c = min( 1., 60. / L ), d0 = fogP[4].z - dot( cam.xz, fogP[4].xy ), dd = -dot( rel.xz, fogP[4].xy ) * c, d1 = d0 + dd;
  float a = max( d0, 0. ), b = max( d1, 0. );
  float q = abs( dd ) > .01 ? ( b * b - a * a ) / ( 2. * dd ) : a;
  return min( q * .045, 1. ) * L * c * fogP[4].w;
}
vec4 voFog( vec3 rel, vec3 cam ) {
  float L = length( rel ) + 1e-4; vec3 dir = rel / L;
  float k = fogP[2].w, ky = k * rel.y, h0 = exp( -k * clamp( cam.y, -30., 400. ) );
  float o = fogP[1].w * L * h0 * ( abs( ky ) > 1e-3 ? ( 1. - exp( -clamp( ky, -20., 20. ) ) ) / ky : 1. );
  float a = 1. - exp( -o * ( 1. + .25 * max( dot( dir, fogP[0].xyz ), 0. ) ) ), f = 1. - exp( -voFront( rel, cam ) );
  return vec4( mix( voHaze( dir ), fogP[3].rgb * .8, f ), 1. - ( 1. - a ) * ( 1. - f ) );
}`;
export const FOG_GLSL = `uniform vec4 fogP[5];\n${FOG_FN}`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogRel;\n#endif`;
C.fog_vertex = `#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogRel = mvPosition.xyz * mat3( viewMatrix );\n#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogRel;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear; uniform float fogFar;
 #endif
 ${FOG_GLSL}
#endif`;
C.fog_fragment = `#ifdef USE_FOG
 if ( fogP[0].w > .5 ) { vec4 vof = voFog( vFogRel, cameraPosition ); gl_FragColor.rgb = mix( gl_FragColor.rgb, vof.rgb, vof.a ); }
 else {
 #ifdef FOG_EXP2
  float fogFactor = 1. - exp( -fogDensity * fogDensity * vFogDepth * vFogDepth );
 #else
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
 #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor ); }
#endif`;
THREE.UniformsLib.fog.fogP = { value: fogP };
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) u.fogP = { value: fogP }; }

/* ---------- 2. Nhiễu nướng sẵn ---------- */
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ih = (x, y, z, s) => { let h = Math.imul(x + s * 57, 374761393) ^ Math.imul(y + 11, 668265263) ^ Math.imul(z + 7, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function lattice(P, seed, dims) { const a = new Float32Array(P * P * (dims === 3 ? P : 1) * 3); for (let i = 0; i < a.length; i++) a[i] = ih(i % 97, (i / 97) | 0, dims, seed); return a; }
function vnoise(P, seed) { const L = lattice(P, seed, 3), m = (n) => ((n % P) + P) % P, S = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = S(x - i), v = S(y - j), w = S(z - k), i0 = m(i), i1 = m(i + 1), j0 = m(j) * P, j1 = m(j + 1) * P, k0 = m(k) * P * P, k1 = m(k + 1) * P * P;
    const g = (a, b, c) => L[a + b + c]; const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(g(i0, j0, k0), g(i1, j0, k0), u), l(g(i0, j1, k0), g(i1, j1, k0), u), v), l(l(g(i0, j0, k1), g(i1, j0, k1), u), l(g(i0, j1, k1), g(i1, j1, k1), u), v), w); }; }
function worley(P, seed) { const L = lattice(P, seed, 3), m = (n) => ((n % P) + P) % P;
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let b = 9;
    for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) for (let e = -1; e < 2; e++) { const o = (m(i + e) + m(j + d) * P + m(k + c) * P * P) * 3, X = i + e + L[o] - x, Y = j + d + L[o + 1] - y, Z = k + c + L[o + 2] - z, q = X * X + Y * Y + Z * Z; if (q < b) b = q; }
    return 1 - Math.min(1, Math.sqrt(b)); }; }
let _n3, _n2;
/** 3D 64³ RG: R perlin-worley (cụm mây), G worley fbm (mép súp lơ). Lặp vô hạn. */
export function noise3D() {
  if (_n3) return _n3; const N = 64, d = new Uint8Array(N * N * N * 2), v = [4, 8, 16, 32].map((p, i) => vnoise(p, 3 + i)), w = [4, 8, 16].map((p, i) => worley(p, 21 + i));
  for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 2) {
    const x = i / N, y = j / N, z = k / N, f = v[0](x * 4, y * 4, z * 4) * .5 + v[1](x * 8, y * 8, z * 8) * .27 + v[2](x * 16, y * 16, z * 16) * .15 + v[3](x * 32, y * 32, z * 32) * .08;
    const a = w[0](x * 4, y * 4, z * 4), b = w[1](x * 8, y * 8, z * 8), c = w[2](x * 16, y * 16, z * 16), W = a * .55 + b * .3 + c * .15;
    d[o] = 255 * Math.min(1, Math.max(0, f * .62 + W * .55 - .06)); d[o + 1] = 255 * Math.min(1, W * 1.15); }
  const t = _n3 = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** 2D 256² RGBA lặp: R fbm, G worley fbm, B fbm hạt mịn, A nhiễu trắng. */
export function noise2D() {
  if (_n2) return _n2; const N = 256, d = new Uint8Array(N * N * 4), v = [4, 8, 16, 32, 64].map((p, i) => vnoise(p, 40 + i)), w = [6, 12, 24].map((p, i) => worley(p, 60 + i)), r = rng(5);
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const x = i / N, y = j / N, V = v.map((f, n) => f(x * (4 << n), y * (4 << n), .5));
    d[o] = 255 * Math.min(1, Math.max(0, (V[0] * .5 + V[1] * .27 + V[2] * .15 + V[3] * .08 - .5) * 1.5 + .5)); d[o + 1] = 255 * Math.min(1, (w[0](x * 6, y * 6, .5) * .55 + w[1](x * 12, y * 12, .5) * .3 + w[2](x * 24, y * 24, .5) * .15) * 1.2);
    d[o + 2] = 255 * Math.min(1, Math.max(0, (V[2] * .5 + V[3] * .3 + V[4] * .2 - .5) * 1.6 + .5)); d[o + 3] = 255 * r(); }
  const t = _n2 = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/* ---------- 3. Nướng toàn cảnh mây bằng raymarch (một lần lúc tải) ---------- */
const MAP = /* glsl */`
#define PI 3.14159265
vec2 dirToPano( vec3 d, float side ) { float e = asin( clamp( d.y, -1., 1. ) ) + .06; return vec2( atan( d.x * side, d.z * side ) / ( 2. * PI ) + .5, pow( max( e, 0. ) / ( PI * .5 + .06 ), .6667 ) ); }
vec3 panoToDir( vec2 u, float side ) { float a = ( u.x - .5 ) * 2. * PI, e = pow( u.y, 1.5 ) * ( PI * .5 + .06 ) - .06; return vec3( sin( a ) * cos( e ) * side, sin( e ), cos( a ) * cos( e ) * side ); }`;
const FSV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }`;
const BAKE_HEAD = /* glsl */`precision highp sampler3D; varying vec2 vUv; uniform sampler3D tN; uniform vec3 sun; ${MAP}
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float sat( float x ) { return clamp( x, 0., 1. ); }
float hg( float m, float g ) { return ( 1. - g * g ) / pow( 1. + g * g - 2. * g * m, 1.5 ); }`;
// Mây tích hoàng hôn + mây ti. Đơn vị km. R nắng trực tiếp, G trời, B sương xa, A che.
const BAKE_CLEAR = BAKE_HEAD + /* glsl */`
const float R0 = 6360., B0 = 1.15, B1 = 3.5;
float gap = 0.;
float dens( vec3 p, bool hi ) {
  float h = ( length( p + vec3( 0., R0, 0. ) ) - R0 - B0 ) / ( B1 - B0 ); if ( h < 0. || h > 1. ) return 0.;
  float cl = texture( tN, p * vec3( .021, .0, .021 ) + vec3( .13, .37, .71 ) ).r, big = texture( tN, p * vec3( .075, .06, .075 ) + .21 ).r, md = texture( tN, p * .23 ).r;
  float top = mix( .28, 1., smoothstep( .42, .68, cl ) ), prof = smoothstep( 0., .07, h ) * ( 1. - smoothstep( top * .45, top, h ) );
  float d = ( big * .66 + md * .34 ) * ( .55 + .45 * prof ) - mix( .62, .445, smoothstep( .40, .66, cl ) ) - gap - ( 1. - prof ) * .24;
  if ( d <= 0. ) return 0.;
  if ( hi ) { float e = texture( tN, p * .85 + .3 ).g, e2 = texture( tN, p * 2.6 ).g; d -= ( 1. - e ) * .085 + ( 1. - e2 ) * .035; }
  return sat( d * 7. ) * 9.;
}
void main() {
  vec3 rd = panoToDir( vUv, 1. ); float y = max( rd.y, .004 ), L = R0 * y;
  float t0 = sqrt( L * L + 2. * R0 * B0 + B0 * B0 ) - L, t1 = sqrt( L * L + 2. * R0 * B1 + B1 * B1 ) - L; t1 = min( t1, t0 + 26. );
  float m = dot( rd, sun ), ph = .75 * hg( m, .72 ) * .16 + .34 * hg( m, -.12 ) + .12; gap = .10 * smoothstep( .955, .992, m ) + .03 * smoothstep( 30., 60., t0 ); float T = 1., R = 0., G = 0., Z = 0., W = 0.;
  if ( t0 < 95. ) { float dt = ( t1 - t0 ) / float( STEPS ), t = t0 + dt * hash( gl_FragCoord.xy );
    for ( int i = 0; i < STEPS; i++, t += dt ) { vec3 p = rd * t; float d = dens( p, true );
      if ( d > .0 ) { float s = 0., q = .06; for ( int j = 0; j < 5; j++ ) { s += dens( p + sun * q, j < 2 ) * q * .9; q *= 1.95; }
        float h = sat( ( p.y + t * t / ( 2. * R0 ) - B0 ) / ( B1 - B0 ) ), a = 1. - exp( -d * dt ), be = exp( -s * .9 ) + .28 * exp( -s * .2 );
        R += T * a * be * ph * ( 1. - .55 * exp( -d * 1.2 ) ); G += T * a * ( .35 + .65 * h ) * ( .55 + .45 * exp( -d * .3 ) ); Z += T * a * t; W += T * a; T *= 1. - a; if ( T < .01 ) break; } } }
  float A = 1. - T; Z = W > 0. ? Z / W : 0.;
  // mây ti kéo sợi
  float tc = 8.5 / max( rd.y + .03, .03 ); vec2 c = rd.xz * tc; float w = texture( tN, vec3( c * .012, .4 ) ).r;
  c += ( w - .5 ) * 9.; float ci = texture( tN, vec3( c.x * .010 + c.y * .016, c.y * .055 - c.x * .035, .7 ) ).r * .6 + texture( tN, vec3( c.x * .05 + c.y * .05, c.y * .21 - c.x * .13, .2 ) ).r * .4;
  float ca = smoothstep( .50, .80, ci ) * smoothstep( .40, .62, w ) * smoothstep( .05, .28, rd.y ) * .62 * ( 1. - A );
  R += ca * ( .30 + .5 * hg( m, .6 ) * .2 ); G += ca * .75; A += ca;
  gl_FragColor = vec4( R, G, ( 1. - exp( -Z * .028 ) ) * step( .001, W ), A );
}`;
// Siêu bão: thềm mây (shelf) nhiều tầng, tháp súp lơ, đe vươn qua đầu. side=-1: tâm ảnh là -Z. R nắng, G trời, B lõi mưa, A che.
const BAKE_STORM = BAKE_HEAD + /* glsl */`
const vec3 LS = vec3( -.73, .52, .44 ); // nắng xiên để nổi khối
float face( vec3 p ) { // khoảng cách ký hiệu gần đúng (dương = trong mây), km; w = -z
  float w = -p.z, x = p.x, y = p.y - .010 * x * x;
  float lip = 2.1 + .055 * x * x + .22 * sin( x * .7 + 1. ), tier = 0.;
  float a = sat( ( y - .42 ) / 2.2 ), st = y * 2.3 + .35 * sin( x * .55 ); tier = ( fract( st ) - .5 ) * .62 * ( 1. - a * a );
  float f = lip + mix( 0., 2.5, pow( a, .75 ) ) + smoothstep( 2.4, 5.6, y ) * .9 - tier;
  float an = smoothstep( 5.2, 11.0, y ); f = mix( f, -8., an * an * smoothstep( 13., 4., abs( x ) + ( texture( tN, p * vec3( .05, .02, .05 ) ).r - .5 ) * 9. ) );         // cái đe vươn tới trên đầu
  float low = smoothstep( .62, .38, y ); f += low * 2.6;                                 // dưới thềm: hõm tối
  return w - f;
}
float dens( vec3 p, bool hi, out float dist ) {
  float y = p.y, sh = smoothstep( 3.0, 1.0, y ); float k = face( p );
  dist = k; if ( k < -1.9 ) return 0.;
  vec3 q = mix( p, p * vec3( .30, 1.9, .5 ), sh ); float n = texture( tN, q * .078 + .17 ).r * .62 + texture( tN, q * .21 ).g * .38;
  float amp = mix( 4.6, 1.5, sh ); k += ( n - .58 ) * amp;
  if ( hi ) { k += ( texture( tN, mix( p * .62, p * vec3( .3, 1.6, .5 ), sh ) ).g - .5 ) * mix( .80, .30, sh ) + ( texture( tN, p * vec3( 1.35, 1.9, 1.35 ) ).g - .5 ) * mix( .26, .15, sh ); }
  dist = k; return smoothstep( 0., .42, k ) * 7. * smoothstep( .26, .60, y );
}
void main() {
  vec3 rd = panoToDir( vUv, -1. ); float t = .6 + .05 * hash( gl_FragCoord.xy ), T = 1., R = 0., G = 0., B = 0., d, k; bool in_ = false;
  float m = dot( rd, sun );
  for ( int i = 0; i < STEPS * 2; i++ ) {
    vec3 p = rd * t; d = dens( p, true, k );
    if ( d > .01 ) {
      float dt = .09 + t * .008, s = 0., q = .10, kk; for ( int j = 0; j < 5; j++ ) { s += dens( p + LS * q, j < 2, kk ) * q; q *= 1.9; }
      vec3 ou = normalize( vec3( 0., .85, .55 ) ); dens( p + ou * .22, true, kk ); float o1 = exp( -max( kk + .10, 0. ) * 3.2 ); dens( p + ou * .85, true, kk ); float o2 = exp( -max( kk + .35, 0. ) * 1.05 ); dens( p + ou * 2.4, false, kk ); float o3 = exp( -max( kk + .8, 0. ) * .42 );
      float a = 1. - exp( -d * dt * 1.6 ), be = exp( -s * .75 ) + .16 * exp( -s * .16 );
      R += T * a * be * ( .35 + .65 * ( 1. - exp( -d * .6 ) ) ); G += T * a * ( .05 + .95 * o1 * ( .35 + .65 * o2 ) * ( .4 + .6 * o3 ) ) * mix( .55, 1., sat( p.y / 6. ) ); T *= 1. - a; t += dt; if ( T < .012 ) break;
    } else t += clamp( -k * .42, .07 + t * .006, 1.2 );
    if ( t > 24. || p.y > 13. ) break;
  }
  float A = 1. - T, az = abs( atan( rd.x, -rd.z ) ), e = asin( clamp( rd.y, -1., 1. ) );
  float edge = 1. - smoothstep( 1.75, 2.55, az + ( texture( tN, vec3( rd * .9 ) ).r - .5 ) * 1.3 - .25 * sat( e ) ); // tan dần về phía nắng
  // lõi mưa dưới thềm
  float rw = 1. - smoothstep( 1.0, 1.7, az ), rs = texture( tN, vec3( az * 1.3 * sign( rd.x ), e * .25, .3 ) ).r, rain = smoothstep( .20, .015, e + ( rs - .5 ) * .12 ) * rw * .93;
  R *= 1. - rain; G *= 1. - rain; A = A * ( 1. - rain ) + rain; B = rain; A *= edge;
  gl_FragColor = vec4( vec2( R, G ) * edge, B * edge, A );
}`;
function bake(renderer, frag, W, H, steps, sun) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const m = new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: frag, defines: { STEPS: steps }, uniforms: { tN: { value: noise3D() }, sun: { value: sun } }, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(), old = renderer.getRenderTarget(), ac = renderer.autoClear; q.frustumCulled = false; renderer.autoClear = false; rt.scissorTest = true;
  const TX = 4, TY = 4; for (let j = 0; j < TY; j++) for (let i = 0; i < TX; i++) { rt.scissor.set(i * W / TX, j * H / TY, W / TX, H / TY); renderer.setRenderTarget(rt); renderer.render(q, cam); renderer.getContext().flush(); }
  rt.scissorTest = false; renderer.setRenderTarget(old); renderer.autoClear = ac; m.dispose(); q.geometry.dispose(); return rt;
}

/* ---------- 4. Vòm trời ---------- */
const DOME_V = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position = vec4( p.xy, p.w * .9999995, p.w ); }`;
const DOME_F = /* glsl */`
varying vec3 vDir; uniform sampler2D tA, tB, tN; uniform float uTime, uStorm, uFlash, uEnv, uBreak, uK, uFlashAz; uniform vec3 uSunColor, uCam, uZen, uMid;
${FOG_GLSL} ${MAP}
vec4 flow( sampler2D t, vec2 u, vec2 v, float sp ) { // hai pha: mây cuộn mà không trôi mất hình
  float a = fract( uTime * sp ), b = fract( uTime * sp + .5 ); return mix( texture2D( t, u - v * ( a - .5 ) ), texture2D( t, u - v * ( b - .5 ) ), abs( a * 2. - 1. ) ); }
void main() {
  vec3 dir = normalize( vDir ), sun = fogP[0].xyz; float y = dir.y, m = dot( dir, sun ), mp = max( m, 0. );
  vec3 hz = voHaze( normalize( vec3( dir.x, max( y, 0. ) * .6, dir.z ) ) );
  float yy = max( y, 0. ); vec3 sky = mix( uMid, uZen, smoothstep( .08, .75, yy ) );
  sky = mix( sky, fogP[1].rgb * .8, .5 * pow( mp, 5. ) ); vec3 col = mix( hz, sky, 1. - exp( -yy * 5.5 ) );
  vec3 sc = uSunColor * .1; float vis = 1.;
  col += sc * ( .10 * pow( mp, 24. ) + .45 * pow( mp, 220. ) + 1.6 * pow( mp, 2600. ) );
  vec3 disc = sc * 42. * smoothstep( .99990, .99996, m ) * ( 1. - uEnv );
  if ( y > -.05 ) {
    // mây hoàng hôn
    vec2 u = dirToPano( dir, 1. ); vec4 n = texture2D( tN, vec2( u.x * 9., u.y * 5. ) + uTime * .0008 ) - .5;
    vec4 A = flow( tA, u + vec2( uTime * .00006, 0. ), vec2( .0030, .0016 ) * ( .6 + n.r ), .03 );
    float det = texture2D( tN, vec2( u.x * 38., u.y * 16. ) ).g; A *= 1. - .30 * ( 1. - det ) * smoothstep( .9, .2, A.a );
    vec3 lit = uSunColor * ( .105 * A.r ) * ( 1. + 1.6 * pow( mp, 12. ) ) + mix( uMid * .55, uZen * 1.5, .3 ) * A.g * ( 1. - .35 * uStorm );
    lit = mix( lit, hz * A.a, A.b * .8 ); float fade = smoothstep( -.004, .03, y ); A.a *= fade; col = col * ( 1. - A.a ) + lit * fade; disc *= pow( 1. - A.a, 3. );
    // siêu bão phía sau, tới gần dần: phép chiếu lùi uK lần
    float open = uBreak * smoothstep( .55 - .1, .95, dot( dir, normalize( vec3( 0., .9, .55 ) ) ) * .5 + .5 + n.r * .25 );
    vec3 ds = normalize( vec3( dir.x * mix( 1., uK, .45 ), dir.y * uK, dir.z < 0. ? dir.z : dir.z * uK ) ); vec2 v = dirToPano( ds, -1. );
    vec4 q = texture2D( tN, vec2( v.x * 14., v.y * 7. ) - uTime * .002 ) - .5;
    vec4 S = flow( tB, v + q.rb * .0012, vec2( .0024 * sign( .5 - v.x ), .0040 ) * ( .4 + q.g ), .05 ); 
    float dt2 = texture2D( tN, vec2( v.x * 46., v.y * 21. ) + uTime * .003 ).g; float base = smoothstep( .05, .5, ds.y );
    vec3 dark = mix( vec3( .085, .105, .118 ), vec3( .21, .25, .29 ), base ) * mix( 1.8, .44, uStorm );
    float gg = S.g * mix( 1., .35 + 1.05 * S.g, .75 ); vec3 sc2 = gg * dark * ( .72 + .56 * dt2 ) + uSunColor * S.r * mix( .045, .0105, uStorm ) * ( .75 + .5 * dt2 ) * mix( .35, 1., smoothstep( .02, .35, ds.y ) );
    // màn mưa vệt nghiêng, xanh chì
    float az = v.x * 60.; float st = texture2D( tN, vec2( az * .10 + ds.y * 1.2, ds.y * .35 + uTime * .012 ) ).b * .6 + texture2D( tN, vec2( az * .031 - uTime * .0015, ds.y * .1 ) ).r * .7;
    vec3 rc = mix( fogP[3].rgb * 1.15, vec3( .085, .108, .108 ), .6 * uStorm ) * ( .55 + .75 * st ); sc2 = mix( sc2, rc * S.a, clamp( S.b / max( S.a, .01 ), 0., 1. ) );
    // mây tả rách bay thấp trước thềm
    float sd = texture2D( tN, vec2( v.x * 7. + uTime * .004, ds.y * 3.5 + .1 ) ).r * .65 + texture2D( tN, vec2( v.x * 19. + uTime * .009, ds.y * 9. ) ).b * .35;
    float sa = smoothstep( .56, .78, sd ) * smoothstep( .02, .10, ds.y ) * smoothstep( .32, .16, ds.y ) * S.a * .8; sc2 = mix( sc2, vec3( .030, .036, .042 ) * S.a + uSunColor * .0012, sa );
    // chớp trong lòng mây
    float fx = ( v.x - .5 - uFlashAz ) * 9., fy = ( ds.y - .24 ) * 3.2; float gl = exp( -( fx * fx + fy * fy ) ) * ( .35 + 1.4 * S.g ) * ( .5 + dt2 ) + .05 * S.g;
    sc2 += uFlash * vec3( .62, .74, 1. ) * gl * .95 * S.a;
    float sA = S.a * ( 1. - open ); col = mix( col, sc2 / max( S.a, .02 ), sA ); disc *= 1. - sA;
    col += uBreak * uSunColor * .05 * open * ( 1. - open ) * 4.;
  }
  // chân trời hoà vào sương; dưới chân trời là đất cho env
  col = mix( col, hz, smoothstep( .035, -.01, y ) * ( 1. - .75 * fogP[3].w * smoothstep( .15, -.75, dir.z ) ) ); col += disc * step( 0., y );
  col = mix( col, mix( vec3( .10, .075, .045 ), uSunColor * vec3( .016, .012, .007 ), .6 ) * ( 1. - .5 * uStorm ), uEnv * smoothstep( .0, -.12, y ) );
  // tường bụi nuốt cả chân trời
  float L = min( 420., 55. / max( y + .06, .06 ) ), f = 1. - exp( -voFront( dir * L, uCam ) ); col = mix( col, fogP[3].rgb * .8, f * ( 1. - uEnv ) * smoothstep( .75, .1, y ) );
  gl_FragColor = vec4( min( col, vec3( 60. ) ), 1. );
}`;

/* ---------- 5. Sét ---------- */
const BOLT_V = `attribute vec3 a, b; attribute vec4 k; uniform float uAge; varying vec2 vQ; varying float vI; void main(){
 float w = k.x * ( 1. + 14. * step( .5, position.z ) ); vec4 A = modelViewMatrix * vec4( a, 1. ), B = modelViewMatrix * vec4( b, 1. ); vec4 p = mix( A, B, position.y );
 vec2 t = normalize( B.xy / -B.z - A.xy / -A.z + 1e-5 ); w = max( w, -p.z * .0011 * ( position.z > .5 ? 9. : 1. ) ); p.xy += vec2( -t.y, t.x ) * position.x * w; p.xy += t * ( position.y - .5 ) * w * .35;
 vQ = vec2( position.x, position.z ); vI = k.y * step( k.z, uAge / .05 ); gl_Position = projectionMatrix * p; }`;
const BOLT_F = `varying vec2 vQ; varying float vI; uniform float uI; void main(){ float r = abs( vQ.x ), c = vQ.y > .5 ? .035 * pow( max( 1. - r, 0. ), 3. ) : smoothstep( 1., .3, r );
 gl_FragColor = vec4( mix( vec3( .45, .6, 1. ), vec3( 1. ), 1. - vQ.y ) * c * vI * uI, 0. ); }`;

const lerp = (a, b, t) => a + (b - a) * t, clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x, sm = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export async function create(ctx) {
  const { renderer, scene, camera, U } = ctx; let quality = ctx.quality ?? 1;
  const def = (k, v) => (U[k] ??= { value: v });
  def('uTime', 0); def('uWind', new THREE.Vector3(1.5, 0, 5)); def('uStorm', 0); def('uFlash', 0); def('uWet', 0); def('uSunDir', new THREE.Vector3()); def('uSunColor', new THREE.Vector3()); def('uCam', new THREE.Vector3()); def('uFocusS', 0);
  const group = new THREE.Group(); group.name = 'atmosphere';
  const mood = { storm: 0, sunElevation: 11.5, wet: 0, exposure: 1, sun: 1 }, goal = { ...mood }; let rate = .8, autoStorm = true, brk = 0, brkGoal = 0;
  const sunDir = new THREE.Vector3(), setSun = (deg) => { const e = deg * Math.PI / 180, h = Math.hypot(.25, 1); sunDir.set(-.25 / h * Math.cos(e), Math.sin(e), Math.cos(e) / h); U.uSunDir.value.copy ? U.uSunDir.value.copy(sunDir) : 0; }; setSun(mood.sunElevation);

  // toàn cảnh mây
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|llvmpipe|software/i.test(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '');
  const W = ctx.skySize || (quality >= 3 ? 6144 : soft ? 2048 : [1536, 3072, 4096][quality]), ST = quality >= 3 ? 72 : soft ? 40 : [36, 52, 64][quality];
  const bs = sunDir.clone(), rA = bake(renderer, BAKE_CLEAR, W, W / 4, ST, bs), rB = bake(renderer, BAKE_STORM, W, W / 4, ST, bs);

  const loc = { uEnv: { value: 0 }, uBreak: { value: 0 }, uK: { value: 3 }, uFlashAz: { value: 0 }, uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() } };
  const domeMat = new THREE.ShaderMaterial({ vertexShader: DOME_V, fragmentShader: DOME_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ...loc, tA: { value: rA.texture }, tB: { value: rB.texture }, tN: { value: noise2D() }, fogP: { value: fogP }, uTime: U.uTime, uStorm: U.uStorm, uFlash: U.uFlash, uSunColor: U.uSunColor, uCam: U.uCam } });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), domeMat); dome.frustumCulled = false; dome.renderOrder = 900; dome.name = 'sky'; group.add(dome);   // vẽ sau vật đặc: chỉ tô phần trời còn trống

  // đèn
  const sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0x9fb8cf, 0x4a3a28, .25); group.add(sun, sun.target, hemi);
  const sh = sun.shadow, cam = sh.camera; cam.near = 1; cam.far = 330; sh.bias = -.0004; sh.normalBias = .07; sh.radius = 1.6;
  const X = 34, Y = 23, focus = new THREE.Vector3(0, 0, 0), R = new THREE.Vector3(), Up = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0), c3 = new THREE.Vector3(), foc = { x: 0, y: 0, z: 0, yaw: 0 };
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.fog = new THREE.FogExp2(0xb08a5c, .0011); group.traverse((o) => { o.matrixAutoUpdate = o === sun || o === sun.target; });

  // env từ chính vòm trời
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envDome = new THREE.Mesh(dome.geometry, domeMat); envDome.frustumCulled = false; envScene.add(envDome); let envRT = null, envStorm = -9, envBrk = 0;
  function bakeEnv() { const oldFar = domeMat.depthTest, fl = U.uFlash.value; loc.uEnv.value = 1; U.uFlash.value = 0; domeMat.depthTest = false; const n = pm.fromScene(envScene, 0, .1, 10, { size: quality > 1 ? 256 : 128 }); domeMat.depthTest = oldFar; loc.uEnv.value = 0; U.uFlash.value = fl; envRT?.dispose(); envRT = n; scene.environment = n.texture; envStorm = mood.storm; envBrk = brk; }

  // sét
  const MAXS = 420, bg = new THREE.InstancedBufferGeometry(), bp = []; for (const z of [1, 0]) bp.push(-1, 0, z, 1, 0, z, 1, 1, z, -1, 0, z, 1, 1, z, -1, 1, z);
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); const bA = new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 3), 3), bB = new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 3), 3), bK = new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 4), 4); bg.setAttribute('a', bA); bg.setAttribute('b', bB); bg.setAttribute('k', bK); bg.instanceCount = 0;
  const boltU = { uAge: { value: 9 }, uI: { value: 0 } }, bolt = new THREE.Mesh(bg, new THREE.ShaderMaterial({ vertexShader: BOLT_V, fragmentShader: BOLT_F, uniforms: boltU, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide }));
  bolt.frustumCulled = false; bolt.renderOrder = 950; bolt.visible = false; bolt.matrixAutoUpdate = false; group.add(bolt);
  let seed = 77, strikeT = -99, strikePow = 0, now = 0, seg = 0, nextAmb = 3, ambT = -99, ambP = 0; const rnd = rng(911);
  function branch(ax, ay, az, bx, by, bz, w, I, depth, r, delay) {
    const n = depth === 0 ? 7 : depth === 1 ? 5 : 4; let pts = [[ax, ay, az], [bx, by, bz]], amp = Math.hypot(bx - ax, by - ay, bz - az) * .11;
    for (let k = 0; k < n - (depth ? 1 : 0) - 0; k++) { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i]; q.push([(p0[0] + p1[0]) / 2 + (r() - .5) * 2 * amp, (p0[1] + p1[1]) / 2 + (r() - .5) * .8 * amp, (p0[2] + p1[2]) / 2 + (r() - .5) * 2 * amp], p1); } pts = q; amp *= .54; if (pts.length > 100) break; }
    const L = pts.length - 1; for (let i = 0; i < L && seg < MAXS; i++, seg++) { const u = i / L, wi = w * (depth ? 1 - .8 * u : 1); bA.array.set(pts[i], seg * 3); bB.array.set(pts[i + 1], seg * 3); bK.array.set([wi, I * (depth ? 1 - .7 * u : 1), delay + u * (depth ? .5 : 1), 0], seg * 4); }
    if (depth < 2) { const m = depth === 0 ? 7 : 2; for (let i = 0; i < m; i++) { const j = 4 + (r() * (L - 8) | 0), p = pts[Math.max(0, Math.min(L, j))]; if (!p) continue; const len = Math.hypot(bx - ax, by - ay, bz - az) * (.14 + .28 * r()) * (depth ? .8 : 1), g = r() * 6.283; branch(p[0], p[1], p[2], p[0] + Math.cos(g) * len * .75, p[1] - len * (.35 + .5 * r()), p[2] + Math.sin(g) * len * .75, w * .45, I * .4, depth + 1, r, delay + j / L * .8); } }
  }
  const env = (a) => a < 0 || a > .95 ? 0 : a < .05 ? .35 * a / .05 : Math.exp(-(a - .05) * 7) + (a > .16 ? .75 * Math.exp(-(a - .16) * 11) : 0) + (a > .33 ? .5 * Math.exp(-(a - .33) * 6) : 0);

  const col = new THREE.Color(), HAZE = [new THREE.Color(.36, .34, .34), new THREE.Color(.20, .195, .19)], SUNIN = [new THREE.Color(.80, .47, .24), new THREE.Color(.66, .35, .17)], STORM = [new THREE.Color(.20, .19, .19), new THREE.Color(.050, .052, .053)];
  const ZEN = [new THREE.Color(.055, .135, .29), new THREE.Color(.045, .075, .115)], MID = [new THREE.Color(.30, .42, .54), new THREE.Color(.19, .205, .215)];
  const put = (o, a, b, t, m = 1) => { fogP[o] = lerp(a.r, b.r, t) * m; fogP[o + 1] = lerp(a.g, b.g, t) * m; fogP[o + 2] = lerp(a.b, b.b, t) * m; };
  let lastEl = -1;
  function apply(st) {
    const s = mood.storm; if (mood.sunElevation !== lastEl) { lastEl = mood.sunElevation; setSun(lastEl); }
    U.uStorm.value = s; U.uWet.value = mood.wet; ctx.exposure = mood.exposure;
    const I = lerp(7.4, 5.4, s) * mood.sun; const low = clamp01((14 - mood.sunElevation) / 12); col.setRGB(1, lerp(.76, .60, low), lerp(.50, .30, low)); sun.color.copy(col); sun.intensity = I; const sc = U.uSunColor.value; sc.isColor ? sc.setRGB(col.r * I, col.g * I, col.b * I) : sc.set(col.r * I, col.g * I, col.b * I);
    const f = U.uFlash.value; hemi.intensity = .45 + f * .7; hemi.color.setRGB(lerp(.35, .7, f), lerp(.48, .82, f), lerp(.62, 1, f)); scene.environmentIntensity = lerp(1.35, 1.2, s) * (1 + f * .3);
    fogP[0] = sunDir.x; fogP[1] = sunDir.y; fogP[2] = sunDir.z; fogP[3] = 1; put(4, SUNIN[0], SUNIN[1], s, .08 + .92 * mood.sun); fogP[7] = api.fog.density * (1 + .9 * s); put(8, HAZE[0], HAZE[1], s); fogP[11] = api.fog.falloff;
    put(12, STORM[0], STORM[1], s, 1); fogP[12] += f * .016; fogP[13] += f * .021; fogP[14] += f * .03; fogP[15] = lerp(.35, 1, sm(0, .6, s)); 
    loc.uZen.value.lerpColors(ZEN[0], ZEN[1], s); loc.uMid.value.lerpColors(MID[0], MID[1], s); loc.uK.value = lerp(3.1, 1, Math.pow(s, .8)); loc.uBreak.value = brk;
    scene.fog.color.setRGB(fogP[8], fogP[9], fogP[10]); scene.fog.density = fogP[7];
    // mặt trước tường bão
    if (st && st.stormS !== undefined && st.stormS > -900) { const a = frame(Math.max(-158, st.stormS), foc), nx = Math.sin(a.yaw), nz = Math.cos(a.yaw), over = Math.min(0, st.stormS + 158); fogP[16] = nx; fogP[17] = nz; fogP[18] = a.x * nx + a.z * nz + over - 4; fogP[19] = .30 * (1 - brk); } else { fogP[16] = 0; fogP[17] = 1; fogP[18] = -1e5; fogP[19] = 0; }
  }
  function placeSun() { // bám sát, nhảy theo texel để bóng không rung
    const tx = 2 * X / sh.mapSize.x, ty = 2 * Y / sh.mapSize.y; c3.copy(focus); c3.z += 26; c3.y += 3;
    R.crossVectors(Yv, sunDir).normalize(); Up.crossVectors(sunDir, R).normalize(); const a = c3.dot(R), b = c3.dot(Up); c3.addScaledVector(R, Math.round(a / tx) * tx - a).addScaledVector(Up, Math.round(b / ty) * ty - b);
    sun.target.position.copy(c3); sun.position.copy(c3).addScaledVector(sunDir, 190); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  }
  const api = {
    group, sun, hemi, sunDir, mood, fog: { density: .00068, falloff: .011 },
    setFocus(v) { focus.copy(v); },
    /** Đổi không khí: storm 0..1 (null = tự tính theo khoảng cách bão), sunElevation độ, wet, exposure, sun (hệ số nắng), time = giây chuyển, now = nhảy ngay. */
    setMood(m) { if ('storm' in m) { autoStorm = m.storm === null; if (!autoStorm) goal.storm = m.storm; } for (const k of ['sunElevation', 'wet', 'exposure', 'sun']) if (m[k] !== undefined) goal[k] = m[k]; if (m.time) rate = 3 / m.time; if (m.now) { Object.assign(mood, goal); if (scene.environment) { apply(api._st); bakeEnv(); } } },
    /** Sét đánh xuống p (Vector3 hoặc [x,y,z]); power 0..1. */
    lightning(p, power = 1) { const x = p.x ?? p[0], y = p.y ?? p[1], z = p.z ?? p[2], r = rng(seed++ * 7919); seg = 0; const H = 190; branch(x + (r() - .5) * 90, y + H, z - 30 * r() - 10, x, y, z, .16, 1, 0, r, 0); bg.instanceCount = seg; bA.needsUpdate = bB.needsUpdate = bK.needsUpdate = true; strikeT = now; strikePow = power; const dx = x - U.uCam.value.x, dz = z - U.uCam.value.z; loc.uFlashAz.value = Math.max(-.3, Math.min(.3, Math.atan2(-dx, -dz) / 6.283)); },
    /** Bão tách ra (0..1) cho cảnh cuối. */
    breakOpen(k = 1) { brkGoal = k; },
    update(dt = 0, t = U.uTime.value, st) {
      if (t < now - .5) { strikeT = ambT = -99; } now = t; api._st = st; U.uTime.value = t; const g = 1 - Math.exp(-rate * dt);
      if (autoStorm && st && st.stormS !== undefined && st.focusS !== undefined) goal.storm = lerp(.12, 1, 1 - sm(25, 170, st.focusS - st.stormS));
      for (const k in mood) mood[k] = Math.abs(goal[k] - mood[k]) < 1e-4 ? goal[k] : lerp(mood[k], goal[k], g); brk = lerp(brk, brkGoal, 1 - Math.exp(-.7 * dt));
      camera.getWorldPosition(U.uCam.value);
      // chớp xa ngẫu nhiên theo mức bão
      if (t > nextAmb || nextAmb - t > 30) { if (mood.storm > .2 && t > nextAmb) { ambT = t; ambP = .10 + .20 * rnd() * mood.storm; if (t - strikeT > 1.2) loc.uFlashAz.value = (rnd() - .5) * .34; } nextAmb = t + (1.2 + 5 * rnd()) * lerp(2.2, .8, mood.storm); }
      const a = t - strikeT, e = env(a) * strikePow; U.uFlash.value = Math.min(1, e + env(t - ambT) * ambP * (1 - brk)); bolt.visible = a >= 0 && a < .7; boltU.uAge.value = Math.max(a, 0); boltU.uI.value = 26 * Math.min(1.2, env(a) + (a < .06 ? .5 : 0)) * strikePow;
      apply(st); placeSun(); if (Math.abs(mood.storm - envStorm) > .22 || Math.abs(brk - envBrk) > .4 || !envRT) bakeEnv();
    },
    setQuality(q) { quality = q; const n = [0, 2048, 2048, 4096][q]; renderer.shadowMap.enabled = q > 0; sun.castShadow = q > 0; if (n && sh.mapSize.x !== n) { sh.mapSize.set(n, n); sh.map?.dispose(); sh.map = null; } cam.left = -X; cam.right = X; cam.top = Y; cam.bottom = -Y; cam.updateProjectionMatrix(); },
  };
  api.setQuality(quality); ctx.atmosphere = api; apply(); if (U.uCam.value.copy) camera.getWorldPosition(U.uCam.value); bakeEnv(); placeSun();
  return api;
}
