// Rương Bão: mỗi lần chạm gọi một tia sét đánh vào ổ khoá móng ngựa, sét càng dữ thì bậc đồ càng cao và trời đổi màu theo bậc.
// Con ngựa của người chơi chạy vòng sau rương, để lại dấu móng phát sáng. Nắp bung ra thành cơn lốc, lốc tan thì ngựa đứng đó, đã mặc món vừa mở.
import * as THREE from 'three';
import { CATALOG, SETS } from './decor.js';
import { TIERS } from './gear/data.js';
import { fogP } from './atmosphere.js';
import gearBytes from '../public/models/gear.glb';

const PI = Math.PI, TAU = PI * 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** Tỉ lệ ra từng bậc (phần trăm), hiện thẳng cho người chơi xem. */
export const ODDS = [38, 27, 18, 10, 5, 2];
/** Mở 10 chắc chắn có ít nhất một món từ bậc này. */
export const FLOOR10 = 2;
/** Số rương liên tiếp không ra Đỏ hoặc Cam thì rương kế tiếp chắc chắn ra. */
export const PITY = 50;

/** Mọi món có thể mở ra: {k: nhóm, i: số món, n: tên, g: tên nhóm, t: bậc} */
export const PRIZES = [...CATALOG.flatMap(([k, g, names, tiers]) => names.map((n, i) => ({ k, i, n, g, t: tiers[i] ?? 0 })).slice(1)), ...SETS.map(([n, t], i) => ({ k: 'set', i, n, g: 'Bộ sẵn', t }))];
const BY = TIERS.map((_, t) => PRIZES.filter((p) => p.t === t));
export const idOf = (p) => p.k + ':' + p.i;
/** Bốc một món. floor: bậc thấp nhất được ra. */
export function roll(rnd = Math.random, floor = 0) {
  let x = rnd() * ODDS.slice(floor).reduce((a, b) => a + b, 0), t = floor; while (t < 5 && (x -= ODDS[t]) >= 0) t++; const L = BY[t]; return L[Math.min(L.length - 1, rnd() * L.length | 0)];
}
/** Bốc n rương. dry: số rương đã mở liên tiếp chưa ra Đỏ hoặc Cam. Trả về {list, dry}. */
export function draw(n, dry = 0, rnd = Math.random) {
  const list = []; for (let i = 0; i < n; i++) { const p = roll(rnd, dry >= PITY - 1 ? 4 : 0); list.push(p); dry = p.t >= 4 ? 0 : dry + 1; }
  if (n >= 10 && !list.some((p) => p.t >= FLOOR10)) { const p = roll(rnd, FLOOR10); list[rnd() * n | 0] = p; if (p.t >= 4) dry = 0; } return { list, dry };
}
/** Bộ đồ sau khi mặc món p lên bộ w: cởi lớp ngoài đang che mất món đó. */
export function put(w, p) {
  if (p.k === 'set') return { ...Object.fromEntries(CATALOG.map(([k]) => [k, 0])), ...SETS[p.i][2] };
  const o = { [p.k]: p.i }, off = (...ks) => { for (const k of ks) if (w[k]) o[k] = 0; }; if ('top pants back mane mdye hair dye'.includes(p.k)) off('armor'); if ('hair dye'.includes(p.k)) off('mask', 'head'); if ('sticker eye shadow blush lash'.includes(p.k)) off('mask', 'armor'); if (p.k === 'hoof') off('shoes'); if (p.k === 'wrap') off('shoes', 'pants', 'top');
  if (p.k === 'paint') off('armor', 'top', 'pants', 'back'); if (p.k === 'neck') off('armor'); if (p.k === 'armor') off('top', 'pants', 'mask'); if (p.k === 'mask') off('armor'); if (p.k === 'dye' && !w.hair) o.hair = 4; if (p.k === 'mdye' && !w.mane) o.mane = 2; return o;
}
const V = { all: { yaw: -.85, pitch: .10, r: 5.0, y: 1.25, z: .1 }, back: { yaw: -1.25, pitch: .24, r: 4.4, y: 1.45, z: 0 }, head: { yaw: -.75, pitch: .06, r: 2.3, y: 2.06, z: 1.25 }, face: { yaw: -.92, pitch: .05, r: 1.75, y: 1.98, z: 1.38 }, neck: { yaw: -.72, pitch: .04, r: 2.9, y: 1.62, z: .85 }, low: { yaw: -1.0, pitch: .10, r: 2.7, y: .42, z: .05 }, rear: { yaw: -1.75, pitch: .08, r: 4.2, y: 1.15, z: -.45 }, mane: { yaw: -1.05, pitch: .16, r: 2.9, y: 1.95, z: .95 } };
const VIEW = { back: 'back', bag: 'back', head: 'head', bridle: 'head', mask: 'head', hair: 'head', dye: 'head', neck: 'neck', pants: 'rear', shoes: 'low', hoof: 'low', wrap: 'low', eye: 'face', sticker: 'face', lash: 'face', shadow: 'face', blush: 'face', lip: 'head', mane: 'mane', mdye: 'mane' };

