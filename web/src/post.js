// Hậu kỳ HDR: MSAA + depth -> (SSAO nửa độ phân giải) -> (DOF, chỉ phim) -> bloom 5 tầng -> tia nắng 1/4 -> 1 pass tổng hợp (motion blur theo ngựa, màu phim).
import * as THREE from 'three';
import { noise2D } from './atmosphere.js';

const VS = `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }`;
const HEAD = `precision highp float; varying vec2 vUv; float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); } float lum( vec3 c ) { return dot( c, vec3( .2126, .7152, .0722 ) ); }\n`;
const POS = `uniform sampler2D tD; uniform mat4 uPI; vec3 vpos( vec2 u ) { vec4 p = uPI * vec4( vec3( u, texture2D( tD, u ).r ) * 2. - 1., 1. ); return p.xyz / p.w; }\n`;
const AO = HEAD + POS + /* glsl */`uniform mat4 uP; uniform vec2 uR;
void main(){ float d = texture2D( tD, vUv ).r; if ( d > .999999 ) { gl_FragColor = vec4( 1. ); return; } vec3 p = vpos( vUv ); if ( p.z < -90. ) { gl_FragColor = vec4( 1. ); return; } vec2 e = 1. / uR;
 vec3 a1 = vpos( vUv + vec2( e.x, 0. ) ) - p, a2 = p - vpos( vUv - vec2( e.x, 0. ) ), b1 = vpos( vUv + vec2( 0., e.y ) ) - p, b2 = p - vpos( vUv - vec2( 0., e.y ) );
 vec3 n = normalize( cross( abs( a1.z ) < abs( a2.z ) ? a1 : a2, abs( b1.z ) < abs( b2.z ) ? b1 : b2 ) ); float rad = .55, o = 0., ph = ign( gl_FragCoord.xy ) * 6.283, pr = min( rad * uP[1][1] / -p.z * .5, .12 );
 for ( int i = 0; i < N; i++ ) { float r = ( float( i ) + .5 ) / float( N ), a = ph + float( i ) * 2.39996; vec3 v = vpos( vUv + vec2( cos( a ) * uR.y / uR.x, sin( a ) ) * r * pr ) - p; float l2 = dot( v, v ); o += max( dot( n, v ) - .02 - .0025 * -p.z, 0. ) / ( l2 + .03 ) * smoothstep( rad * rad * 1.6, 0., l2 ); }
 gl_FragColor = vec4( clamp( 1. - o * 1.15 / float( N ) * rad * 2., 0., 1. ) ); }`;
const DOF = HEAD + POS + /* glsl */`uniform sampler2D tS; uniform vec2 uR; uniform float uF, uAp; float coc( vec2 u ) { float z = -vpos( u ).z; return clamp( ( z - uF ) / max( z, .1 ) * uAp, -1., 1. ) * 14.; }
void main(){ float c0 = coc( vUv ); vec3 s = texture2D( tS, vUv ).rgb; float w = 1., ph = ign( gl_FragCoord.xy ) * 6.283, R = 14. * uR.y / 1080.; vec2 e = 1. / uR; s = min( s, 24. );
 for ( int i = 0; i < N; i++ ) { float r = sqrt( ( float( i ) + .5 ) / float( N ) ), a = ph + float( i ) * 2.39996; vec2 u = vUv + vec2( cos( a ), sin( a ) ) * r * R * e; float c = coc( u ); float cc = c > c0 ? min( abs( c ), abs( c0 ) + 1. ) : abs( c ); float k = smoothstep( r * 14. - 1.5, r * 14. + .5, cc ); s += min( texture2D( tS, u ).rgb, 24. ) * k; w += k; } gl_FragColor = vec4( s / w, 1. ); }`;