const NOISE = /* glsl */`
 float h2( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
 float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i ), h2( i + vec2( 1., 0. ) ), f.x ), mix( h2( i + vec2( 0., 1. ) ), h2( i + 1. ), f.x ), f.y ); }
 float fbm( vec2 p ) { float a = .5, s = 0.; for ( int i = 0; i < OCT; i++ ) { s += a * vn( p ); p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p + 7.3; a *= .5; } return s; }`;
// trời: mắt bão ngay trên rương, mây xoáy vào tâm, màu theo bậc
const SKYF = /* glsl */`varying vec3 vD; uniform float uT, uPow, uFlash; uniform vec3 uCol; ${NOISE}
 vec3 sky( vec3 d ) { vec2 p = ( d.xz + vec2( 0., .22 ) ) / ( max( d.y, 0. ) + .30 ); float r = length( p ), a = 1.9 / ( r + .35 ) + uT * .10; vec2 q = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ) * p;
  float n = fbm( q * 1.7 ), m = fbm( q * 3.1 + n * 1.6 + 4. ), arm = .5 + .5 * sin( atan( p.y, p.x ) * 3. + 5. / ( r + .3 ) + uT * .35 + n * 3. ), c = smoothstep( .28, .86, n * .62 + m * .38 + arm * .16 );
  float eye = exp( -r * r * 5.5 ), rim = exp( -pow( ( r - .42 ) * 4.2, 2. ) ); vec3 dark = mix( vec3( .010, .014, .026 ), vec3( .070, .084, .115 ), c ), col = dark + uCol * ( .030 + .36 * uPow ) * ( rim * ( .25 + c ) + .16 * c * c / ( 1. + r * .55 ) );
  col += mix( vec3( .55, .68, .9 ), uCol, .55 ) * eye * ( .12 + .9 * uPow ) + uFlash * vec3( .55, .66, .95 ) * ( .12 + c * .9 ) * ( .25 + exp( -r * .7 ) ); float hz = exp( -max( d.y, 0. ) * 7. ); return mix( col, vec3( .032, .040, .058 ) + uCol * .06 * uPow + uFlash * .10, hz * .8 ); }`;
// đất: bùn ướt, vũng nước soi trời, vòng dấu móng cháy sáng sau lưng con ngựa, sóng nước toả ra mỗi lần sét đánh
const GROUNDF = /* glsl */`uniform vec3 uCam; uniform vec4 uRing, uHit; ${SKYF.replace('varying vec3 vD;', 'varying vec3 vP;')}
 float shoe( vec2 p ) { p.y -= .012; float a = atan( p.x, p.y ), r = length( p * vec2( 1., .88 ) ), d = abs( r - .058 ) - .016; return max( d, abs( a ) - 2.45 ); }
 void main() { vec2 p = vP.xz; float dd = length( p - uCam.xz ), n = fbm( p * 1.3 ), f = fbm( p * 7. ), pud = smoothstep( .44, .56, n + .10 * exp( -dot( p, p ) * .12 ) ), e = .05; float hx = fbm( ( p + vec2( e, 0. ) ) * 7. ) - f, hz = fbm( ( p + vec2( 0., e ) ) * 7. ) - f;
  float rl = length( p ), age = uHit.x, rp = 0.; for ( int i = 0; i < 3; i++ ) { float w = rl - age * 5.2 + float( i ) * .42; rp += sin( w * 22. ) * exp( -w * w * 34. ) * exp( -age * 1.7 ) * smoothstep( 0., .05, age ); }
  vec3 nn = normalize( vec3( -hx * mix( 1.5, .05, pud ) + p.x / max( rl, .1 ) * rp * .35, 1., -hz * mix( 1.5, .05, pud ) + p.y / max( rl, .1 ) * rp * .35 ) ), v = normalize( vP - uCam ), r = reflect( v, nn ); r.y = abs( r.y );
  float fr = .03 + .97 * pow( 1. - clamp( dot( -v, nn ), 0., 1. ), 5. ), glow = 1. / ( .35 + rl * rl ); vec3 mud = mix( vec3( .040, .029, .021 ), vec3( .016, .012, .010 ), pud ) * ( .55 + .9 * f );
  vec3 col = mud * ( vec3( .55, .62, .78 ) * ( .7 + 6. * uFlash ) + uCol * uPow * ( 1.6 + 5. * glow ) ) + sky( r ) * fr * mix( .30, 1., pud ) + uCol * uHit.y * glow * .16 * ( .4 + pud ) + vec3( .8, .9, 1.1 ) * max( rp, 0. ) * .10;
  vec2 q = p - uRing.xy; float rr = length( q ), ang = atan( q.x, q.y ), beh = mod( uRing.w - ang, 6.28318 ), s = ang * uRing.z / .62; vec2 c = vec2( rr - uRing.z - ( mod( floor( s ), 2. ) - .5 ) * .20, ( fract( s ) - .5 ) * .62 ); float dsh = shoe( c * .80 ), hot = exp( -beh * .75 ) * smoothstep( .02, .12, beh );
  col += ( smoothstep( .008, -.004, dsh ) * 2.4 + .30 * exp( -max( dsh, 0. ) * 26. ) ) * mix( vec3( .55, .75, 1. ), uCol, .35 + .65 * uPow ) * hot * uHit.z; col = mix( col, vec3( .032, .040, .058 ) + uCol * .06 * uPow + uFlash * .10, smoothstep( 9., 30., dd ) ); gl_FragColor = vec4( col, 1. ); }`;
const WVERT = 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
// lốc: ống loe, vệt gió xoắn, sáng ở rìa
const TWISTV = 'varying vec2 vU; varying float vF; uniform float uT, uOpen, uK; void main() { vec3 p = position; float h = uv.y, w = sin( h * 7. - uT * 5. + uK ) * .10 * h; p.xz *= mix( .12, 1., pow( uOpen, .6 ) ) * ( .85 + .15 * sin( h * 5. + uT * 3. + uK ) ); p.x += w; p.z += cos( h * 6. - uT * 4.3 + uK ) * .10 * h; p.y *= uOpen; vU = uv; vec3 n = normalize( normalMatrix * normal ), e = normalize( ( modelViewMatrix * vec4( p, 1. ) ).xyz ); vF = 1. - abs( dot( n, e ) ); gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1. ); }';
const TWISTF = `varying vec2 vU; varying float vF; uniform float uT, uOpen, uA, uK; uniform vec3 uCol; ${NOISE} void main() { vec2 q = vec2( vU.x * 6. + vU.y * 2.6 - uT * 1.9 + uK, vU.y * 1.6 - uT * .8 ); q.x = mod( q.x, 64. ); float s = fbm( vec2( q.x * 1.2, q.y * 5. + sin( q.x ) * .4 ) ), l = smoothstep( .46, .82, s ), a = ( l * .85 + .16 * vF * vF ) * smoothstep( 0., .06, vU.y ) * smoothstep( 1., .45, vU.y ) * uA; gl_FragColor = vec4( mix( uCol, vec3( 1. ), l * .35 ) * a * 1.3, 1. ); }`;
// bụi, lá và đinh móng bị cuốn quanh rương; tia lửa bắn khi sét đánh
const DUSTV = 'attribute vec4 aS; uniform float uT, uPull, uPx; uniform vec3 uCol; varying vec3 vC; varying float vA; void main() { float h = fract( aS.x + uT * ( .05 + .10 * aS.y ) * ( 1. + 2.4 * uPull ) ), r = mix( 1.2 + aS.z * 5.5, .35 + aS.z * 1.5 + h * 1.2, uPull ), a = aS.w * 6.283 + uT * ( .35 + .5 * aS.y ) * ( 1. + 4.5 * uPull ) / ( .5 + r * .25 ); vec3 p = vec3( sin( a ) * r, .05 + h * 5., cos( a ) * r ); vec4 m = viewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = uPx * ( .5 + aS.y ) * ( 1. + uPull ) / -m.z; vA = sin( h * 3.1416 ) * smoothstep( .4, 1.2, -m.z ); vC = mix( vec3( .5, .56, .7 ) * .30, uCol, .15 + .85 * uPull ) * ( .5 + aS.y ); }';
const SPARKV = 'attribute vec4 aS; uniform float uAge, uPx, uPow; uniform vec3 uCol; varying vec3 vC; varying float vA; void main() { float t = uAge * ( .7 + .6 * aS.x ), a = aS.y * 6.283, sp = 1.2 + 3.2 * aS.z; vec3 p = vec3( sin( a ) * sp * t, .75 + ( 1.6 + 3.4 * aS.w ) * t - 4.9 * t * t, .42 + cos( a ) * sp * t ); if ( p.y < .02 ) p.y = .02; vec4 m = viewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * m; vA = exp( -uAge * ( 2.4 + 2. * aS.x ) ); gl_PointSize = uPx * ( .7 + aS.z ) * vA / -m.z; vC = mix( vec3( 1.6, 1.8, 2.4 ), uCol * 2.6, smoothstep( 0., .35, uAge ) ); }';
const DOTF = 'varying vec3 vC; varying float vA; void main() { float d = length( gl_PointCoord - .5 ) * 2., a = smoothstep( 1., .0, d ); gl_FragColor = vec4( vC * a * a * vA, 1. ); }';