// bloom: xuống 13 mẫu (tầng đầu khử đốm sáng), lên lều 3x3
const DOWN = HEAD + `uniform sampler2D tS; uniform vec2 uE; uniform float uFirst; vec3 t( float x, float y ) { vec3 c = texture2D( tS, vUv + vec2( x, y ) * uE ).rgb; return dot( c, c ) < 1e9 ? min( c, 40. ) : vec3( 0. ); }
void main(){ vec3 a = t( -1., -1. ), b = t( 1., -1. ), c = t( -1., 1. ), d = t( 1., 1. ), e = t( 0., 0. ); if ( uFirst > .5 ) { vec4 w = 1. / ( 1. + vec4( lum( a ), lum( b ), lum( c ), lum( d ) ) ); float we = 1. / ( 1. + lum( e ) ); vec3 r = ( a * w.x + b * w.y + c * w.z + d * w.w + e * we ) / ( w.x + w.y + w.z + w.w + we ); float l = lum( r ); gl_FragColor = vec4( r * smoothstep( 1.1, 3.4, l ) , 1. ); }
 else { vec3 g = t( -2., 0. ) + t( 2., 0. ) + t( 0., -2. ) + t( 0., 2. ); gl_FragColor = vec4( ( a + b + c + d ) * .155 + e * .14 + g * .06, 1. ); } }`;
const UP = HEAD + `uniform sampler2D tS; uniform vec2 uE; uniform float uK; vec3 t( float x, float y ) { return texture2D( tS, vUv + vec2( x, y ) * uE ).rgb; }
void main(){ gl_FragColor = vec4( ( t( 0., 0. ) * 4. + ( t( -1., 0. ) + t( 1., 0. ) + t( 0., -1. ) + t( 0., 1. ) ) * 2. + t( -1., -1. ) + t( 1., -1. ) + t( -1., 1. ) + t( 1., 1. ) ) / 16. * uK, 1. ); }`;
// tia nắng: lấy mặt nạ trời sáng rồi quét về phía mặt trời, hai lượt
const RAY = HEAD + `uniform sampler2D tS, tD; uniform vec2 uSun; uniform float uLen, uMask, uAsp; void main(){ vec2 d = ( uSun - vUv ) * uLen / float( N ), u = vUv + d * ign( gl_FragCoord.xy ); vec3 s = vec3( 0. );
 for ( int i = 0; i < N; i++, u += d ) { vec3 c = texture2D( tS, u ).rgb; if ( uMask > .5 ) { vec2 q = ( u - uSun ) * vec2( uAsp, 1. ); c = clamp( c - 1.1, 0., 3. ) * step( .999999, texture2D( tD, u ).r ) * exp( -dot( q, q ) * 9. ) * step( 0., u.y ) * step( u.y, 1. ); } s += c; } gl_FragColor = vec4( s / float( N ), 1. ); }`;
const COMP = HEAD + POS + /* glsl */`
uniform sampler2D tS, tB, tR, tA, tN; uniform vec2 uRes, uSun; uniform mat4 uV2W, uPrevVP; uniform vec3 uCam; uniform vec4 uMP[12]; uniform vec3 uMV[12];
uniform float uMN, uBlur, uShut, uRadial, uBloom, uRays, uAO, uExp, uCon, uSat, uVig, uGrain, uCA, uTime, uFade, uFlashP, uBox, uRain, uFlare, uWarm, uAspT;
vec3 agx( vec3 c ) { // AgX (xấp xỉ đa thức) rồi tăng tương phản/độ no kiểu phim
  c = mat3( .842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104 ) * c;
  c = clamp( ( log2( max( c, 1e-10 ) ) + 12.47393 ) / 16.5, 0., 1. ); vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232; return c; }
vec3 agxOut( vec3 c ) { c = mat3( 1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116 ) * c; return clamp( c, 0., 1. ); }
void main(){
  vec2 uv = vUv, c = uv - .5; float asp = uRes.x / uRes.y, wetL = 0.;
#ifdef LENS
  if ( uRain > .01 ) { for ( int k = 0; k < 2; k++ ) { float sc = k == 0 ? 7. : 15.; vec2 g = vec2( uv.x * asp, uv.y ) * sc; g.y += float( k ) * .37; vec2 id = floor( g ), f = fract( g ) - .5; vec4 h = texture2D( tN, ( id + .5 + float( k ) * 31. ) / 256. ), h2 = texture2D( tN, ( id.yx + 77.5 ) / 256. ); float per = 3. + 4. * h.a, tt = uTime / per + h2.a, l = fract( tt ); vec2 o = ( vec2( h.a, h2.a ) - .5 ) * .5; o.y -= l * l * .25 * ( 1. - float( k ) ); vec2 q = ( f - o ) * vec2( 1., .8 ); float rr = .10 + .16 * fract( h.a * 17. ), r = length( q ) / rr; float on = step( fract( h.a * 7.7 + floor( tt ) * .37 ), uRain * .17 ) * smoothstep( 1., .6, l ); float m = smoothstep( 1., .45, r ) * on; uv -= q * m * .55 * ( .4 + r * r ) / vec2( asp, 1. ) * ( k == 0 ? .8 : .5 ); wetL = max( wetL, m * r * .5 ); } }
#endif
  vec2 vel = c * uRadial * dot( c, c ) * -.16; float d0 = texture2D( tD, uv ).r;
  if ( uShut > 0. ) { vec4 vp = uPI * vec4( vec3( uv, d0 ) * 2. - 1., 1. ); vp /= vp.w; vec3 w = ( uV2W * vp ).xyz; 
    for ( int i = 0; i < 12; i++ ) { if ( float( i ) >= uMN ) break; vec3 q = ( w - uMP[i].xyz ) * vec3( 1., .95, 1. ); w -= uMV[i] * smoothstep( 1.15, .8, length( q ) / max( uMP[i].w, .001 ) ) * step( .001, uMP[i].w ); }
    vec4 pp = uPrevVP * vec4( w, 1. ); if ( pp.w > 0. ) { vec2 v = uv - ( pp.xy / pp.w * .5 + .5 ); vel += v * uShut * step( d0, .999999 ); } }
  float vl = length( vel * vec2( asp, 1. ) ); vel *= min( 1., .045 / max( vl, 1e-5 ) );
  vec2 ca = c * dot( c, c ) * uCA * .012; float j = ign( gl_FragCoord.xy + 5.588 * mod( uTime * 60., 64. ) ) - .5; vec3 s = vec3( 0. );
  for ( int i = 0; i < TAPS; i++ ) { float k = ( float( i ) + .5 + j ) / float( TAPS ) - .5; vec2 u = uv + vel * k;
#ifdef CA3
    s += vec3( texture2D( tS, u + ca ).r, texture2D( tS, u ).g, texture2D( tS, u - ca ).b );
#else
    s += min( texture2D( tS, u ).rgb, 40. );
#endif
  } s /= float( TAPS );
#ifdef USE_AO
  { vec2 e = 1.5 / uRes; float z = vpos( uv ).z, a = 0., w = 0.; for ( int i = 0; i < 9; i++ ) { vec2 o = vec2( float( i % 3 ) - 1., float( i / 3 ) - 1. ) * e * 1.6; float zz = vpos( uv + o ).z, k = exp( -abs( zz - z ) * 3. ) + 1e-4; a += texture2D( tA, uv + o ).r * k; w += k; } a = mix( 1., a / w, uAO ); s *= mix( vec3( a ), vec3( 1. ), clamp( lum( s ) * .35, 0., .75 ) ) ; }
#endif
  vec3 bl = texture2D( tB, uv ).rgb; s += bl * uBloom * ( 1. + 1.6 * wetL );
#ifdef RAYS
  s += texture2D( tR, uv ).rgb * uRays;
  if ( uFlare > .002 ) { vec2 ax = ( uSun - .5 ), p; vec3 fl = vec3( 0. ); for ( int i = 0; i < 3; i++ ) { float k = i == 0 ? -.45 : i == 1 ? -.95 : .35, r = i == 0 ? .055 : i == 1 ? .13 : .03; p = ( uv - .5 - ax * k ) * vec2( asp, 1. ); float l = length( p ) / r; fl += ( smoothstep( 1., .85, l ) * ( .25 + .75 * l * l * l ) ) * ( i == 0 ? vec3( .5, .8, .55 ) : i == 1 ? vec3( .9, .45, .25 ) : vec3( .4, .6, 1. ) ) * .035; }
    p = ( uv - uSun ) * vec2( asp, 1. ); fl += vec3( 1., .62, .3 ) * exp( -abs( p.y ) * 190. ) * exp( -abs( p.x ) * 3.2 ) * .16; float dirt = texture2D( tN, uv * vec2( asp, 1. ) * 1.3 ).g * texture2D( tN, uv * 3.1 + .3 ).r; fl += bl * smoothstep( .28, .7, dirt ) * .30; s += fl * uFlare; }
#endif
  { float pk = max( s.r, max( s.g, s.b ) ) * uExp; if ( pk > 2. ) s *= ( 2. + ( pk - 2. ) / ( 1. + ( pk - 2. ) * .28 ) ) / pk; }
  s = s * uExp + uFlashP * vec3( .75, .85, 1. ); s *= 1. - uVig * smoothstep( .12, .95, dot( c * vec2( 1.05, 1.2 ), c * vec2( 1.05, 1.2 ) ) * 2.2 );
  float L = lum( s ); s = max( mix( vec3( L ), s, uSat ), 0. ); 
  vec3 x = agx( s ); float l = lum( x ); // chia tông trong không gian log: bóng xanh ngọc, sáng vàng
  x += ( vec3( -.020, .004, .017 ) * smoothstep( .52, .05, l ) + vec3( .030, .008, -.026 ) * smoothstep( .38, .85, l ) ) * uWarm; x = clamp( x, 0., 1. ); x = mix( x, x * x * ( 3. - 2. * x ), uCon ); l = lum( x ); x = max( mix( vec3( l ), x, 1.22 ), 0. );
  float gx = max( x.g - max( x.r * .97, x.b ), 0. ); x += vec3( .30, -.42, .02 ) * gx; // lá bớt chói, ngả vàng ô liu
  x = agxOut( x ); float gr = texture2D( tN, gl_FragCoord.xy / 256. + fract( vec2( 1.7, 2.3 ) * floor( uTime * 24. ) * .381966 ) ).a - .5; x += gr * uGrain * ( .35 + 1.3 * sqrt( l ) * ( 1. - l ) ) + ( ign( gl_FragCoord.xy ) - .5 ) / 255.;
  x *= 1. - uFade; if ( uBox > 0. ) { float h = mix( 1., asp / uAspT, uBox ); x *= step( abs( vUv.y - .5 ) * 2., h ); }
  gl_FragColor = vec4( x, 1. ); // đầu ra AgX đã ở gamma hiển thị
}`;