export async function createGacha(W, { onStrike, onOpen, onReveal, onThumb, audio }) {
  const { ctx, camera: C, horses, post, renderer } = W, U = ctx.U, scene = new THREE.Scene(), pp = post.params, OCT = [3, 4, 5, 5][ctx.quality] ?? 4, val = (value) => ({ value }); scene.fog = new THREE.FogExp2(0, 0);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, lin = (h) => new THREE.Color(h), COL = TIERS.map(([, c]) => { const k = lin(c), m = Math.max(k.r, k.g, k.b); return k.multiplyScalar(1 / m); });
  const uT = val(0), uCol = val(COL[0].clone()), uPow = val(0), uFlash = val(0), uHit = val(new THREE.Vector4(9, 0, 1, 0)), uRing = val(new THREE.Vector4(0, -4.4, 3.4, 0)), uCam = val(new THREE.Vector3()), uOpen = val(0), uTw = val(0), uPull = val(0), uAge = val(9), uPx = val(20), base = { uT, uCol, uPow, uFlash };
  // đèn: cùng số lượng với phòng chụp để dùng lại shader ngựa
  const sun = new THREE.DirectionalLight(0xcfdcff, 2.2), hemi = new THREE.HemisphereLight(0x8fa4cc, 0x1a1512, .55); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.position.set(-3.5, 9, 6.5); sun.target.position.set(0, 0, -2); scene.add(sun, sun.target, hemi);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines: { OCT }, uniforms: base, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4( position + cameraPosition, 1. ); }', fragmentShader: SKYF + ' void main() { gl_FragColor = vec4( sky( normalize( vD ) ), 1. ); }' })); dome.frustumCulled = false; dome.renderOrder = -2; scene.add(dome);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(34, 64).rotateX(-PI / 2), new THREE.ShaderMaterial({ defines: { OCT }, uniforms: { ...base, uHit, uRing, uCam }, vertexShader: WVERT, fragmentShader: GROUNDF })); scene.add(ground);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-PI / 2), new THREE.ShadowMaterial({ opacity: .72, color: 0x000206, fog: false })); sh.position.set(0, .006, -2); sh.receiveShadow = true; scene.add(sh);
  { const e = new THREE.Scene(), add = (c, k, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); e.add(m); }; add(0x2c3850, .5, [20, 12, 20], [0, 4, 0]); add(0x1a120c, .5, [18, .1, 18], [0, -1.9, 0]); add(0xdfe9ff, 9, [5, .1, 5], [0, 9.5, 0]); add(0xbcd0ff, 4, [.1, 5, 2], [8, 4, -5]); add(0xbcd0ff, 3.5, [2, 5, .1], [-6, 4, -9]); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .03, .1, 40).texture; pm.dispose(); scene.environmentIntensity = .8; }

  // ---------- rương
  const LOOK = { wood0: [0x5a3216, .62, 0, 1], wood1: [0x3a2010, .75, 0, 1], metal0: [0x4a4d54, .42, .92, 2], metal1: [0xb98a3a, .30, 1, 2], plast2: [0x15110e, .6, .2, 0], glow2: [0xffffff, .3, 0, 3] }, glowM = [], mats = {};
  for (const k in LOOK) { const [c, rough, metal, kind] = LOOK[k], m = mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, fog: false }); if (kind === 3) { m.color.set(0); m.emissive = uCol.value; glowM.push(m); }
    if (kind === 1 || kind === 2) m.onBeforeCompile = (s) => { s.defines = { ...s.defines, OCT: 4 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vO; ${NOISE}`).replace('#include <map_fragment>', kind === 1 ? 'float pl = floor( vO.y / .066 ) + 7. * floor( vO.z / .072 ); vec2 gq = vec2( vO.x * 3. + pl * 3.7, ( vO.y + vO.z ) * 38. ); float g1 = fbm( gq ), g2 = fbm( gq * vec2( 3., 2.6 ) + 9. ); diffuseColor.rgb *= .42 + 1.05 * g1 + .35 * ( g2 - .5 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .015, .010, .008 ), smoothstep( .58, .70, g2 ) * .55 );' : 'float g1 = fbm( vO.xy * 26. + vO.z * 19. ), g2 = fbm( vO.zy * 70. + vO.x * 40. ); diffuseColor.rgb *= .62 + .7 * g1; float rs = smoothstep( .54, .72, g1 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .16, .065, .025 ), rs * .55 );')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor + ( g2 - .5 ) * .5, .08, 1. );`); }; }
  const chest = new THREE.Group(), lid = new THREE.Group(), lock = new THREE.Group(), glb = await ctx.loadGLB(gearBytes); glb.scene.traverse((o) => { if (!o.isMesh) return; const [n, m] = (o.userData.name || o.name).split(':'), to = { chest, chestlid: lid, chestlock: lock }[n]; if (!to) return; o.updateWorldMatrix(true, false); const src = o.geometry, geo = new THREE.BufferGeometry(), P = src.attributes.position, A = new Float32Array(P.count * 3), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(A, i * 3); geo.setAttribute('position', new THREE.BufferAttribute(A, 3)); geo.setAttribute('normal', src.attributes.normal); geo.setIndex(src.index); const q = new THREE.Mesh(geo, mats[m] || mats.metal0);   // GLB nén số nguyên: giải ra mét để vân gỗ đúng cỡ
  q.castShadow = q.receiveShadow = true; to.add(q); });
  const K = 1.95; lid.position.set(0, .362, -.20); lock.position.set(0, .30, .235); chest.add(lid, lock); chest.scale.setScalar(K); scene.add(chest);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(.57, .35).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0, fog: false, toneMapped: false })); inner.position.y = .30; chest.add(inner);
  // ---------- lốc, bụi, tia lửa, sét
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }, prof = Array.from({ length: 25 }, (_, i) => new THREE.Vector2(.30 + 1.5 * (i / 24) ** 1.5, i / 24 * 6.4)), twist = [0, 2.1].map((k, i) => { const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map((v) => new THREE.Vector2(v.x * (1 - i * .38), v.y)), 48), new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, defines: { OCT: 3 }, uniforms: { uT, uCol, uOpen, uA: uTw, uK: val(k) }, vertexShader: TWISTV, fragmentShader: TWISTF })); m.frustumCulled = false; m.position.y = .5; scene.add(m); return m; });
  const pts = (n, vs, uniforms) => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms, vertexShader: vs, fragmentShader: DOTF })); m.frustumCulled = false; scene.add(m); return m; };
  const dust = pts([160, 260, 420, 420][ctx.quality] ?? 260, DUSTV, { uT, uCol, uPull, uPx }), spark = pts(110, SPARKV, { uAge, uCol, uPx, uPow });
  const boltG = new THREE.BufferGeometry(), BN = 900; boltG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BN * 3), 3).setUsage(THREE.DynamicDrawUsage)); boltG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(BN * 2), 2).setUsage(THREE.DynamicDrawUsage)); const uB = val(0), bolt = new THREE.Mesh(boltG, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { uB, uCol }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 vU; uniform float uB; uniform vec3 uCol; void main() { float d = abs( vU.x ), c = smoothstep( .16, .05, d ), g = pow( 1. - d, 3. ) * .35; gl_FragColor = vec4( ( vec3( 5., 5.6, 7. ) * c + mix( vec3( .6, .8, 1.6 ), uCol, .5 ) * g * 2.4 ) * vU.y * uB, 1. ); }' })); bolt.frustumCulled = false; scene.add(bolt);
  /** Tia sét gãy khúc từ mây xuống ổ khoá, có nhánh, quay mặt về máy. */
  function strikeBolt(pow) {
    const P = boltG.attributes.position, T = boltG.attributes.uv; let n = 0; const e = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), quad = (a, b, w0, w1, k) => { if (n + 6 > BN) return; e.copy(a).sub(C.position); d.copy(b).sub(a); s.crossVectors(d, e).normalize(); const v = [[a, -1, w0], [a, 1, w0], [b, 1, w1], [a, -1, w0], [b, 1, w1], [b, -1, w1]]; for (const [p, q, w] of v) { P.setXYZ(n, p.x + s.x * q * w, p.y + s.y * q * w, p.z + s.z * q * w); T.setXY(n++, q, k); } };
    const path = (a, b, rough, N) => { let L = [a, b]; for (let i = 0; i < N; i++) { const o = [L[0]]; for (let j = 1; j < L.length; j++) { const m = L[j - 1].clone().lerp(L[j], .4 + Math.random() * .2), l = L[j].distanceTo(L[j - 1]) * rough; m.x += (Math.random() - .5) * l; m.y += (Math.random() - .5) * l * .3; m.z += (Math.random() - .5) * l; o.push(m, L[j]); } L = o; } return L; };
    const top = new THREE.Vector3((Math.random() - .5) * 5, 11, -3 - Math.random() * 3), M = path(top, new THREE.Vector3(0, .62, .5), .42, 5), w = .10 + .05 * pow; for (let i = 1; i < M.length; i++) quad(M[i - 1], M[i], w, w, 1); for (let b = 0; b < 2 + pow; b++) { const i = 4 + Math.random() * 20 | 0, a = M[i], q = path(a, a.clone().add(new THREE.Vector3((Math.random() - .5) * 4.5, -1.2 - Math.random() * 2.4, (Math.random() - .5) * 2.5)), .5, 3); for (let j = 1; j < q.length; j++) quad(q[j - 1], q[j], w * .5 * (1 - (j - 1) / q.length), w * .5 * (1 - j / q.length), .55); }
    boltG.setDrawRange(0, n); P.needsUpdate = T.needsUpdate = true;
  }

  // ---------- trạng thái
  let on = false, me = -1, keep = null, state = 'idle', st = 0, t = 0, list = [], path = [], k = 0, level = 0, pow = 0, sp = 0, str = 0, ang = 0, jolt = 0, jv = 0, flash = 0, hitT = 9, burst = 0, shake = 0, view = V.all, cur = { ...V.all }, spin = 0, want = null, baseW = null, thumbs = 0, lockV = 0, best = null, shift = 0;
  const cam = { p: new THREE.Vector3(0, 2.1, 6.2), l: new THREE.Vector3(0, .95, -.6) }, tint = new THREE.Color();
  const go = (s) => { state = s; st = 0; };
  const dressed = (p) => ({ ...baseW, ...put(baseW, p) });
  function strike() { k++; const up = path[k - 1]; const rise = up > level || k === 1; level = up; flash = calm ? .25 : 1; hitT = 0; uAge.value = 0; burst = 1; jv += 2.3 + level * .35; shake = .5 + level * .12; pow = .20 + level * .16; strikeBolt(level); audio?.event({ type: 'LIGHTNING', dist: 30, gain: .55 + level * .09 }); audio?.event({ type: 'COUNT' }); onStrike?.(k, level, rise, path.length); }
  function openUp() { go('open'); flash = calm ? .2 : .6; burst = 1.4; hitT = 0; uAge.value = 0; lockV = 2.6; jv += 1.6; audio?.event({ type: 'GO' }); onOpen?.(level); }
  function reveal() { go('show'); best = list.reduce((a, b) => (b.t > a.t ? b : a)); G.show(best); flash = calm ? .3 : 1.2; spin = .5; Object.assign(cur, view, { r: view.r * 1.5, yaw: view.yaw + .6 }); post.cut(); thumbs = list.length > 1 ? 0 : 1e9; if (best.t >= 3) audio?.event({ type: 'FINISH', place: 1 }); else audio?.event({ type: 'SPRINT' }); onReveal?.(list, best); }
  /** Đặt ngựa đứng yên tại chỗ khoe đồ. */
  const stand = (dt) => { sp = damp(sp, 0, 6, dt); if (sp < .05) sp = 0; horses.setPose(me, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, vd: 0, h: 0, strides: str, state: 'race', stumble: 0, burst: 0, mud: 0, look: .12 * Math.sin(t * .5) }); };
  const aim = (v, yaw = 0) => { const tall = C.aspect < 1, fit = tall ? (v.r > 3 ? Math.min(2.1, 1.02 / C.aspect) : 1.2) : 1.08, r = v.r * fit, c = Math.cos(v.pitch); C.position.set(Math.sin(v.yaw + yaw) * c * r, Math.max(.16, v.y + Math.sin(v.pitch) * r), v.z + Math.cos(v.yaw + yaw) * c * r); C.up.set(0, 1, 0); C.fov = 38; C.lookAt(0, v.y, v.z); };
  const lights = () => { tint.copy(uCol.value); hemi.color.setRGB(.40 + tint.r * pow * .7, .36 + tint.g * pow * .7, .50 + tint.b * pow * .7); hemi.intensity = 1.0 + flash * 1.4; sun.intensity = 2.8 + flash * 3.5; U.uSunColor.value.set(1.9 + flash * 2, 2.0 + flash * 2.2, 2.3 + flash * 2.6); };
  const setPP = () => Object.assign(pp, { rays: 0, warm: 0, vignette: .34, grain: .012, exposure: .98, bloom: .15, letterbox: 0, fade: 0, speed: 0, aperture: 0, flash: 0 });

  const G = {
    get on() { return on; }, get state() { return state; }, get level() { return level; }, get list() { return list; },
    /** i: con ngựa đang theo, w: bộ đồ đầy đủ của nó */
    enter(i, w) { if (!on) { on = true; scene.add(horses.group); post.scene = scene; keep = { rays: pp.rays, warm: pp.warm, vignette: pp.vignette, grain: pp.grain, exposure: pp.exposure, bloom: pp.bloom, flash: pp.flash }; } me = i; baseW = w; horses.horses.forEach((h, q) => { h.root.visible = q === i; }); G.reset(); },
    /** Về lại rương đóng, chờ mở. */
    reset() { go('idle'); list = []; k = level = 0; pow = 0; uTw.value = uOpen.value = uPull.value = 0; lockV = 0; lock.position.set(0, .30, .235); lock.rotation.set(0, 0, 0); lock.visible = chest.visible = true; lid.rotation.x = 0; burst = 0; sp = 4; best = null; horses.wear(me, baseW); horses.settle(); post.cut(); },
    leave() { if (!on) return; on = false; horses.wear(me, baseW); me = -1; W.scene.add(horses.group); post.scene = null; Object.assign(pp, keep); horses.horses.forEach((h) => { h.root.visible = true; }); fogP[3] = 1; horses.settle(); post.cut(); },
    /** Bắt đầu mở: L là các món đã bốc. Tia sét đầu đánh ngay. */
    start(L) { if (state === 'show') G.reset(); list = L; const T = Math.max(...L.map((p) => p.t)); path = [0, 0, T]; path[1] = Math.round(T * (.35 + Math.random() * .3)); path[0] = Math.min(path[1], Math.random() * 2 | 0); go('charge'); k = 0; strike(); },
    /** Người chơi chạm vào màn hình. Trả về true nếu có tác dụng. */
    tap() { if (state === 'charge' && st > .32) { if (k < path.length) strike(); else openUp(); st = 0; return true; } return false; },
    skip() { if (state === 'charge' || state === 'open') { level = Math.max(...list.map((p) => p.t)); pow = .20 + level * .16; reveal(); } },
    /** Cho ngựa mặc thử món p. */
    show(p) { best = p; horses.wear(me, dressed(p)); horses.settle(); view = V[VIEW[p.k] || 'all']; },
    setBase(w) { baseW = w; }, shift(x) { shift = x; }, drag(dx) { spin -= dx * .008; }, tick,
  };
  /** Vẽ ảnh thẻ của món p: mặc vào, chụp vuông, trả đồ cũ. */
  function thumb(p) { const w0 = best; horses.wear(me, dressed(p)); horses.settle(); const a = C.aspect; stand(0); aim(V[VIEW[p.k] || 'all']); const cv = renderer.domElement, s = Math.min(cv.width, cv.height); C.updateProjectionMatrix(); C.updateMatrixWorld(); horses.update(0, t, W.st); post.cut(); W.render(1 / 60); const o = document.createElement('canvas'); o.width = o.height = 220; o.getContext('2d').drawImage(cv, (cv.width - s) / 2, (cv.height - s) / 2, s, s, 0, 0, 220, 220); horses.wear(me, dressed(w0)); horses.settle(); C.aspect = a; post.cut(); return o; }
  function tick(dt) {
    t += dt; st += dt; U.uTime.value += dt; uT.value = t; hitT += dt; uAge.value += dt; const rev = state === 'show';
    flash = damp(flash, 0, 7, dt); const fl = flash * (hitT < .25 ? .65 + .35 * Math.sin(hitT * 90) : 1); uFlash.value = fl; uB.value = hitT < .34 ? (1 - hitT / .34) * (.6 + .4 * Math.sin(hitT * 110)) : 0; bolt.visible = uB.value > .01; spark.visible = uAge.value < 1.6; pp.flash = 0;
    uCol.value.lerp(COL[level], 1 - Math.exp(-9 * dt)); uPow.value = damp(uPow.value, pow, 6, dt); burst = damp(burst, 0, 2.2, dt); uHit.value.set(hitT, burst * 6 + pow * 1.6 + uTw.value * 5, rev ? 0 : 1, 0); shake = damp(shake, 0, 6, dt);
    if (state === 'open') { const o = sm(.18, .62, st); lid.rotation.x = -2.05 * (o + .10 * Math.sin(o * PI) * Math.sin(st * 20) * Math.max(0, 1 - st)); lock.rotation.z += dt * 9 * Math.min(1, st * 4); if (st > .10) { lockV -= 9 * dt; lock.position.y = Math.max(.02, lock.position.y + lockV * dt * .7); lock.position.z += dt * 1.1; lock.rotation.x += dt * 5; } uTw.value = sm(.22, .7, st); uOpen.value = sm(.2, 1.0, st); uPull.value = sm(.1, .9, st); pow = Math.max(pow, .35 + level * .17); if (st > 1.55) reveal(); }
    else if (rev) { uTw.value = damp(uTw.value, 0, 1.9, dt); uPull.value = damp(uPull.value, .05, 1.2, dt); uOpen.value = 1; } else uPull.value = damp(uPull.value, state === 'charge' ? .12 + .10 * k : 0, 3, dt);
    // rương nảy và rung trên mặt đất
    jv += (-jolt * 190 - jv * 9) * dt; jolt += jv * dt; if (jolt < 0) { jolt = 0; if (jv < 0) jv *= -.32; } const tr = state === 'charge' ? .004 + .004 * level : 0; chest.position.set(tr * Math.sin(t * 71), jolt * .8, tr * Math.sin(t * 83)); chest.rotation.set(jolt * .22 * Math.sin(k * 2.1), .05 * Math.sin(t * .5) + jolt * .35 * Math.sin(k * 4.7), jolt * .30 * Math.cos(k * 3.3)); inner.material.color.copy(uCol.value).multiplyScalar(uTw.value * 5); for (const m of glowM) m.emissiveIntensity = .5 + .3 * Math.sin(t * 2.4) + pow * 3 + burst * 3; chest.visible = !rev; for (const m of twist) { m.scale.setScalar(rev ? 1.55 : 1); m.visible = uTw.value > .01; }
    if (rev) { stand(dt); for (const q in cur) cur[q] = damp(cur[q], view[q], 4.2, dt); spin = damp(spin, 0, .5, dt); aim(cur, spin + .16 * Math.sin(t * .42)); }
    else { const v = state === 'idle' ? 3.6 : state === 'charge' ? 4.2 + k * 1.6 : 11; sp = damp(sp, v, 2, dt); const R = uRing.value.z, len = Math.min(7.6, 1.3 + .32 * sp); str += sp * dt / len; ang += sp * dt / R; const a = ang % TAU; uRing.value.w = a > PI ? a - TAU : a; horses.setPose(me, { x: uRing.value.x + Math.sin(ang) * R, y: 0, z: uRing.value.y + Math.cos(ang) * R, yaw: ang + PI / 2, pitch: 0, speed: sp, vd: 0, h: 0, strides: str, state: 'race', stumble: 0, burst: 0, mud: 0, look: 0 });
      const tall = C.aspect < 1, zoom = state === 'open' ? 1 - .16 * sm(0, 1.4, st) : state === 'charge' ? 1 - .05 * k : 1; cam.p.set(.25 * Math.sin(t * .3), 1.95, 6.0 * zoom * (tall ? 1.35 : 1)); cam.l.set(0, state === 'open' ? 1.0 + 1.0 * sm(.4, 1.5, st) : 1.02, -.8); C.position.copy(cam.p); C.position.x += shake * .09 * Math.sin(t * 57); C.position.y += shake * .07 * Math.sin(t * 73); C.up.set(0, 1, 0); C.fov = 40; C.lookAt(cam.l); }
    if (shift) { const tall = C.aspect < 1; if (tall) C.rotateX(-.10 * shift); else if (rev) C.rotateY(.17 * shift); } C.updateProjectionMatrix(); C.updateMatrixWorld(); uCam.value.copy(C.position); U.uCam.value.copy(C.position); uPx.value = renderer.domElement.height * .035;
    U.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize(); sun.target.updateMatrixWorld(); lights(); U.uWet.value = .25; U.uStorm.value = U.uFlash.value = 0; U.uWind.value.set(.5 * Math.sin(t * .7), 0, .4); fogP[3] = 0; ctx.exposure = 1; setPP();
    if (rev && thumbs < list.length && st > .45 && st - .45 > thumbs * .09) { const i = thumbs++; onThumb?.(i, thumb(list[i])); stand(0); aim(cur, spin + .16 * Math.sin(t * .42)); if (shift && C.aspect >= 1) C.rotateY(.17 * shift); C.updateProjectionMatrix(); C.updateMatrixWorld(); }
    horses.update(dt, t, W.st); horses.contacts.length = 0; W.render(dt || 1 / 60);
  }
  return G;
}