export function createPost(renderer, scene, camera, ctx = {}) {
  let q = ctx.quality ?? 1, W = 1280, H = 720; const U = ctx.U || {}, V = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() }), n1 = (v) => ({ value: v });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const mesh = new THREE.Mesh(tri), qs = new THREE.Scene(), qc = new THREE.Camera(); mesh.frustumCulled = false; qs.add(mesh); qs.matrixAutoUpdate = false;
  const mat = (fs, uniforms, defines = {}, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const uPI = { value: new THREE.Matrix4() }, uP = { value: new THREE.Matrix4() }, tD = V(), tS = V(), uRes = v2(), uSun = v2(), uAsp = n1(1.78);
  const params = {
    exposure: 1.02, bloom: .07, rays: .13, contrast: .40, saturation: 1.02, warm: .7, vignette: .26, grain: .025, ca: .2, ao: .85, flare: .22, adapt: .30,
    speed: 0, shutter: .5, focus: 6, aperture: 0, letterbox: 0, letterboxAspect: 2.39, fade: 0, flash: 0, rainLens: null, sunDir: null };
  const M = {
    ao: mat(AO, { tD, uPI, uP, uR: v2() }, { N: 10 }), dof: mat(DOF, { tD, tS: V(), uPI, uR: uRes, uF: n1(6), uAp: n1(0) }, { N: 44 }),
    down: mat(DOWN, { tS: V(), uE: v2(), uFirst: n1(0) }), up: mat(UP, { tS: V(), uE: v2(), uK: n1(1) }, {}, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }),
    ray: mat(RAY, { tS: V(), tD, uSun, uLen: n1(.5), uMask: n1(1), uAsp }, { N: 10 }),
    comp: mat(COMP, { tS, tB: V(), tR: V(), tA: V(), tN: { value: noise2D() }, tD, uPI, uRes, uSun, uV2W: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uMP: { value: new Float32Array(48) }, uMV: { value: new Float32Array(36) },
      uMN: n1(0), uBlur: n1(0), uShut: n1(0), uRadial: n1(0), uBloom: n1(0), uRays: n1(0), uAO: n1(0), uExp: n1(1), uCon: n1(0), uSat: n1(1), uVig: n1(0), uGrain: n1(0), uCA: n1(0), uTime: n1(0), uFade: n1(0), uFlashP: n1(0), uBox: n1(0), uRain: n1(0), uFlare: n1(0), uWarm: n1(1), uAspT: n1(2.39) }, { TAPS: 6 }) };
  let rtS, rtF, rtAO, rtR = [], mips = []; const hf = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  function free() { rtS?.depthTexture?.dispose(); for (const r of [rtS, rtF, rtAO, ...rtR, ...mips]) r?.dispose(); rtF = rtAO = null; rtR = []; mips = []; }
  function alloc() {
    free(); const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; rtS = hf(W, H, { depthBuffer: true, depthTexture: d, samples: [2, 4, 4, 8][q] });
    if (q >= 2) rtAO = hf(W / 2, H / 2, { type: THREE.UnsignedByteType, format: THREE.RedFormat }); if (q >= 3 || ctx.film) rtF = hf(W, H); if (q >= 1) rtR = [hf(W / 4, H / 4), hf(W / 4, H / 4)];
    const n = q === 0 ? 4 : q === 1 ? 5 : 6; for (let i = 0, w = W / 2, h = H / 2; i < n && h > 4; i++, w /= 2, h /= 2) mips.push(hf(w, h)); uRes.value.set(W, H); uAsp.value = W / H;
    const D = M.comp.defines, set = (k, on, v = '') => { if (on) D[k] = v; else delete D[k]; }; D.TAPS = ctx.film ? 18 : [1, 6, 8, 18][q]; set('RAYS', q >= 1); set('USE_AO', q >= 2); set('CA3', q >= 1); set('LENS', q >= 3); M.comp.needsUpdate = true; M.ao.defines.N = q >= 3 ? 20 : 10; M.ao.needsUpdate = true; hist = false;
  }
  const pass = (m, rt) => { mesh.material = m; renderer.setRenderTarget(rt); renderer.render(qs, qc); };
  let hist = false, expo = 1; const pv = new THREE.Matrix4(), vp = new THREE.Matrix4(), s3 = new THREE.Vector3(), s4 = new THREE.Vector4(), info = { calls: 0, triangles: 0 }; let cutFlag = false;
  const post = {
    params, info, scene: null,                                        // scene: cảnh thay thế (phòng chụp)
    /** Gọi khi cắt cảnh để motion blur không kéo vệt. */
    cut() { cutFlag = true; },
    setSize(w, h, dpr = 1) { const nw = Math.round(w * dpr), nh = Math.round(h * dpr); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); if (nw !== W || nh !== H || !rtS) { W = nw; H = nh; alloc(); } },
    setQuality(n) { if (n !== q || !rtS) { q = n; alloc(); } },
    render(dt = 1 / 60, target = null) {
      if (!rtS) alloc(); const p = params, C = M.comp.uniforms, ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(rtS); renderer.render(post.scene || scene, camera); info.calls = renderer.info.render.calls; info.triangles = renderer.info.render.triangles; renderer.autoClear = false;
      tD.value = rtS.depthTexture; uP.value.copy(camera.projectionMatrix); uPI.value.copy(camera.projectionMatrixInverse); let src = rtS.texture;
      // vị trí mặt trời trên màn hình
      const sd = p.sunDir || U.uSunDir?.value; let sunOn = 0; if (sd) { s3.set(sd.x, sd.y, sd.z).transformDirection(camera.matrixWorldInverse); if (s3.z < -.02) { s4.set(s3.x, s3.y, s3.z, 1).applyMatrix4(camera.projectionMatrix); uSun.value.set(s4.x / s4.w * .5 + .5, s4.y / s4.w * .5 + .5); const ex = Math.max(0, Math.abs(uSun.value.x - .5) - .5, Math.abs(uSun.value.y - .5) - .5); sunOn = Math.max(0, 1 - ex * 2.2) * Math.min(1, -s3.z * 3); } }
      if (rtAO && p.ao > 0) { M.ao.uniforms.uR.value.set(W / 2, H / 2); pass(M.ao, rtAO); C.tA.value = rtAO.texture; }
      if (rtF && p.aperture > 0) { const D = M.dof.uniforms; D.tS.value = src; D.uF.value = p.focus; D.uAp.value = p.aperture; pass(M.dof, rtF); src = rtF.texture; }
      const d = M.down.uniforms, u = M.up.uniforms; let from = src, fw = W, fh = H; for (let i = 0; i < mips.length; i++) { d.tS.value = from; d.uE.value.set(1 / fw, 1 / fh); d.uFirst.value = i ? 0 : 1; pass(M.down, mips[i]); from = mips[i].texture; fw = mips[i].width; fh = mips[i].height; }
      for (let i = mips.length - 1; i > 0; i--) { u.tS.value = mips[i].texture; u.uE.value.set(1 / mips[i].width, 1 / mips[i].height); u.uK.value = .92; pass(M.up, mips[i - 1]); }
      const rays = rtR.length && sunOn > .01 ? p.rays * sunOn : 0; if (rays > 0) { const r = M.ray.uniforms; r.tS.value = src; r.uMask.value = 1; r.uLen.value = .22; pass(M.ray, rtR[0]); r.tS.value = rtR[0].texture; r.uMask.value = 0; r.uLen.value = .75; pass(M.ray, rtR[1]); }
      C.tS.value = src; C.tB.value = mips[0].texture; C.tR.value = rtR[1]?.texture || mips[0].texture; C.uBloom.value = p.bloom; C.uRays.value = rays; C.uFlare.value = rays > 0 ? p.flare * sunOn * sunVis() : 0; C.uAO.value = p.ao; { const g = post.scene || !sd ? 0 : Math.max(0, -s3.z), w = 1 - p.adapt * Math.pow(g, 3); expo = hist && !cutFlag ? expo + (w - expo) * Math.min(1, dt * 2.5) : w; } C.uExp.value = p.exposure * (ctx.exposure ?? 1) * expo; C.uCon.value = p.contrast; C.uSat.value = p.saturation; C.uWarm.value = p.warm; C.uVig.value = p.vignette; C.uGrain.value = q ? p.grain : p.grain * .5; C.uCA.value = p.ca; C.uTime.value = U.uTime?.value || 0; C.uFade.value = p.fade; C.uFlashP.value = p.flash; C.uBox.value = p.letterbox; C.uAspT.value = p.letterboxAspect; C.uRain.value = p.rainLens ?? Math.max(0, (U.uStorm?.value || 0) - .3) * 1.2;
      // motion blur: tái chiếu camera, vùng ngựa trừ vận tốc riêng của từng con
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); C.uV2W.value.copy(camera.matrixWorld); C.uPrevVP.value.copy(hist && !cutFlag ? pv : vp); pv.copy(vp); hist = true; cutFlag = false; C.uRadial.value = q ? p.speed : 0; const f = Math.min(2, 1 / 60 / Math.max(dt, 1e-4)); C.uShut.value = q >= 1 ? p.shutter * (q >= 3 ? 1 : f) : 0; // tương đương 60 fps để không nhoè khi tụt khung
      const mv = ctx.movers; if (mv && C.uShut.value > 0) { C.uMN.value = mv.n; C.uMP.value.set(mv.pos); for (let i = 0; i < mv.n; i++) for (let k = 0; k < 3; k++) C.uMV.value[i * 3 + k] = mv.vel[i * 4 + k] * dt; } else C.uMN.value = 0;
      pass(M.comp, target); renderer.setRenderTarget(null); renderer.autoClear = ac;
    },
    dispose() { free(); for (const k in M) M[k].dispose(); tri.dispose(); } };
  const sunVis = () => { const u = uSun.value; return u.x > -.1 && u.x < 1.1 && u.y > -.1 && u.y < 1.1 ? 1 : 0; };
  return post;
}
