// Mười hai con ngựa đua, đúng lưới + xương + clip của bản Unity (tools/convert_horse.mjs). Không kỵ sĩ.
// Mỗi khung: trộn clip -> ma trận xương -> xoay thêm (cổ, tai, đuôi, nghiêng thân) -> khoá móng xuống đất -> ghi thẳng vào texture xương.
import * as THREE from 'three';
import { bakeGaits } from './goat/gaits.js';
import horseBytes from '../public/models/horse.glb';
import { refine } from './smooth.js';
import { createSurface } from './surface.js';
import { DECOR_V, DECOR_F, DECOR_MAIN, createDecor, wearDefault, hairFit } from './decor.js';
import { REGION } from './wardrobe.js';
import { SHADOW, BLUSH, LIP, HOOF, WRAP, EYE, TOP, PANTS } from './gear/data.js';
import { PAT_F } from './gear/glsl.js';
import { createInk } from './tattoo.js';
import { buildLocks, skullTable, DYE_COLORS, bald } from './hair.js';
import { SHAPE, shapeOf, warp, GOAT_V, GOAT_SKIN } from './goat/shape.js';
import { goatLook } from './goat/parts.js';
import { BREED_F, BREED_MAIN, BREED_END, breedOf } from './breeds.js';

const N = 12, cl = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, fr = (x) => x - Math.floor(x);
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- lông, vằn, tất chân: [nền, tối (sống lưng/chân), sáng (bụng/hông), điểm đen (chân/tai), lượng, bờm, mõm]
export const COATS = [
  { name: 'Hạt Dẻ', b: 0x6b3a1e, d: 0x432210, l: 0x8f5830, pt: 0x43200f, pa: .45, m: 0x633317, mt: 0x935f33, mz: 0x4a2a20, dap: .10, socks: [0, .34, .40, 0], face: 3 },
  { name: 'Mây Đen', b: 0x0d0a09, d: 0x050404, l: 0x1c1511, pt: 0x040303, pa: .8, m: 0x050404, mt: 0x0d0b0a, mz: 0x0a0808, dap: .05, socks: [0, 0, 0, 0], face: 0 },
  { name: 'Sương Bạc', b: 0x8f8f90, d: 0x55565a, l: 0xc4c3c0, pt: 0x2b2b2e, pa: .85, m: 0x6d6d70, mt: 0xc2c0bb, mz: 0x2a2729, dap: 1, socks: [0, 0, 0, 0], face: 0 },
  { name: 'Nâu Sẫm', b: 0x3a1a0c, d: 0x1b0c07, l: 0x653417, pt: 0x080605, pa: 1, m: 0x070505, mt: 0x120c09, mz: 0x1a100c, dap: .22, socks: [0, 0, .22, 0], face: 1 },
  { name: 'Nắng Vàng', b: 0xb27a35, d: 0x8a5520, l: 0xd8ab66, pt: 0xa06a2e, pa: .25, m: 0xd9c49a, mt: 0xf2e6cc, mz: 0x5c4336, dap: .3, socks: [.3, .3, .38, .36], face: 2 },
  { name: 'Hồng Mai', b: 0x5a2a16, d: 0x35160b, l: 0x8a4c26, pt: 0x090606, pa: 1, m: 0x080606, mt: 0x17100c, mz: 0x20130e, dap: .12, socks: [.2, 0, 0, .24], face: 2 },
  { name: 'Khói Lam', b: 0x5b5558, d: 0x2b282b, l: 0x857d7c, pt: 0x0d0b0c, pa: 1, m: 0x100e0f, mt: 0x2a2627, mz: 0x141112, dap: .12, roan: 1, socks: [0, 0, 0, 0], face: 0 },
  { name: 'Cát Lửa', b: 0xa8783f, d: 0x77501f, l: 0xc99f63, pt: 0x0d0907, pa: 1, m: 0x0c0907, mt: 0x1d140e, mz: 0x20150f, dap: .15, socks: [0, 0, 0, 0], face: 1 },
  { name: 'Gan Hùm', b: 0x431a0d, d: 0x260d06, l: 0x6a2f17, pt: 0x2c1008, pa: .5, m: 0x54250f, mt: 0x7d3f1c, mz: 0x26130d, dap: .2, socks: [0, .18, 0, .36], face: 3 },
  { name: 'Đồng Đỏ', b: 0x74280e, d: 0x481406, l: 0x9a4520, pt: 0x090605, pa: 1, m: 0x070505, mt: 0x130c09, mz: 0x1c100c, dap: .1, socks: [0, 0, 0, .2], face: 1 },
  { name: 'Tuyết Cũ', b: 0xb9b3aa, d: 0x8b857f, l: 0xd9d5ce, pt: 0x6f6864, pa: .5, m: 0xb8b2a8, mt: 0xe6e2da, mz: 0x3a3233, dap: .55, socks: [0, 0, 0, 0], face: 0 },
  { name: 'Than Hồng', b: 0x24110a, d: 0x100705, l: 0x4a2412, pt: 0x060404, pa: 1, m: 0x060404, mt: 0x0f0a08, mz: 0x140c09, dap: .08, socks: [.24, 0, .2, .2], face: 3 }];
// màu đội của từng con: a nền, b phụ, c nhấn
export const SILKS = [
  { k: 4, a: 0xe2571a, b: 0xfff0d0, c: 0xe2571a }, { k: 1, a: 0x1b3fa8, b: 0xf2f2f2, c: 0x1b3fa8 }, { k: 2, a: 0x0f7a45, b: 0xf5d020, c: 0xf5d020 }, { k: 5, a: 0xc4122e, b: 0x101010, c: 0xc4122e },
  { k: 3, a: 0x5a1f8c, b: 0xffffff, c: 0x5a1f8c }, { k: 6, a: 0xf4f4f4, b: 0xd01030, c: 0xd01030 }, { k: 7, a: 0xf3c318, b: 0x14286e, c: 0x14286e }, { k: 8, a: 0x0fa3b8, b: 0xf26a1b, c: 0x0fa3b8 },
  { k: 9, a: 0x141414, b: 0xf08c1e, c: 0xf08c1e }, { k: 10, a: 0xe85a9b, b: 0x3b1446, c: 0xe85a9b }, { k: 0, a: 0x7fc21c, b: 0x0c4a24, c: 0x7fc21c }, { k: 11, a: 0x8fc7ee, b: 0x7a1020, c: 0x7a1020 }];

// ---------- nhiễu nướng sẵn: R fbm, G hạt mịn, B ô đốm, A gân
function noiseTex(S = 256) {
  const r = rng(77), d = new Uint8Array(S * S * 4), lat = (P) => Float32Array.from({ length: P * P }, r), L = [8, 16, 32, 64].map((P) => [P, lat(P)]), pts = Array.from({ length: 64 }, (_, i) => [((i % 8) + .15 + .7 * r()) / 8, ((i >> 3) + .15 + .7 * r()) / 8]);
  const vn = ([P, a], x, y) => { x *= P; y *= P; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (p, q) => a[((q % P + P) % P) * P + ((p % P + P) % P)]; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, f = .5 * vn(L[0], u, v) + .27 * vn(L[1], u, v) + .15 * vn(L[2], u, v) + .08 * vn(L[3], u, v);
    let a = 9, b = 9; for (const p of pts) { let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const q = Math.hypot(dx, dy) * 8; if (q < a) { b = a; a = q; } else if (q < b) b = q; }
    const w = vn(L[1], u, v) * .06, rg = Math.abs(vn(L[0], u + w, v + .37) - .5) * 2, o = (y * S + x) * 4;
    d[o] = f * 255; d[o + 1] = r() * 255; d[o + 2] = cl((b - a) * 1.25, 0, 1) * 255; d[o + 3] = (1 - sm(.0, .13, rg)) * 255;
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function strandTex(W = 128, H = 256) { // R sáng tối từng sợi, G độ lệch vệt bóng, A sợi thưa dần về ngọn
  const r = rng(5), d = new Uint8Array(W * H * 4), S = Array.from({ length: 46 }, () => ({ x: r() * W, w: 1.1 + r() * 2.6, b: .55 + r() * .45, e: .55 + r() * .5, s: r(), k: (r() - .5) * 10, f: r() * 6 }));
  for (let y = 0; y < H; y++) { const v = y / H; for (let x = 0; x < W; x++) { let A = 0, B = .5, G = .5; for (const s of S) { const c = s.x + s.k * Math.sin(v * 3 + s.f) * v, w = s.w * (1 - sm(s.e * .5, s.e, v)) + .001, q = 1 - Math.abs(x - c) / w; if (q > A) { A = q; B = s.b * (.65 + .35 * q); G = s.s; } } const ed = sm(0, .1, x / W) * sm(1, .9, x / W), o = (y * W + x) * 4; d[o] = B * 255; d[o + 1] = G * 255; d[o + 2] = 0; d[o + 3] = cl(Math.min(1, A * 2.2 + (v < .35 ? .75 * (1 - v / .35) : 0)) * ed, 0, 1) * 255; } }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function numberTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  for (let i = 0; i < 12; i++) g.fillText(String(i + 1), (i % 4 + .5) * 256, ((i >> 2) + .5) * 170.67 + 8, 230);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}

// ---------- GLSL chung. Toạ độ nghỉ của lưới gốc: vai cao ~1.75 m, đầu từ gáy (y 2.06, z 1.30) tới mõm (y 1.83, z 1.90)
const HEAD_A = -.395, HO = [2.06, 1.30];
const COMMON_V = `
 uniform vec4 uCloth; attribute vec4 aIn; // áo, quần: da nằm dưới vải lùi vào để không đâm thủng khi chạy (aIn may sẵn theo đúng đường cắt)
 attribute vec4 aC, aR; varying vec4 vRg; varying vec3 vR; varying vec3 vRN; varying vec4 vC; varying vec3 vT;
 uniform float uBreath;
 vec3 flowDir( vec3 p ) {
  vec3 b = vec3( 0., -.30 - .35 * smoothstep( .2, .8, p.z ), -1. ), nk = vec3( 0., -.55, -.83 ), hd = vec3( 0., -.385, .923 );
   vec3 f = mix( b, nk, smoothstep( 1.55, 1.8, p.y ) * smoothstep( .5, .85, p.z ) );
   f = mix( f, vec3( 0., -1., -.10 ), smoothstep( 1.15, .85, p.y ) );
   return mix( f, hd, smoothstep( 1.18, 1.30, p.z ) * step( 1.5, p.y ) );
 }`;
const COMMON_F = `
 varying vec3 vR; varying vec3 vRN; varying vec4 vC, vRg; varying vec3 vT;
 uniform sampler2D uNoise; uniform float uWet, uEmber, uTime; uniform vec4 uP; uniform vec3 uSunColor;
 vec3 gT; vec4 gS; float gRim; float gAO; vec2 gDh;
 vec4 tri( vec3 p, float f ) { vec3 w = pow( abs( vRN ), vec3( 4. ) ); w /= w.x + w.y + w.z; return texture2D( uNoise, p.zy * f ) * w.x + texture2D( uNoise, p.xz * f ) * w.y + texture2D( uNoise, p.xy * f + .37 ) * w.z; }
 vec3 bumpN( vec3 n, float h, float k ) { vec3 dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition ); vec3 r1 = cross( dy, n ), r2 = cross( n, dx ); float det = dot( dx, r1 ); vec3 g = sign( det ) * ( ( dFdx( h ) + gDh.x ) * r1 + ( dFdy( h ) + gDh.y ) * r2 ); vec3 m = g * k / max( abs( det ), 1e-12 ); return normalize( n + m * min( 1., .9 / max( length( m ), 1e-4 ) ) ); }
`;
// Kajiya-Kay cộng thêm vào PBR + viền ngược sáng của lông tơ; ánh sáng đã nhân bóng đổ
const RE_COAT = `
 void RE_Direct_Coat( const in IncidentLight sunLight, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 CN, const in PhysicalMaterial material, inout ReflectedLight r ) {
  // cùng một nguồn nắng với cảnh, không chỉnh riêng cho ngựa
  IncidentLight directLight = sunLight;
  RE_Direct_Physical( directLight, P, N, V, CN, material, r );
  vec3 L = directLight.direction, H = normalize( L + V ); float nl = dot( N, L ), th = dot( gT, H ), s = sqrt( max( 0., 1. - th * th ) ), nv = clamp( dot( N, V ), 0., 1. );
  float vis = smoothstep( -.05, .5, nl ), fz = pow( 1. - nv, 3. );
  r.directSpecular += directLight.color * vis * ( gS.x * pow( s, gS.y ) * ( .3 + .7 * fz + .35 ) + gS.z * pow( s, gS.w ) * material.diffuseColor );
  r.directDiffuse += directLight.color * gRim * fz * smoothstep( -.35, .45, nl ) * ( .20 + .55 * pow( clamp( dot( -V, L ), 0., 1. ), 2. ) ) * ( material.diffuseColor + .012 );
 }
 #undef RE_Direct
 #define RE_Direct RE_Direct_Coat`;
// chặn số hỏng (NaN, vô cực) trước khi vào bộ đệm HDR: một điểm hỏng sẽ loang thành quầng sáng ở bloom
const SAFE_F = `if ( ! ( dot( outgoingLight, vec3( 1. ) ) < 300. ) ) outgoingLight = min( diffuseColor.rgb, vec3( 1. ) );\n#include <opaque_fragment>`;
const AO_F = `reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO * gAO; reflectedLight.directDiffuse *= mix( 1., gAO, .35 );`;

const COAT_F = `
 uniform vec3 uK[8]; uniform vec4 uSock, uX; uniform vec3 uA, uB, uCc; uniform vec3 uPaint; uniform float uMud; uniform vec4 uShadow, uBlush, uLip, uShadow2, uLip2, uInkFx, uHoofA, uHoofB, uWrapA, uWrapB, uEyeL, uEyeR; uniform vec3 uFx; uniform sampler2D uInk; // uX: đốm, roan, kiểu mặt, bụi. uPaint: hoa văn, băng chân, bờm gốc
 vec3 headL( vec3 p ) { vec2 q = p.zy - vec2( ${HO[1]}, ${HO[0]} ); float c = ${Math.cos(HEAD_A).toFixed(5)}, s = ${Math.sin(HEAD_A).toFixed(5)}; return vec3( abs( p.x ), q.x * c + q.y * s, -q.x * s + q.y * c ); }
 float seg( vec2 p, vec2 a, vec2 b ) { p -= a; b -= a; return length( p - b * clamp( dot( p, b ) / dot( b, b ), 0., 1. ) ); }
 float star5( vec2 p, float r ) { float a = atan( p.x, p.y ), n = 6.28318 / 5.; a = mod( a + n * .5, n ) - n * .5; vec2 q = length( p ) * vec2( cos( a ), abs( sin( a ) ) ); return dot( q - vec2( r, 0. ), normalize( vec2( .588, .95 ) ) ); }
 float spiral( vec2 p, float r, float w ) { float l = length( p ), a = atan( p.y, p.x ) / 6.28318; float t = fract( l / r * 2.2 - a ) - .5; return max( abs( t ) * r / 2.2 - w, l - r ); }` + PAT_F + BREED_F;
const COAT_MAIN = `
 vec3 gEmi = vec3( 0. ); vec3 p = vR; float eyeM = step( .5, vRg.x ), mouM = step( .5, vRg.y ), hairM = smoothstep( .35, .65, vRg.z ); gAO = vC.r; vec3 rn = normalize( vRN );
 vec4 n1 = tri( p, 1.1 ), n2 = tri( p + .31, 3.7 ); vec3 tr = flowDirF( p ); vec3 q = p - tr * dot( p, tr ) * .93; vec4 fur = tri( q, 26. ), fur2 = tri( q, 9. );
 vec3 h = headL( p ); float isHead = smoothstep( -.10, .02, h.y ) * step( 1.62, p.y ) * step( 1.05, p.z ), leg = smoothstep( .92, .42, p.y );
 bool fore = p.z > 0.; float hoofY = .105;
 // nền: sống lưng tối, bụng và hông sáng, loang tự nhiên
 vec3 col = uK[0]; float top = smoothstep( .25, 1., rn.y ) * smoothstep( 1.3, 1.65, p.y );
 float under = smoothstep( .35, -.7, rn.y ) * .55 + smoothstep( .36, 0., distance( p.zy, vec2( -.30, 1.14 ) ) ) * .5 + isHead * smoothstep( .3, .6, h.y ) * .25;
 col = mix( col, uK[1], clamp( top * .75 + ( n1.r - .5 ) * 1.1, 0., 1. ) ); col = mix( col, uK[2], clamp( under + ( n2.r - .5 ) * .5, 0., .85 ) );
 // đốm tròn trên mông, sườn, vai
 float dz = smoothstep( .95, 1.25, p.y ) * ( 1. - isHead ) * smoothstep( 2., 1.6, p.y ); float dap = smoothstep( .10, .95, tri( p + ( n2.r - .5 ) * .07, 2.15 ).b ) * smoothstep( .25, .6, n1.r + n2.r * .3 );
 col = mix( col, mix( mix( uK[0], uK[1], .55 ), uK[2], dap ), uX.x * dz * .55 );
 col = mix( col, vec3( .52, .50, .49 ) * ( .4 + .8 * fur.g ), uX.y * .42 * smoothstep( .75, 1.05, p.y ) * ( 1. - isHead * .85 ) );
 // khối cơ: rãnh vai, đùi, ngực đọc được dưới nắng xiên (chỉ đổi bóng, không đổi lưới)
 float mus = 0.; if ( p.y > .85 && isHead < .5 ) { vec2 s = p.zy; mus = -.6 * exp( -pow( seg( s, vec2( .62, 1.66 ), vec2( .40, 1.12 ) ) / .035, 2. ) ) - .5 * exp( -pow( seg( s, vec2( .40, 1.12 ), vec2( .72, 1.02 ) ) / .035, 2. ) ) - .6 * exp( -pow( seg( s, vec2( -.42, 1.58 ), vec2( -.50, 1.10 ) ) / .045, 2. ) ) - .5 * exp( -pow( seg( s, vec2( -.90, 1.48 ), vec2( -.80, 1.02 ) ) / .035, 2. ) ) - .4 * exp( -pow( seg( s, vec2( .72, 1.60 ), vec2( 1.12, 1.78 ) ) / .035, 2. ) ) + .35 * exp( -pow( distance( s, vec2( .56, 1.32 ) ) / .10, 2. ) ) + .4 * exp( -pow( distance( s, vec2( -.68, 1.36 ) ) / .13, 2. ) ); mus *= .55 * smoothstep( .25, .7, abs( rn.x ) ); }
 // chân, tai, mõm sẫm
 const float isEar = 0.;   // tai ngựa đã xẹp, tai dê là mảnh riêng
 float pts = max( smoothstep( fore ? .80 : .92, fore ? .47 : .62, p.y + ( n2.r - .5 ) * .16 ), isEar );
 col = mix( col, uK[3], pts * uP.x );
 float muz = isHead * smoothstep( .42, .54, h.y + ( n2.r - .5 ) * .06 ); col = mix( col, uK[4], muz * .8 );
 float eyeD = distance( h, vec3( .092, .137, .006 ) ); col = mix( col, uK[4] * .5, isHead * smoothstep( .066, .036, eyeD ) * .8 );
 float shine = 1., rough = .56;` + BREED_MAIN + `
 // vết trắng ở mặt
 float face = isHead * step( 0., rn.y ), bw = uX.z > 2.5 ? .026 + .010 * sin( h.y * 13. + 1. ) : uX.z > 1.5 ? .011 + .004 * sin( h.y * 17. ) : 0.;
 float bl = face * smoothstep( .0035, -.0035, h.x - bw * smoothstep( .02, .10, h.y ) - ( n2.r - .5 ) * .012 ) * step( .01, bw ) * smoothstep( .625, .59, h.y ) * step( .0, h.y );
 bl = max( bl, face * step( .5, uX.z ) * smoothstep( .030, .022, length( vec2( h.x * 1.15, ( h.y - .135 ) * .75 ) ) + ( n2.r - .5 ) * .012 ) );
 float sk = fore ? ( p.x > 0. ? uSock.x : uSock.y ) : ( p.x > 0. ? uSock.z : uSock.w ); float sock = step( .05, sk ) * smoothstep( .012, -.012, p.y - sk - ( n2.r - .5 ) * .09 ) * step( p.y, .8 );
 float wh = max( bl, sock ); if ( gBare > .5 || uBr.x == 1. ) wh = 0.; col = mix( col, vec3( .72, .69, .64 ) * ( .82 + .3 * fur2.r ), wh );
 if ( bl > .5 && h.y > .50 ) col = mix( col, vec3( .55, .33, .29 ), smoothstep( .50, .58, h.y ) * .7 );
 // hình xăm: đọc từ texture trải theo thân (tattoo.js); mực bị sợi lông kéo loang, ngấm đậm nhạt theo từng sợi và theo khối cơ, không nằm nổi trên da
 float inkA = 0.;
 if ( uPaint.x > .5 ) { vec2 wb = tr.zy * ( fur.g - .5 ) * .020 + ( fur2.rg - .5 ) * .006; float hs = step( .5, isHead ), back = 1. - smoothstep( .45, .62, p.z ), an = atan( abs( p.x ), p.y - 1.36 ), yy = p.y > 1.36 ? mix( p.y, 1.36 + ( 1.5708 - an ) * .275, back ) : p.y;
  vec2 ub = vec2( ( p.z + wb.x + 1.3 ) / 3.25, ( 2.15 - yy - wb.y ) / 2.1 * .66667 ); float ha = atan( p.x, h.z + .012 + .05 * max( 0., ( h.y - .15 ) / .2 ) ) * .095; vec2 uh = vec2( ( h.y + wb.x * .35 + .06 ) / .7 * .5, ( 1280. + ( ha + wb.y * .35 ) * 1280. ) / 1536. );
  vec4 ib = texture2D( uInk, ub ), ih = texture2D( uInk, uh ); float kb = ( 1. - hs ) * smoothstep( -.95, -.60, rn.y ) * mix( smoothstep( .10, .32, abs( rn.x ) ), 1., back ) * step( .11, p.y ), kh = hs * step( abs( ha ), .197 ) * step( h.y, .63 ) * ( 1. - eyeM ); vec4 ik = ib * kb + ih * kh;
  if ( ik.a > .004 ) { vec3 ic = ik.rgb / ik.a; float gl = kh > .5 ? uInkFx.w : uInkFx.y, soak = mix( .70 + .30 * smoothstep( .30, .62, fur.g ) , 1., gl ) * ( .90 + .10 * n2.r ); inkA = ik.a * soak; float lc = dot( col, vec3( .3, .59, .11 ) ), li = dot( ic, vec3( .3, .59, .11 ) );
   ic = mix( ic * ( li > lc ? 1.4 : .42 ), ic, max( gl, smoothstep( .05, .20, length( ic - col ) ) ) );   // mực gần trùng độ sáng với lông: đẩy đậm nhạt ra cho rõ nét
   ic = mix( ic, vec3( .34, .27, .20 ) * ( .7 + .5 * fur2.r ), smoothstep( .055, .012, lc ) * smoothstep( .045, .010, li ) * ( 1. - gl ) );   // mực đen trên lông đen: đổi thành lông tẩy sáng cho đọc được hình
   ic *= mix( .62 + .62 * ( fur.g * .6 + fur2.g * .4 ), 1., gl * .7 ) * ( 1. + .22 * mus ); col = mix( col, ic, inkA ); rough = mix( rough, mix( .66, .12, gl ), inkA ); shine *= 1. - .35 * inkA * ( 1. - gl ); gEmi += ic * inkA * ( kh > .5 ? uInkFx.z : uInkFx.x ) * ( .8 + .2 * sin( uTime * 2.2 + p.z * 6. ) ); } }
 // sợi lông ngắn
 float near = clamp( .0011 / length( fwidth( p ) ), 0., 1. ); float fb = fur.g * .6 + fur2.g * .4; fb = mix( fb, .5, gBare ); col *= 1. + .30 * ( fb - .5 ) * mix( .4, 1., near ); float hgt = brH + fb * .00042 * near + mus * .0045 + inkA * uInkFx.w * step( .5, isHead ) * .0024;
 col *= 1. + .12 * mus;
 // da mỏng: mạch máu ở mặt, vai, bụng, đùi trong
 float vz = max( isHead * smoothstep( .18, .24, h.y ) * smoothstep( .50, .42, h.y ), smoothstep( .75, .95, p.y ) * smoothstep( 1.35, 1.1, p.y ) ) * ( 1. - uP.z * .5 ) * .25; { float vf = isHead > .5 ? 2.2 : 1.3; vec3 vp = p + .13, vx = dFdx( p ), vy = dFdy( p ); float v0 = tri( vp, vf ).a, vk = mix( .0008, .00022, isHead ) * vz * uP.y * smoothstep( .42, .6, n1.r + n2.r * .15 ) ; gDh = vec2( tri( vp + vx, vf ).a - v0, tri( vp + vy, vf ).a - v0 ) * vk; }
 // sườn thấp thoáng
 hgt += sin( ( p.z + p.y * .22 ) * 92. ) * .00022 * smoothstep( -.34, -.12, p.z ) * smoothstep( .30, .10, p.z ) * smoothstep( 1.02, 1.16, p.y ) * smoothstep( 1.50, 1.34, p.y ) * smoothstep( .3, .7, abs( rn.x ) );
 // lỗ mũi, trong tai, miệng
 float nos = isHead * smoothstep( .030, .012, distance( h * vec3( .8, 1., 1. ), vec3( .070, .560, .030 ) ) ) * smoothstep( .95, .5, gAO ); col = mix( col, vec3( .035, .013, .011 ), nos );
 float ear = isEar * smoothstep( .15, .6, rn.z ); col = mix( col, uK[4] * .7, ear * .6 );
 col = mix( col, vec3( .30, .10, .095 ) * ( .6 + .5 * n2.r ), mouM ); rough = mix( rough, .35, mouM );
 rough = mix( rough, .42, muz ); shine *= ( 1. - .6 * muz - .4 * ear ) * ( 1. - mouM );
 // trang điểm: phấn mắt, má hồng, son
 { vec2 me = h.yz - vec2( .135, .030 ); float side_ = smoothstep( .045, .07, h.x ), sk_ = uShadow2.a; vec3 sc = uShadow.rgb; float es = exp( -pow( length( me / vec2( .072, .040 ) ), 4. ) );
   if ( sk_ == 3. ) { float w = me.x < 0. ? .004 + .016 * smoothstep( .0, -.05, me.x ) * smoothstep( -.10, -.05, me.x ) : .004; float arc_ = length( me / vec2( .046, .034 ) ) - 1.; es = max( smoothstep( .34, .22, abs( arc_ - .12 ) ), smoothstep( .003, -.003, abs( me.y - .012 - ( -me.x - .035 ) * .55 ) - .010 * smoothstep( -.105, -.035, me.x ) ) * step( me.x, -.030 ) * step( -.105, me.x ) ); }
   else if ( sk_ == 4. ) sc = mix( uShadow.rgb, uShadow2.rgb, smoothstep( -.045, .045, me.x + ( n2.r - .5 ) * .02 ) ); else if ( sk_ == 5. ) es = smoothstep( 1.1, .85, length( me / vec2( .078, .060 ) ) );
   es *= isHead * uShadow.a * side_ * ( 1. - eyeM ); float gls = step( .5, sk_ ) * step( sk_, 1.5 ); col = mix( col, sc * ( 1. + gls * .8 * step( .80, tri( p, 70. ).g ) ), es * .88 ); shine *= 1. + es; rough = mix( rough, .24, es * gls ); if ( sk_ == 2. ) gEmi += sc * es * .8; if ( sk_ == 4. ) gEmi += sc * es * .06;
   vec2 mb = h.yz - vec2( .25, -.075 ); float bk = uFx.x, bl = exp( -pow( length( mb / vec2( .075, .055 ) ), 2. ) ) * .62; if ( bk == 1. ) bl = .9 * smoothstep( .034, .030, length( mb ) ); else if ( bk == 2. ) { vec2 g = mb / .017; vec2 id = floor( g ); bl = .85 * smoothstep( .16, .10, length( fract( g ) - .5 - ( vec2( pH( id ), pH( id + 5. ) ) - .5 ) * .6 ) ) * step( .35, pH( id + 2. ) ) * smoothstep( .085, .05, length( mb ) ); } else if ( bk == 3. ) bl = .92 * pE( pHeart( vec2( mb.x, mb.y ), .032 ) ); else if ( bk == 4. ) bl = .92 * pE( pStar( mb, .034 ) ); else if ( bk == 5. ) bl = .9 * smoothstep( .009, .006, abs( abs( mb.y + mb.x * .3 ) - .014 ) ) * smoothstep( .06, .045, abs( mb.x ) );
   bl *= isHead * uBlush.a * smoothstep( .04, .08, h.x ); col = mix( col, uBlush.rgb * mix( bk > .5 ? .7 : .22, 1., smoothstep( .02, .35, dot( col, vec3( .33 ) ) ) ), bl );
   float lp = isHead * uLip.a * max( mouM, smoothstep( .515, .54, h.y ) * smoothstep( -.085, -.10, h.z ) ), lk = uLip2.a; vec3 lc_ = lk == 2. ? mix( uLip2.rgb, uLip.rgb, smoothstep( .60, .545, h.y ) ) : uLip.rgb; col = mix( col, lc_, lp * .92 ); rough = mix( rough, lk == 1. ? .08 : .18, lp ); }
 // sẹo dài chém qua mắt của ngựa chột
 if ( uFx.z > .5 && ( uFx.z < 1.5 ? p.x > 0. : p.x < 0. ) ) { vec2 e_ = h.yz; float wv_ = .004 * sin( e_.x * 90. ), d_ = seg( e_ + vec2( 0., wv_ ), vec2( .045, .085 ), vec2( .235, -.055 ) ), l_ = isHead * smoothstep( .02, .05, h.x ), w_ = .0052 * ( 1. - .5 * smoothstep( .06, .12, abs( e_.x - .137 ) ) ); float in_ = smoothstep( w_ + .0015, w_ - .001, d_ ) * l_, out_ = smoothstep( .013, .005, d_ ) * l_; col = mix( col, vec3( .16, .055, .045 ), out_ * .45 ); col = mix( col, vec3( .62, .33, .28 ) * ( .8 + .4 * n2.r ), in_ ); float t_ = ( e_.x - .045 ) / .19, st_ = smoothstep( .0022, .0010, abs( fract( t_ * 7. ) - .5 ) / 7. * .23 ) * smoothstep( .017, .014, d_ ) * l_ * step( .10, abs( t_ - .48 ) ); col = mix( col, vec3( .05, .02, .018 ), st_ ); rough = mix( rough, .34, in_ ); hgt += ( out_ - in_ * .6 ) * .0016; shine *= 1. - .8 * out_; }
 // móng
 float hoof = smoothstep( .004, -.004, p.y - hoofY - ( n2.r - .5 ) * .01 ); vec3 hc = mix( vec3( .045, .036, .030 ), vec3( .30, .22, .15 ), sock ); hc *= .75 + .5 * texture2D( uNoise, vec2( atan( p.x - sign( p.x ) * .2, p.z - ( fore ? .69 : -.89 ) ) * .9, p.y * .25 ) ).g; hc *= .96 + .04 * sf( p.y * 380. ); float hr = .5;
 if ( uHoofA.w > -.5 && hoof > .01 ) { vec2 hq = vec2( atan( p.x - sign( p.x ) * .2, p.z - ( fore ? .69 : -.89 ) ) * .075, p.y ); hc = pat( uHoofA.w, uHoofA.w > 39.5 ? hq : hq * 2.1, uHoofA.rgb, uHoofB.rgb ) * ( .92 + .12 * n2.r ); hr = mix( .62, .07, uHoofB.w ); if ( uFx.y > .01 ) gEmi += hoof * uFx.y * ( uHoofA.w > 39.5 ? uHoofB.rgb * smoothstep( .030, .024, p.y ) : uHoofB.rgb * pg ); }
 col = mix( col, hc, hoof ); rough = mix( rough, hr, hoof ); shine *= 1. - hoof;
 // băng cuốn chân
 if ( uPaint.y > .5 && hoof < .5 ) { float y0 = fore ? .21 : .20, y1 = fore ? .45 : .56, w = smoothstep( y0 - .003, y0 + .003, p.y ) * smoothstep( y1 + .003, y1 - .003, p.y ); if ( w > .01 ) { float an = atan( p.x - sign( p.x ) * .2, p.z - ( fore ? .61 : -.97 ) ) / 6.28318, u = fract( p.y / .055 + an ); pg = 0.; vec3 wc = pat( uWrapA.w, vec2( an * .36, p.y ), uWrapA.rgb, uWrapB.rgb ) * ( .75 + .3 * n2.r ) * ( .82 + .18 * smoothstep( 0., .18, u ) ); gEmi += wc * pg * w; wc = mix( wc, uWrapB.rgb, step( abs( p.y - ( y1 - .012 ) ), .009 ) ); col = mix( col, wc, w ); rough = mix( rough, .88, w ); shine *= 1. - w; hgt += w * ( .004 + .0022 * smoothstep( 0., .2, u ) + .0004 * fur.g ); } }
 // bờm, tóc mái và đuôi của lưới gốc: sợi dài thay cho mảng màu phẳng
 if ( p.z > -.8 ) hairM *= smoothstep( .040, .020, abs( p.x ) ) * smoothstep( 1.18, 1.10, p.z ) * .8;
 if ( uPaint.z > .5 && p.z > -.8 && hairM > .01 ) { col *= 1. - .38 * hairM * smoothstep( .3, .7, n2.r ); hairM = 0.; }
 if ( hairM > .01 ) { vec3 tt = p.z < -.8 ? vec3( 0., .02, -1. ) : p.z > 1.14 ? vec3( 0., -.5, .86 ) : normalize( vec3( sign( p.x ) * .8, -.55, -.2 ) ); vec3 qq = p - tt * dot( p, tt ) * .97; float s1 = tri( qq, 1.5 ).g, s2 = tri( qq, .55 ).g, s3 = tri( qq, 3.3 ).r; float tip = p.z < -.8 ? smoothstep( -1.1, -1.95, p.z ) : .35; vec3 hc2 = mix( uK[5], uK[6], clamp( tip * .8 + ( s3 - .5 ) * .9, 0., 1. ) ) * ( .30 + .75 * s1 + .65 * s2 ); col = mix( col, hc2, hairM ); hgt = mix( hgt, ( s1 + s2 * .5 ) * .0022 * near, hairM ); rough = mix( rough, .62, hairM ); shine = mix( shine, 1.3, hairM ); }
 // mồ hôi + mưa: sẫm và bóng thành mảng ở cổ, ngực, hông
 float sw = clamp( uP.z * ( smoothstep( .3, .75, p.z ) * smoothstep( 1., 1.3, p.y ) + .75 * smoothstep( -.2, -.5, p.z ) * smoothstep( .9, 1.2, p.y ) + .35 ) * smoothstep( .36, .62, n1.r + n2.r * .25 ) + uWet * ( .55 + .6 * n1.r ), 0., 1. ) * ( 1. - hoof );
 col *= 1. - .42 * sw; rough = mix( rough, .27, sw * .85 );
 // bụi khô bám chân và bụng; bùn thật tích dần theo quãng đường ướt, bắn cao tới bụng và ngực
 float dst = uX.w * ( smoothstep( .95, .05, p.y ) * .75 + smoothstep( .2, -.8, rn.y ) * .25 ) * smoothstep( .25, .75, n2.r * .7 + fur2.g * .4 ) * ( 1. - uWet * .3 ); col = mix( col, mix( vec3( .23, .15, .09 ), vec3( .06, .04, .028 ), uWet ), dst * .75 ); shine *= 1. - .7 * dst; rough = mix( rough, .85, dst * ( 1. - uWet ) );
 float ml = .12 + uMud * 1.45, mud = uMud * smoothstep( ml + .25, ml - .35, p.y + ( n1.r - .5 ) * .7 ) + uMud * smoothstep( .10, .0, abs( tri( p + .7, 6.3 ).r - .5 ) + ( p.y - 1.2 ) * .22 ) * .8 * step( .35, n2.r ); mud = smoothstep( .32, .62, mud + ( fur2.g - .5 ) * .35 ); col = mix( col, vec3( .085, .054, .032 ) * ( .7 + .6 * n2.r ), mud * .92 ); rough = mix( rough, mix( .9, .3, uWet ), mud ); shine *= 1. - .9 * mud; hgt += mud * ( .0012 + .0016 * fur2.g );
 col *= mix( .55, 1., smoothstep( .1, .8, gAO ) );
 // mắt: con ngươi ngang, mống nâu, bóng ướt
 if ( eyeM > .5 ) { vec4 ey = p.x > 0. ? uEyeL : uEyeR; vec3 e = vec3( h.x - .062, h.y - .138, h.z - .010 ) / .050; float r = length( e.yz ), an = atan( e.z, e.y ), fib = .7 + .5 * texture2D( uNoise, vec2( an * .9, r * .25 ) ).g; bool own = ey.w > -.5; vec3 ic = ( own ? ey.rgb : vec3( .52, .27, .055 ) ) * fib * mix( 1.15, .60, smoothstep( .2, .8, r ) ); float ty = ey.w, pu = max( abs( e.y ) * .60, abs( e.z ) * ( 2.0 - .5 * abs( e.y ) ) ), pm = smoothstep( .34, .27, pu ), rimM = smoothstep( .62, .76, r );
  if ( own && ty == 1. ) pm = smoothstep( .16, .11, abs( e.y ) + .16 * smoothstep( .25, .62, abs( e.z ) ) ); col = mix( ic, vec3( .003 ), pm ); col = mix( col, vec3( .030, .016, .010 ), rimM ); rough = .045;
  if ( own && ty == 2. ) { gEmi += ey.rgb * ( 1. - rimM * .6 ) * ( 1.6 + .5 * sin( uTime * 3. ) ) * ( 1. - .7 * pm ); }
  else if ( own && ty == 3. ) { col = mix( ey.rgb * .55, ey.rgb * .30, smoothstep( .15, .55, r ) ) * ( .75 + .4 * texture2D( uNoise, e.yz * .16 ).r ); col = mix( col, vec3( .20, .05, .04 ), smoothstep( .55, .95, r ) * .5 ); rough = .16; if ( uFx.z > .5 ) col = mix( col, vec3( .42, .20, .17 ), smoothstep( .10, .04, abs( e.y * .59 + e.z * .80 ) ) * .55 ); }
  else if ( own && ty == 4. ) { col = mix( vec3( .8 ), vec3( .01 ), smoothstep( -.15, .15, sin( an + r * 15. - uTime * 3. ) ) ); }
  else if ( own && ( ty == 5. || ty == 6. ) ) { float d = ty == 5. ? pStar( e.yz, .50 ) : pHeart( vec2( e.y, e.z ), .56 ); col = mix( vec3( .006, .004, .010 ), ey.rgb, smoothstep( .03, -.03, d ) ); gEmi += ey.rgb * smoothstep( .03, -.03, d ) * .25; }
  else if ( own && ty == 7. ) { pg = 0.; col = pat( 17., e.yz * .12, vec3( .02, .01, .08 ), vec3( .25, .75, 1. ) ); gEmi += col * ( .5 + pg ); col = mix( col, vec3( .002 ), smoothstep( .22, .16, r ) ); }
  else if ( own && ty == 8. ) { col = uK[4] * ( .7 + .5 * n2.r ); float cr = smoothstep( .10, .04, abs( e.z + .30 - .35 * e.y * e.y ) ); col = mix( col, vec3( .008 ), cr ); rough = .5; }
  shine = 0.; gAO = .8; hgt = 0.; }
 ` + BREED_END + ` float lum = dot( col, vec3( .3, .59, .11 ) ); shine *= mix( .22, 1., smoothstep( .0, .14, lum ) ) * mix( .55, 1., clamp( uBrB.w, 0., 1. ) );          // lông sẫm nuốt sáng: vệt bóng yếu và hẹp, không ngả xám
 gS = vec4( mix( .055, .13, sw ) * shine, mix( 42., 110., sw ), .75 * shine * ( 1. + uBrB.w ), 11. ); gS.x *= 1. + .8 * uBrB.w; gRim = .95 * shine * ( 1. - eyeM );
 float gFur = mix( mix( .28, 1., smoothstep( .0, .14, lum ) ), 1., max( gBare, max( max( eyeM, mouM ), sw * .6 ) ) ); diffuseColor.rgb = col; float gRough = rough, gHgt = hgt;`;

function patch(mat, un, kind) {
  const D = kind === 'decor';
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + GOAT_V + (D ? '\n attribute vec4 aN;' : GOAT_SKIN) + COMMON_V + (D ? DECOR_V : ''))
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n vR = position; vRN = normal; vC = aC; vRg = aR; ${D ? 'vec3 gp_ = aN.w > .001 ? goat( aN.xyz ) + ( position - aN.xyz ) * ( uG1.w > .5 ? aN.w : 1. ) : goat( position ); if ( aN.w < .001 ) objectNormal = goatN( position, normal, gp_ );' : 'vec3 gq_ = position + normal * uBreath * smoothstep( .5, .1, abs( position.z - .02 ) ) * smoothstep( .95, 1.2, position.y ) * smoothstep( 1.65, 1.45, position.y ) - normal * max( max( aIn.x * uCloth.x, aIn.y * uCloth.y ), max( aIn.z * uCloth.z, aIn.w * uCloth.w ) ); vec3 gp_ = goat( goatSkin( gq_, aR.z ) ); objectNormal = position.y < .2 ? goatN2( position, normal, aR.z ) : goatN( position, normal, goat( position ) );'}${D ? ' vTa = aT; vTb = aV;' : ''} vec3 fl = ${D ? 'vec3( .2, .1, 1. )' : 'flowDir( position )'}; fl = normalize( fl - objectNormal * dot( fl, objectNormal ) );`)
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n fl = ( skinMatrix * vec4( fl, 0. ) ).xyz; vT = normalize( ( modelViewMatrix * vec4( fl, 0. ) ).xyz );')
      .replace('#include <begin_vertex>', 'vec3 transformed = gp_;');
    if (D) s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += decorMove( transformed );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON_F.replace('gAO;', `gAO;\n${COMMON_V.slice(COMMON_V.indexOf('vec3 flowDir')).replace('flowDir(', 'flowDirF_(')}\n vec3 flowDirF( vec3 p ) { return normalize( flowDirF_( p ) ); }`) + (D ? DECOR_F : COAT_F))
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + RE_COAT)
      .replace('#include <map_fragment>', '').replace('#include <color_fragment>', '')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + (D ? '' : 'material.specularColorBlended *= gFur; material.specularF90 *= gFur;'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', `float metalnessFactor = ${D ? 'gMetal' : 'gMet'};`)
      .replace('#include <normal_fragment_maps>', '')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEmi;')
      .replace('#include <aomap_fragment>', AO_F)
      .replace('#include <opaque_fragment>', (D ? 'if ( gKill > .5 ) discard;\n' : '') + SAFE_F)
      .replace('#include <logdepthbuf_fragment>', '#include <logdepthbuf_fragment>\n#include <normal_fragment_begin>\n' + (D ? DECOR_MAIN : COAT_MAIN) + '\n normal = bumpN( normal, gHgt, ' + (D ? 'mix( 1., .3, smoothstep( .0020, .0085, length( fwidth( vViewPosition.xy ) ) ) )' : '1.') + ' ); gT = normalize( vT - normal * dot( vT, normal ) );');
    // normal_fragment_begin đã chèn sớm: bỏ bản gốc phía sau
    const a = s.fragmentShader.indexOf('#include <normal_fragment_begin>'), b = s.fragmentShader.lastIndexOf('#include <normal_fragment_begin>'); if (b > a) s.fragmentShader = s.fragmentShader.slice(0, b) + s.fragmentShader.slice(b + 32);
  };
  mat.customProgramCacheKey = () => 'vobao-' + kind; return mat;
}

/** Chất liệu đổ bóng cho da và đồ: cùng phép biến hình, để bóng khớp với dáng. */
function shadeMat(un, D) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: D ? THREE.DoubleSide : THREE.FrontSide }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + GOAT_V + (D ? '\n attribute vec4 aN;' : GOAT_SKIN + '\n attribute vec4 aR;')).replace('#include <begin_vertex>', D ? 'vec3 transformed = aN.w > .001 ? goat( aN.xyz ) + ( position - aN.xyz ) * ( uG1.w > .5 ? aN.w : 1. ) : goat( position );' : 'vec3 transformed = goat( goatSkin( position, aR.z ) );'); }; d.customProgramCacheKey = () => 'vobao-shade' + (D ? 1 : 0); return d; }

// ---------- bờm và đuôi: dải sợi alpha-test uốn theo gió trong vertex shader
const HAIR_V = `attribute vec4 aH; attribute vec3 aD, aS, aO; varying vec2 vU; varying vec3 vT; varying vec4 vH; uniform float uTime, uSpd; uniform vec3 uGust; uniform float uHair;`;
const HAIR_BEGIN = ` // đuôi. aH: t, dài, ngẫu nhiên, loại
 float t = aH.x, rd = aH.z; vec3 rp = ( skinMatrix * vec4( goat( position ), 1. ) ).xyz, tan = normalize( mat3( skinMatrix ) * aD ), sd = mat3( skinMatrix ) * aS * uHair;
 float fl = uTime * ( 9. + 7. * uSpd ); vec3 wv = vec3( sin( fl + rd * 23. - t * 4. + position.z * 9. ), .7 * sin( fl * 1.23 + rd * 41. - t * 3.4 + position.z * 7. ), .4 * sin( fl * .8 + rd * 11. ) );
 rp += wv * vec3( .05, .035, .02 ) * t * t * ( .22 + uSpd ) + tan * .02 * t * t * wv.y * uSpd + uGust * .10 * t * t;
 vec3 transformed = rp + sd * ( 1. - .35 * t ); vT = normalize( ( modelViewMatrix * vec4( tan, 0. ) ).xyz ); vU = uv; vH = aH; vec3 objectNormal = normalize( cross( tan, sd ) );`;
function hairMat(un, map) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9, envMapIntensity: .5, map, alphaTest: .32, alphaToCoverage: true });
  const vert = (s) => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GOAT_V + HAIR_V); };
  m.onBeforeCompile = (s) => {
    vert(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '').replace('#include <morphnormal_vertex>', '').replace('#include <skinnormal_vertex>', '').replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n mat4 skinMatrix = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;\n' + HAIR_BEGIN).replace('#include <begin_vertex>', '').replace('#include <skinning_vertex>', '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec2 vU; varying vec3 vT; varying vec4 vH; ' + HAIR_U + ' vec3 gT; float gShift, gThin, gOcc = 1.;')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + HAIR_LIGHT)
      .replace('#include <opaque_fragment>', SAFE_F)
      .replace('#include <map_fragment>', 'vec4 sx = texture2D( map, vU ); diffuseColor.a = sx.a * ( .75 + .25 * smoothstep( 1., .7, vH.x ) ); ' + DYE_F + ' diffuseColor.rgb = hb * ( .45 + .85 * sx.r ) * ( 1. - .45 * uWet ) * mix( .55, 1., smoothstep( 0., .35, vH.x ) ); gT = normalize( vT ); gShift = ( sx.g - .5 ) * .34; gThin = .35 + .65 * vH.x;');
  };
  m.customProgramCacheKey = () => 'vobao-hair';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4, side: THREE.DoubleSide });
  d.onBeforeCompile = (s) => { vert(s); s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n mat4 skinMatrix = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;\n' + HAIR_BEGIN.replace('vec3 objectNormal =', 'vec3 oN =')).replace('#include <begin_vertex>', '').replace('#include <skinning_vertex>', ''); };
  d.customProgramCacheKey = () => 'vobao-hairdepth'; return [m, d];
}
// ---------- lọn tóc khối: chân gắn da, tâm lọn (aO) và vỏ (aS) cộng thêm; khi chạy lọn mềm trôi dần theo gió
const LOCK_V = `attribute vec4 aH; attribute vec3 aD, aS, aO, aU; varying vec3 vT, vB; varying vec4 vH; varying vec3 vU; uniform float uTime, uSpd, uBob; uniform vec3 uGust;`;
const LOCK_BEGIN = ` // aH: t, vùng (< .27 tóc, còn lại bờm), ngẫu nhiên, 5 + độ thoáng. aU: vòng quanh, chiều dài tới đây (m), độ mềm
 mat3 sk = mat3( skinMatrix ); float t = aH.x, rd = aH.z, len = aU.y, lo = aU.z; vec3 rp = ( skinMatrix * vec4( goat( position ), 1. ) ).xyz, off = sk * goatD( position, aO ), d0 = normalize( sk * aD );
 float fl = uTime * ( 6. + 9. * uSpd ); vec3 wv = vec3( sin( fl + rd * 23. - t * 3.4 + position.z * 9. ), .7 * sin( fl * 1.23 + rd * 41. - t * 3. + position.z * 7. ), .4 * sin( fl * .8 + rd * 11. ) );
 vec3 wd = normalize( vec3( ( off.x > 0. ? .34 : -.34 ) * ( .5 + rd ), .16 + uBob * .7 + .34 * rd, -1. ) + uGust * .5 + wv * .16 ); float q = lo * clamp( uSpd * ( .62 + .4 * rd ), 0., 1. ) * smoothstep( 0., .55, t ) * .86;
 off = mix( off, wd * len, q ); off += wv * len * t * ( .012 + ( .05 + .09 * lo ) * uSpd ) + vec3( 0., uBob * .10 * ( 1. - lo * .5 ), 0. ) * len * t;
 vec3 tan = normalize( mix( d0, wd, q ) ), objectNormal = normalize( sk * normal ); objectNormal = normalize( objectNormal - tan * dot( tan, objectNormal ) * q );
 vec3 transformed = rp + off + sk * aS * ( uG1.w > .5 ? .90 : 1. ); vT = normalize( ( modelViewMatrix * vec4( tan, 0. ) ).xyz ); vU = aU; vH = aH;`;
const DYE_F = `bool tp = vH.w > 2.5 ? vH.y < .27 : vH.w > 1.5; float dm = tp ? uDye.x : uDye.y; vec3 c0 = tp ? uT0 : uD0, c1 = tp ? uT1 : uD1, c2 = tp ? uT2 : uD2, hb; bool tl_ = vH.w < 2.5 && ! tp; float zn = vH.w > 2.5 ? vH.y : clamp( vH.x * .8 + vH.z * .2, 0., 1. ); if ( dm > 3.5 ) hb = tl_ ? mix( c1, c0, smoothstep( .15, .5, vH.x + vH.z * .2 ) ) : mix( c0, c1, smoothstep( .44, .56, abs( fract( zn * 8.5 + vH.x * .10 ) - .5 ) * 2. ) * smoothstep( 1.05, .75, vH.x ) ); else if ( dm > 2.5 ) hb = clamp( abs( fract( zn * .85 + vec3( 1., .667, .333 ) ) * 6. - 3. ) - 1., 0., 1. ) * .8 + .03; else if ( dm > 1.5 ) hb = zn < .34 ? c0 : zn < .67 ? c1 : c2; else if ( dm > .5 ) hb = mix( c0, c1, smoothstep( .22, .70, vH.x + ( vH.z - .5 ) * .2 ) ); else hb = mix( c0, c1, clamp( vH.x * .75 + ( vH.z - .5 ) * .5, 0., 1. ) );`;
const HAIR_U = 'uniform vec3 uRoot, uTip, uD0, uD1, uD2, uT0, uT1, uT2; uniform vec2 uDye; uniform float uWet;';
const HAIR_LIGHT = `
 void RE_Direct_Hair( const in IncidentLight directLight, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 CN, const in PhysicalMaterial material, inout ReflectedLight r ) {
  vec3 L = directLight.direction, H = normalize( L + V ), T1 = normalize( gT + N * gShift ), T2 = normalize( gT + N * ( gShift - .16 ) ); float tl = dot( gT, L ), th1 = dot( T1, H ), th2 = dot( T2, H ), nl = dot( N, L );
  float sf = clamp( nl * .72 + .28, 0., 1. ), df = mix( sf, sqrt( max( 0., 1. - tl * tl ) ) * ( .35 + .65 * sf ), .35 ), vis = smoothstep( -.2, .35, nl ), s1 = pow( sqrt( max( 0., 1. - th1 * th1 ) ), 90. ), s2 = pow( sqrt( max( 0., 1. - th2 * th2 ) ), 16. ), bk = pow( clamp( dot( -V, L ), 0., 1. ), 5. );
  r.directDiffuse += directLight.color * material.diffuseColor * ( df * .29 + bk * gThin * .16 ) * gOcc; r.directSpecular += directLight.color * gOcc * vis * ( s1 * mix( .012, .09, uWet ) + s2 * material.diffuseColor * .10 );
 }
 #undef RE_Direct
 #define RE_Direct RE_Direct_Hair`;
function lockMat(un, map) {
  const skinned = (s, begin) => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GOAT_V + LOCK_V).replace('#include <beginnormal_vertex>', '').replace('#include <morphnormal_vertex>', '').replace('#include <skinnormal_vertex>', '').replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n mat4 skinMatrix = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;\n' + begin).replace('#include <begin_vertex>', '').replace('#include <skinning_vertex>', ''); };
  const m = new THREE.MeshStandardMaterial({ roughness: .86, envMapIntensity: .8, map }); m.onBeforeCompile = (s) => { skinned(s, LOCK_BEGIN);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vT, vB, vU; varying vec4 vH; ${HAIR_U} vec3 gT; float gShift, gThin, gOcc;`).replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + HAIR_LIGHT)
      .replace('#include <opaque_fragment>', SAFE_F).replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gOcc; reflectedLight.indirectSpecular *= gOcc * gOcc;')
      .replace('#include <map_fragment>', `float ao = ( vH.w - 5. ) / .95; vec2 su = vec2( vU.x * 1.5 + vH.z * 3.7, .04 + .42 * vH.x ); vec4 sx = texture2D( map, su ); float ph = vU.x * 6.28318; ${DYE_F}
 diffuseColor.rgb = hb * ( .62 + .55 * sx.r ) * ( .84 + .32 * vH.z ) * ( 1. - .45 * uWet ) * mix( .62, 1.08, ao ); gOcc = mix( .42, 1., ao ); gThin = .2 + .8 * vH.x * vH.x; gShift = ( sx.g - .5 ) * .34;`)
      .replace('#include <normal_fragment_maps>', `gT = normalize( vT ); { vec3 sd = cross( gT, normal ); float hs = texture2D( map, su + vec2( .012, 0. ) ).r - texture2D( map, su - vec2( .012, 0. ) ).r; normal = normalize( normal + sd * hs * .9 ); }`); }; m.customProgramCacheKey = () => 'vobao-lock';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => skinned(s, LOCK_BEGIN.replace('objectNormal = normalize( sk * normal );', 'oN = sk * normal;').replace('objectNormal = normalize( objectNormal - tan * dot( tan, objectNormal ) * q );', '')); d.customProgramCacheKey = () => 'vobao-lockdepth'; return [m, d];
}
/** Đuôi dê: ngắn, dẹt, vểnh lên; trên che lông, dưới trắng hơn. */
function goatTail(S, bones, k) {
  const r = rng(9), O = [], P = [], D = [], Sd = [], Hh = [], U = [], J = [], W = [], I = [], ix = (n) => bones.findIndex((b) => b.name === n), tb = ix('Tail_Base'), bb = ix('Back_Back'), b0 = [0, 1.585, -.955], n = Math.round(110 * k), wd = k > .8 ? 1 : k > .5 ? 1.35 : 1.8, seg = k > .8 ? 5 : 3;
  for (let i = 0; i < n; i++) { const t0 = r() * .62, e = (r() - .5) * 2, L = .17 * (1 - t0 * .45) * (.75 + .5 * r()), dn = r(), rd = r(), u0 = r() * .6, b = P.length / 3; const mid = (t) => [0, b0[1] + .20 * t - .05 * t * t, b0[2] - .10 * t - .07 * t * t], c = mid(t0), up = [e * .35, .62 - .9 * dn * .55, -.78], l = Math.hypot(...up);
    for (let s = 0; s <= seg; s++) for (const g of [-1, 1]) { const t = s / seg, d = [up[0] / l, up[1] / l - .5 * t, up[2] / l]; O.push(0, 0, 0); P.push(c[0] + e * .022 + d[0] * L * t, c[1] + .012 - dn * .024 + (up[1] / l * t - .25 * t * t) * L, c[2] + d[2] * L * t); D.push(...d); Sd.push(g * .5 * .046 * wd, g * .006 * e, 0); Hh.push(t, L, rd, 1); U.push(u0 + (g > 0 ? .4 : 0), t); J.push(tb, bb, 0, 0); W.push(.35, .65, 0, 0); }
    for (let s = 0; s < seg; s++) { const a = b + s * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  const g = new THREE.BufferGeometry(), f = (m, a, s) => g.setAttribute(m, new THREE.BufferAttribute(new Float32Array(a), s)); f('position', P, 3); f('aD', D, 3); f('aO', O, 3); f('aS', Sd, 3); f('aH', Hh, 4); f('uv', U, 2); f('skinWeight', W, 4); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(J), 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); return g;
}

/** Độ dài một sải (m) theo tốc độ. Trùng với strideLen trong native/race.cpp. */
export const strideLen = (v) => Math.min(6.2, 1.1 + .27 * v);
const GAITS = ['walk', 'trot', 'canter', 'gallop', 'gallopHarsh'], NT = 96, FEET = ['Rear_HoofL', 'Rear_HoofR', 'Front_HoofL', 'Front_HoofR'];
const wrap = (x) => x - Math.floor(x + .5);

export async function create(ctx) {
  const { U } = ctx, group = new THREE.Group(); group.name = 'horses';
  const hg = await ctx.loadGLB(horseBytes); let src = null; hg.scene.updateMatrixWorld(true); hg.scene.traverse((o) => { if (o.isSkinnedMesh) src = o; });
  const sb = src.skeleton.bones, NB = sb.length, PAR = Int16Array.from(sb, (b) => sb.indexOf(b.parent)), IBM = new Float64Array(NB * 16), ix = {};
  const REST = new Float32Array(NB * 10); sb.forEach((b, i) => { ix[b.name] = i; IBM.set(src.skeleton.boneInverses[i].elements, i * 16); REST.set([...b.position.toArray(), ...b.quaternion.toArray(), ...b.scale.toArray()], i * 10); });
  const bones = sb.map((b, i) => ({ name: b.name, w: new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).toArray(), par: PAR[i] }));
  // clip -> bảng phẳng: mỗi khung NB x (vị trí 3, xoay 4, co giãn 3), đúng từng số của bản Unity
  const clips = {}; for (const a of hg.animations) { const n = a.tracks[0].times.length, d = new Float32Array(n * NB * 10); for (let f = 0; f < n; f++) d.set(REST, f * NB * 10);
    for (const t of a.tracks) { const [nm, pr] = t.name.split('.'), b = ix[nm], [o, s] = pr === 'quaternion' ? [3, 4] : pr === 'position' ? [0, 3] : [7, 3]; for (let f = 0; f < n; f++) for (let k = 0; k < s; k++) d[(f * NB + b) * 10 + o + k] = t.values[f * s + k]; } clips[a.name] = { n, dur: a.duration, d }; }

  // hình học: đúng một lưới gốc cho mọi mức chất lượng
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.8), sg = src.geometry, cnt0 = sg.attributes.position.count, gBody = new THREE.BufferGeometry(), F32 = (n) => { const a = sg.attributes[n], o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let e = 0; e < a.itemSize; e++) o[i * a.itemSize + e] = a.getComponent(i, e); return o; };
  const c0 = F32('color'), r0 = Uint8Array.from({ length: cnt0 }, (_, i) => Math.round(c0[i * 4 + 1] * 255)), g0 = new Uint8Array(cnt0 * 4); for (let i = 0; i < cnt0; i++) { const k = [-1, 0, 1, -1, 2, 3][r0[i]]; if (k >= 0) g0[i * 4 + k] = 255; }
  const { P: P0, N: N0, W: W0, J: J0, C: C0, I: I0, R: REG, G: RG } = refine({ P: F32('position'), N: F32('normal'), W: F32('skinWeight'), J: sg.attributes.skinIndex.array, C: c0, R: r0, G: g0, I: sg.index.array }, ctx.quality ? .05 : .1, 2, ctx.quality ? .022 : .035), cnt = REG.length;
  // cắt đuôi ngựa cũ: mọi đỉnh đuôi gom về giữa vành gốc đuôi, thành miếng da phẳng bịt kín
  { const rear = (i) => REG[i] === 4 && P0[i * 3 + 2] < -.6, key = (i) => [0, 1, 2].map((e) => Math.round(P0[i * 3 + e] * 1e4)).join(), rim = new Set(), all4 = new Map(); for (let i = 0; i < cnt; i++) { const k = key(i); all4.set(k, (all4.get(k) ?? true) && rear(i)); } for (let t = 0; t < I0.length; t += 3) { const v = [I0[t], I0[t + 1], I0[t + 2]]; if (v.some((i) => !all4.get(key(i)))) for (const i of v) rim.add(key(i)); }
    const L = [], c = [0, 0, 0]; for (let i = 0; i < cnt; i++) if (rear(i)) { if (rim.has(key(i))) for (let e = 0; e < 3; e++) c[e] += P0[i * 3 + e]; else L.push(i); RG[i * 4 + 2] = 0; } let n = 0; for (let i = 0; i < cnt; i++) if (rear(i)) n++; n -= L.length; for (const i of L) { P0[i * 3] = 0; P0[i * 3 + 1] = c[1] / n + .03; P0[i * 3 + 2] = c[2] / n - .010; N0.set([0, .2, -.98], i * 3); } }
  // đuôi ngựa cũ xẹp thành gốc đuôi dê: dồn trọng số các khớp đuôi về hông
  { const tb = ix.Tail_Base, bb = ix.Back_Back, T = new Set(bones.map((b, i) => (/^Tail/.test(b.name) ? i : -1)).filter((i) => i >= 0)); for (let i = 0; i < cnt; i++) { let q = 0; const L = []; for (let e = 0; e < 4; e++) { const w = W0[i * 4 + e], j = J0[i * 4 + e]; if (T.has(j)) q += w; else if (w) L.push([j, w]); } if (!q) continue; L.push([tb, q * .35]); const o = L.find((x) => x[0] === bb); if (o) o[1] += q * .65; else L.push([bb, q * .65]); L.sort((a, b) => b[1] - a[1]); const s = L.slice(0, 4).reduce((a, x) => a + x[1], 0); for (let e = 0; e < 4; e++) { J0[i * 4 + e] = L[e]?.[0] ?? 0; W0[i * 4 + e] = (L[e]?.[1] ?? 0) / s; } } }
  for (const [n, a, s] of [['position', P0, 3], ['normal', N0, 3], ['skinWeight', W0, 4]]) gBody.setAttribute(n, new THREE.BufferAttribute(a, s)); gBody.setAttribute('aC', new THREE.BufferAttribute(C0, 4)); gBody.setAttribute('aR', new THREE.BufferAttribute(RG, 4, true)); gBody.setAttribute('skinIndex', new THREE.BufferAttribute(J0, 4)); gBody.boundingSphere = sphere; { const a = new Float32Array(cnt * 4), q = (f) => .022 * sm(.012, .05, f); for (let i = 0; i < cnt; i++) { const p = [P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]]; ['top', 'pants', 'vest', 'short'].forEach((k, e) => { a[i * 4 + e] = q(REGION[k](p)); }); } gBody.setAttribute('aIn', new THREE.BufferAttribute(a, 4)); }
  // mảng tóc mái của bản gốc là khối rời đặt lên đỉnh đầu: bỏ hẳn, tóc nay dựng từng lọn
  const weld = (() => { const m = new Map(), w = new Int32Array(cnt); for (let i = 0; i < cnt; i++) { const k = Math.round(P0[i * 3] * 1e4) + ',' + Math.round(P0[i * 3 + 1] * 1e4) + ',' + Math.round(P0[i * 3 + 2] * 1e4); if (!m.has(k)) m.set(k, i); w[i] = m.get(k); } return w; })();
  const loose = (() => { const p = Int32Array.from({ length: cnt }, (_, i) => i), f = (a) => { while (p[a] !== a) a = p[a] = p[p[a]]; return a; }; for (let t = 0; t < I0.length; t += 3) for (const q of [1, 2]) p[f(weld[I0[t]])] = f(weld[I0[t + q]]); const pure = new Map(); for (let i = 0; i < cnt; i++) { const r = f(weld[i]); pure.set(r, (pure.get(r) ?? true) && REG[i] === 4); } return (i) => pure.get(f(weld[i])); })();
  const I1 = I0.filter((_, i) => !loose(I0[i - i % 3])); gBody.setIndex(new THREE.BufferAttribute(I1, 1)); const skull = createSurface(P0, N0, J0, W0, I1, (a, b, c) => [a, b, c].every((v) => { const x = P0[v * 3], y = P0[v * 3 + 1], z = P0[v * 3 + 2]; return z > .3 && y > 1.05 && (REG[v] === 0 || REG[v] === 4 || REG[v] === 5) && !(y > 2.18 && Math.abs(x) > .045); })), push = skullTable(skull);
  const S = createSurface(P0, N0, J0, W0, I0, (a, b, c) => [a, b, c].every((v) => (REG[v] === 0 || REG[v] === 4 || REG[v] === 5) && (REG[v] !== 4 || P0[v * 3 + 2] < 1.2) && P0[v * 3 + 2] > -1.05));
  const gHair = [1, .6, .35].map((k) => { const g = goatTail(S, bones, k); g.boundingSphere = sphere; return g; }), decor = await createDecor(ctx, { S, skull, bones, ix, sphere, P: P0, I: I1, skin: { P: P0, N: N0, J: J0, W: W0, I: I1, weld, skip: (v) => !(REG[v] === 0 || REG[v] === 3 || REG[v] === 5 || (REG[v] === 4 && P0[v * 3 + 2] > -.8)) } });
  // kiểu tóc dựng khi có con cần tới, dùng chung cho mọi con
  const styled = new Map(), styleGeo = (top, w, l) => { const [s, h, t, n] = top ? [w.hair || 0, w.ht, w.tt, w.nt] : [w.mane || 0, w.hm, w.tm, w.nm], fit = w.fit, key = [top, s, h, t, n, l, fit.key].join('|'); let g = styled.get(key);
    if (g) styled.delete(key); else { g = buildLocks({ S: skull, push, top, style: s, h: h ?? 1, th: t ?? 1, n: n ?? 1, lod: l, fit }); g.boundingSphere = sphere; } styled.set(key, g);
    if (styled.size > 90) for (const [k, q] of styled) if (!all.some((H) => H.sty.geometry === q || H.sty2.geometry === q) && q !== g) { q.dispose(); styled.delete(k); if (styled.size <= 60) break; } return g; };
  const tNoise = noiseTex(), tHair = strandTex(), tLock = strandTex(); tLock.wrapS = THREE.RepeatWrapping; const tNum = numberTex(), v3 = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
  const shared = { uNoise: { value: tNoise }, uNum: { value: tNum }, uTime: U.uTime, uWet: U.uWet, uSunColor: U.uSunColor };
  let quality = ctx.quality ?? 1, frame = 0; const v = new THREE.Vector3();

  const ink = createInk(ctx.quality ?? 1);
  const mkHorse = (i, parent) => {
    const c = COATS[i], s = SILKS[i], root = new THREE.Group(); root.name = 'horse' + i; root.rotation.order = 'YXZ'; parent?.add(root);
    const un = { ...shared, uG0: { value: new THREE.Vector4(...SHAPE.slice(0, 4)) }, uG1: { value: new THREE.Vector4(...SHAPE.slice(4)) }, uEmber: { value: 1 }, uSpd: { value: 0 }, uBob: { value: 0 }, uBreath: { value: 0 }, uMud: { value: 0 }, uGust: { value: new THREE.Vector3() }, uSway: { value: new THREE.Vector3() }, uHair: { value: 1 }, uP: { value: new THREE.Vector4(c.pa, i % 3 === 0 ? 1 : .8, .25, .4) }, uSock: { value: new THREE.Vector4(...c.socks) }, uX: { value: new THREE.Vector4(c.dap, c.roan || 0, c.face, .45) },
      uK: { value: [v3(c.b), v3(c.d), v3(c.l), v3(c.pt), v3(c.mz), v3(c.m), v3(c.mt), v3(0)] }, uRoot: { value: v3(c.m) }, uTip: { value: v3(c.mt) }, uD0: { value: v3(c.m) }, uD1: { value: v3(c.mt) }, uD2: { value: v3(c.mt) }, uT0: { value: v3(c.m) }, uT1: { value: v3(c.mt) }, uT2: { value: v3(c.mt) }, uDye: { value: new THREE.Vector2() }, uShadow: { value: new THREE.Vector4() }, uBlush: { value: new THREE.Vector4() }, uLip: { value: new THREE.Vector4() }, uCloth: { value: new THREE.Vector4() }, uInk: { value: ink.blank }, uInkFx: { value: new THREE.Vector4() }, uFx: { value: new THREE.Vector3() }, ...Object.fromEntries(['uBr', 'uBrA', 'uBrB', 'uBrM', 'uShadow2', 'uLip2', 'uHoofA', 'uHoofB', 'uWrapA', 'uWrapB', 'uEyeL', 'uEyeR'].map((k) => [k, { value: new THREE.Vector4() }])), uA: { value: v3(s.a) }, uB: { value: v3(s.b) }, uCc: { value: v3(s.c) }, uKind: { value: new THREE.Vector2(s.k, i) }, uPaint: { value: new THREE.Vector3() } };
    const mb = patch(new THREE.MeshStandardMaterial({ name: 'coat' }), un, 'coat'), mr = patch(new THREE.MeshStandardMaterial({ name: 'decor', side: THREE.DoubleSide }), un, 'decor'), [mh, md] = hairMat(un, tHair), [ml, mld] = lockMat(un, tLock);
    const skel = new THREE.Skeleton(bones.map(() => new THREE.Bone()), bones.map(() => new THREE.Matrix4())); skel.update = () => {}; skel.computeBoneTexture();
    const mk = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bindMode = THREE.DetachedBindMode; o.bind(skel, new THREE.Matrix4()); o.boundingSphere = sphere; o.computeBoundingSphere = () => {}; root.add(o); return o; };
    const body = mk(gBody, mb), tack = mk(decor.empty, mr), hair = mk(gHair[0], mh), sty = mk(gHair[0], ml), sty2 = mk(gHair[0], ml); for (const m of [sty, sty2]) { m.visible = false; m.receiveShadow = true; m.customDepthMaterial = mld; } body.castShadow = body.receiveShadow = tack.receiveShadow = hair.receiveShadow = true; hair.customDepthMaterial = md; body.customDepthMaterial = shadeMat(un, 0); tack.customDepthMaterial = shadeMat(un, 1);
    return { i, mk, name: c.name, coat: c, silk: s, root, body, tack, hair, sty, sty2, styN: false, styT: false, un, skel, wear: null, pose: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, vd: 0, strides: 0, h: 0, state: 'stall', stumble: 0, burst: 0 }, shape: '', dl: new Float64Array(NB * 3), ibm: new Float64Array(IBM), L: new Float32Array(NB * 10), M: new Float64Array(NB * 12),
      idle: i * .41, roll: 0, burst: 0, hPrev: 0, vy: 0, vy0: 1, air: 0, turn: 0, stum: 0, py: 0, film: null, lod: -1, seen: false, vPrev: 0, acc: 0, g: 0, tail: [0, 0, 0, 0], sway: [0, 0, 0, 0], jaw: 0, on: [false, false, false, false], look: 0 };
  };
  /** Đặt dáng G cho con H: dời từng khớp theo phép biến hình, giữ nguyên mọi góc xoay nên clip cũ chạy đúng trên bộ xương mới. */
  const shapeTo = (H, G) => { const key = G.join(); H.un.uG0.value.set(G[0], G[1], G[2], G[3]); H.un.uG1.value.set(G[4], G[5], G[6], G[7]); if (H.shape === key) return; H.shape = key; const D = bones.map(({ w }) => (G[7] > .5 ? warp(w[0], w[1], w[2], G).map((v, k) => v - w[k]) : [0, 0, 0]));
    for (let b = 0; b < NB; b++) { const p = PAR[b], d = p < 0 ? D[b] : D[b].map((v, k) => v - D[p][k]), rot = (m, v) => [0, 1, 2].map((r) => IBM[m + r] * v[0] + IBM[m + 4 + r] * v[1] + IBM[m + 8 + r] * v[2]), l = p < 0 ? d : rot(p * 16, d), t = rot(b * 16, D[b]); for (let k = 0; k < 3; k++) { H.dl[b * 3 + k] = l[k]; H.ibm[b * 16 + 12 + k] = IBM[b * 16 + 12 + k] - t[k]; } } };
  const horses = Array.from({ length: N }, (_, i) => mkHorse(i, group)), all = [...horses];
  /** Bộ khung đứng yên ở tư thế gốc, không thuộc đoàn đua: để bày từng món đồ riêng (showcase.js). */
  const rig = () => { const H = mkHorse(0), O = H.skel.boneMatrices; for (let b = 0; b < NB; b++) for (let e = 0; e < 4; e++) O[b * 16 + e * 5] = 1; H.skel.boneTexture.needsUpdate = true; H.lod = 1; H.hair.geometry = gHair[1]; H.un.uP.value.z = .1; all.push(H); return H; };

  // ---------- trộn clip theo từng xương (vị trí, xoay, co giãn)
  let accW = 0; const sample = (H, name, u, w) => {
    const c = clips[name]; if (!c || w < .002) return; const f = cl(u, 0, 1) * (c.n - 1), i = Math.min(c.n - 2, f | 0), t = f - i, A = i * NB * 10, B = A + NB * 10, { L } = H, d = c.d, w0 = w * (1 - t), w1 = w * t;
    for (let o = 0; o < NB * 10; o += 10) { const a = A + o, b = B + o, s = accW && L[o + 3] * d[a + 3] + L[o + 4] * d[a + 4] + L[o + 5] * d[a + 5] + L[o + 6] * d[a + 6] < 0 ? -1 : 1; for (let e = 0; e < 3; e++) { L[o + e] += d[a + e] * w0 + d[b + e] * w1; L[o + 7 + e] += d[a + 7 + e] * w0 + d[b + 7 + e] * w1; } for (let e = 3; e < 7; e++) L[o + e] += (d[a + e] * w0 + d[b + e] * w1) * s; } accW += w; };
  const begin = (H) => { H.L.fill(0); accW = 0; };
  /** động học thuận: ma trận affine 3x4 (hàng) cho từng xương, giữ cả co giãn */
  const fk = (H) => { const { L, M, dl } = H, k = 1 / (accW || 1); for (let b = 0; b < NB; b++) { const o = b * 10, m = b * 12, l = 1 / (Math.hypot(L[o + 3], L[o + 4], L[o + 5], L[o + 6]) || 1), x = L[o + 3] * l, y = L[o + 4] * l, z = L[o + 5] * l, w = L[o + 6] * l, sx = L[o + 7] * k, sy = L[o + 8] * k, sz = L[o + 9] * k, tx = L[o] * k + dl[b * 3], ty = L[o + 1] * k + dl[b * 3 + 1], tz = L[o + 2] * k + dl[b * 3 + 2];
    const a = (1 - 2 * (y * y + z * z)) * sx, bb = 2 * (x * y - w * z) * sy, c = 2 * (x * z + w * y) * sz, d = 2 * (x * y + w * z) * sx, e = (1 - 2 * (x * x + z * z)) * sy, f = 2 * (y * z - w * x) * sz, g = 2 * (x * z - w * y) * sx, h = 2 * (y * z + w * x) * sy, i = (1 - 2 * (x * x + y * y)) * sz, p = PAR[b] * 12;
    if (p < 0) { M[m] = a; M[m + 1] = bb; M[m + 2] = c; M[m + 3] = tx; M[m + 4] = d; M[m + 5] = e; M[m + 6] = f; M[m + 7] = ty; M[m + 8] = g; M[m + 9] = h; M[m + 10] = i; M[m + 11] = tz; continue; }
    for (let r = 0; r < 12; r += 4) { const X = M[p + r], Y = M[p + r + 1], Z = M[p + r + 2]; M[m + r] = X * a + Y * d + Z * g; M[m + r + 1] = X * bb + Y * e + Z * h; M[m + r + 2] = X * c + Y * f + Z * i; M[m + r + 3] = X * tx + Y * ty + Z * tz + M[p + r + 3]; } } };
  // cây con của từng xương, để xoay thêm thẳng trong không gian ngựa
  const SUB = bones.map((_, r) => bones.map((_, i) => i).filter((i) => { for (let b = i; b >= 0; b = PAR[b]) if (b === r) return true; return false; }));
  const spinX = (H, r, a, py, pz) => { if (Math.abs(a) < 1e-5) return; const { M } = H, c = Math.cos(a), s = Math.sin(a); py ??= M[r * 12 + 7]; pz ??= M[r * 12 + 11]; for (const b of SUB[r]) { const m = b * 12; M[m + 7] -= py; M[m + 11] -= pz; for (let k = 0; k < 4; k++) { const y = M[m + 4 + k], z = M[m + 8 + k]; M[m + 4 + k] = c * y - s * z; M[m + 8 + k] = s * y + c * z; } M[m + 7] += py; M[m + 11] += pz; } };
  const spinY = (H, r, a) => { if (Math.abs(a) < 1e-5) return; const { M } = H, c = Math.cos(a), s = Math.sin(a), px = M[r * 12 + 3], pz = M[r * 12 + 11]; for (const b of SUB[r]) { const m = b * 12; M[m + 3] -= px; M[m + 11] -= pz; for (let k = 0; k < 4; k++) { const x = M[m + k], z = M[m + 8 + k]; M[m + k] = c * x + s * z; M[m + 8 + k] = -s * x + c * z; } M[m + 3] += px; M[m + 11] += pz; } };
  const spinZ0 = (H, r, a) => { if (Math.abs(a) < 1e-5) return; const { M } = H, c = Math.cos(a), s = Math.sin(a); for (const b of SUB[r]) { const m = b * 12; for (let k = 0; k < 4; k++) { const x = M[m + k], y = M[m + 4 + k]; M[m + k] = c * x - s * y; M[m + 4 + k] = s * x + c * y; } } };
  /** điểm nghỉ gắn xương b -> toạ độ ngựa hiện tại */
  const LOC = (b, p) => { const e = horses[0].ibm.subarray(b * 16, b * 16 + 16); p = warp(...p, SHAPE); return [0, 1, 2].map((r) => e[r] * p[0] + e[4 + r] * p[1] + e[8 + r] * p[2] + e[12 + r]); };
  const xf = (H, b, l, o, k) => { const { M } = H, m = b * 12; for (let r = 0; r < 3; r++) o[k + r] = M[m + r * 4] * l[0] + M[m + r * 4 + 1] * l[1] + M[m + r * 4 + 2] * l[2] + M[m + r * 4 + 3]; };

  for (const H of horses) shapeTo(H, SHAPE);
  // mọi nước chạy và thế đứng của ngựa thay bằng của dê; chồm, giật mình, bật nhảy vẫn dùng clip gốc
  Object.assign(clips, bakeGaits({ NB, ix, PAR, begin, sample, fk, spinX, spinZ: spinZ0, SUB, H: horses[0], idle: clips.idle }, Object.fromEntries(Object.entries(clips).map(([k, c]) => [k, c.dur]))));
  // ---------- chân: điểm đế móng lấy từ lưới gốc
  const LEGS = FEET.map((n) => { const b = ix[n], s = n.slice(-1), fr0 = n[0] === 'F', own = []; for (let i = 0; i < cnt; i++) for (let e = 0; e < 4; e++) if (J0[i * 4 + e] === b && W0[i * 4 + e] > .5 && P0[i * 3 + 1] < .03) own.push(i);
    const pick = (f) => own.reduce((a, c) => (f(c) > f(a) ? c : a)), z = (i) => P0[i * 3 + 2], x = (i) => P0[i * 3], pts = [pick(z), pick((i) => -z(i)), pick(x), pick((i) => -x(i))].map((i) => LOC(b, [P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]]));
    return { hoof: b, top: ix[(fr0 ? 'Front_UpperLeg' : 'Rear_UpperThigh') + s], mid: ix[(fr0 ? 'Front_Shin' : 'Rear_Shin') + s], pts, fore: fr0 }; });
  const tv = new Float64Array(24), sole = (H, l) => { let y = 9, z = 0, x = 0; for (const p of l.pts) { xf(H, l.hoof, p, tv, 0); if (tv[1] < y) y = tv[1]; z += tv[2] / 4; x += tv[0] / 4; } tv[3] = y; tv[4] = z; tv[5] = x; return tv; };
  // bảng quỹ đạo móng của từng clip: pha chạm đất, độ cao, vị trí dọc
  const foot = {}; { const H = horses[0]; for (const g of [...GAITS, 'idle']) { const T = foot[g] = LEGS.map(() => ({ y: new Float32Array(NT), z: new Float32Array(NT) })); for (let f = 0; f < NT; f++) { begin(H); sample(H, g, f / NT, 1); fk(H); LEGS.forEach((l, k) => { sole(H, l); T[k].y[f] = tv[3]; T[k].z[f] = tv[4]; }); }
    for (const q of T) { const y0 = Math.min(...q.y), on = Array.from(q.y, (y) => y < Math.max(y0 + .028, .010)); let best = 0, bs = 0; for (let s = 0; s < NT; s++) { if (on[(s + NT - 1) % NT] && on.some((o) => !o)) continue; let n = 0; while (n < NT && on[(s + n) % NT]) n++; if (n > best) { best = n; bs = s; } } q.base = y0; q.pm = fr((bs + (best - 1) / 2) / NT); q.hw = best / 2 / NT; } } }
  // lệch pha để mọi nước chạy cùng nhịp với nước đại: chân sau trái chạm đất tại cùng một pha
  const PH = {}; for (const g of GAITS) PH[g] = fr(foot[g][0].pm - foot.gallop[0].pm);
  const tab = (a, p) => { const f = fr(p) * NT, i = f | 0, t = f - i; return a[i % NT] * (1 - t) + a[(i + 1) % NT] * t; };
  /** Đích của móng k trong nước g tại pha p, sải dài L: lúc chống đất thì lùi đúng bằng tốc độ chạy (không trượt), lúc vung thì nối mượt. */
  const REACH = [.52, .52, .44, .44], tgt = [0, 0, 0]; function hoofTarget(g, k, p, L) {
    const q = foot[g][k], h = Math.min(q.hw, REACH[k] / L), u = wrap(p - q.pm), zc = tab(q.z, q.pm); if (Math.abs(u) <= h) { tgt[0] = zc - L * u; tgt[1] = 0; tgt[2] = 1; return; }
    const s = (u > 0 ? u - h : u + 1 - h) / (1 - 2 * h), e = s * s * (3 - 2 * s), c0 = zc - L * h - tab(q.z, q.pm + h), c1 = zc + L * h - tab(q.z, q.pm - h), y0 = tab(q.y, q.pm + h), y1 = tab(q.y, q.pm - h); tgt[0] = tab(q.z, p) + mix(c0, c1, e); tgt[1] = Math.max(tab(q.y, p) - mix(y0, y1, e), .07 * Math.sin(Math.PI * s)); tgt[2] = 0; }
  /** Đưa đế móng tới (y, z) bằng cách gập hai đoạn chân trong mặt phẳng dọc, giữ nguyên hướng móng. */
  function reach(H, l, dy, dz) { const { M } = H, A = l.top * 12, K = l.mid * 12, E = l.hoof * 12, ay = M[A + 7], az = M[A + 11], ky = M[K + 7], kz = M[K + 11], ey = M[E + 7], ez = M[E + 11], d1 = Math.hypot(ky - ay, kz - az), d2 = Math.hypot(ey - ky, ez - kz); let ty = ey + dy - ay, tz = ez + dz - az, D = Math.hypot(ty, tz); const mxD = (d1 + d2) * .998, mnD = Math.abs(d1 - d2) * 1.02 + .02; if (D > mxD || D < mnD) { const c = cl(D, mnD, mxD) / D; ty *= c; tz *= c; D *= c; }
    const sg = l.fore ? -1 : 1, ph = sg * fr(sg * (Math.atan2(ez - kz, ey - ky) - Math.atan2(az - kz, ay - ky)) / 6.283185307) * 6.283185307, pn = Math.acos(cl((d1 * d1 + d2 * d2 - D * D) / (2 * d1 * d2), -1, 1)) * sg, aK = pn - ph; spinX(H, l.mid, aK); const aA = Math.atan2(tz, ty) - Math.atan2(M[E + 11] - az, M[E + 7] - ay); spinX(H, l.top, aA); spinX(H, l.hoof, -(aK + aA)); }

  const flush = (H) => { const O = H.skel.boneMatrices, { M, ibm: IBM } = H; for (let b = 0; b < NB; b++) { const m = b * 12, o = b * 16; for (let c = 0; c < 4; c++) { const i = o + c * 4, x = IBM[i], y = IBM[i + 1], z = IBM[i + 2], w = IBM[i + 3]; for (let r = 0; r < 3; r++) O[i + r] = M[m + r * 4] * x + M[m + r * 4 + 1] * y + M[m + r * 4 + 2] * z + M[m + r * 4 + 3] * w; O[i + 3] = w; } } H.skel.boneTexture.needsUpdate = true; };
  // jump: bỏ độ bay lên có sẵn của clip vì lõi vật lý đã lo độ cao
  const ORG = ix.Root_Origin, lift = (() => { const H = horses[0], c = clips.jump, o = new Float32Array(c.n); for (let f = 0; f < c.n; f++) { begin(H); sample(H, 'jump', f / (c.n - 1), 1); fk(H); o[f] = Math.max(0, H.M[ORG * 12 + 7]); } const r0 = o[0]; return o.map((x) => x - r0); })();
  const GW = [['idle', 0], ['walk', 0], ['trot', 0], ['canter', 0], ['gallop', 0], ['gallopHarsh', 0]], contacts = [];

  function solveHorse(H, t) {
    const P = H.pose, vS = P.speed, film = H.film, fw = film ? film.w : 0; begin(H); for (const g of GW) g[1] = 0; let aw = 0, L = strideLen(vS), ph = P.strides || 0;
    if (fw > 0) { const c = clips[film.clip]; sample(H, film.clip, film.loop ? fr(film.t / c.dur) : cl(film.t / c.dur, 0, 1), fw); }
    if (fw < .998) {
      const rest = 1 - fw; aw = H.air * rest; const gw = rest - aw, k = Math.min(4, H.g | 0), f = sm(0, 1, H.g - k); GW[k][1] = gw * (1 - f); if (k < 4) GW[k + 1][1] = gw * f; if (GW[4][1] > 0) { const h = GW[4][1] * sm(16.5, 19, vS + H.burst * 1.5); GW[5][1] = h; GW[4][1] -= h; }
      for (let i = 0; i < 6; i++) { const [g, w] = GW[i]; if (w > 0) sample(H, g, i ? fr(ph + PH[g]) : fr(H.idle / clips.idle.dur), w); }
    }
    let up = 0; if (aw > 0) { const u = .29 + .41 * cl(.5 - .5 * H.vy / (H.vy0 || 1), 0, 1), f = u * (lift.length - 1), i = f | 0; sample(H, 'jump', u, aw); up = mix(lift[i], lift[Math.min(i + 1, lift.length - 1)], f - i) * aw; }
    fk(H); if (up > 0) { const { M } = H; for (const b of SUB[ORG]) M[b * 12 + 7] -= up; }
    // thân: nghiêng theo hướng lách, chúc xuống khi vấp, ngóc lên khi tăng tốc gắt
    const bu = H.burst, run = sm(8, 14, vS), st = H.stum, acc = cl(H.acc / 6, -1, 1); spinX(H, ORG, st * .10 - acc * .035 * (1 - st), 1.1, 0); if (st > .01) { const { M } = H; for (const b of SUB[ORG]) M[b * 12 + 7] -= .07 * st; } spinZ0(H, ORG, H.roll);
    // cổ vươn khi nước rút, đầu bù lại để vẫn nhìn thẳng; cổ ngả theo hướng chạy, liếc con bên cạnh
    const idl = 1 - sm(.1, .8, vS), nd = idl * (.05 * Math.sin(t * .5 + H.i) + .05 * Math.sin(t * .23 + H.i * 2)); const hi = .36 - run * .10 - bu * .06; spinX(H, ix.Neck_Back, bu * .10 + st * .26 + run * .03 + nd - hi * .6); spinX(H, ix.Neck_Middle, bu * .05 + st * .12 - hi * .4); spinX(H, ix.Head, hi * .5 - bu * .10 - st * .18 - run * .02);   // dê ngẩng cổ cao hơn ngựa
    const yaw = H.turn * .5 + H.look; spinY(H, ix.Neck_Back, yaw * .3); spinY(H, ix.Neck_Upper, yaw * .3); spinY(H, ix.Head, yaw * .4);
    const er = bu * .55 + st * .5 - H.air * .3 + U.uStorm.value * .15; spinX(H, ix.EarBaseL, -er + .16 * Math.max(0, Math.sin(t * .7 + H.i)) * Math.sin(t * 5.1 + H.i)); spinX(H, ix.EarBaseR, -er + .16 * Math.max(0, Math.sin(t * .53 + H.i * 3)) * Math.sin(t * 4.3 + H.i)); const chew = idl * sm(-.2, .3, Math.sin(t * .31 + H.i * 1.7)); spinX(H, ix.Jaw, H.jaw * .10 + chew * .038 * (1 - Math.cos(t * 9 + H.i))); spinY(H, ix.Jaw, chew * .07 * Math.sin(t * 9 + H.i));   // nhai lại: hàm đưa vòng sang ngang
    // đuôi: lò xo hai trục; đứng yên thì chốc chốc vẫy tít, phi thì vểnh lên
    const wag = idl * Math.max(0, Math.sin(t * .8 + H.i * 2.3)) ** 3, tx = H.tail[0] + run * .30, ty = H.tail[2] + wag * .9 * Math.sin(t * 19); spinX(H, ix.Tail_Base, tx); spinY(H, ix.Tail_Base, ty * .8);
    // khoá móng
    const plant = (1 - aw) * (fw > .5 ? 0 : 1); for (let k = 0; k < 4; k++) { const l = LEGS[k]; sole(H, l); let y = tv[3], z = tv[4], dy = 0, dz = 0, on = 0;
      if (plant > .01) { let zt = 0, yt = 0, w = 0; for (let i = 0; i < 6; i++) { const [g, gw] = GW[i]; if (gw < .002) continue; if (i) hoofTarget(g, k, fr(ph + PH[g]), L); else { tgt[0] = foot.idle[k].z[(fr(H.idle / clips.idle.dur) * NT) | 0]; tgt[1] = 0; tgt[2] = 1; } zt += tgt[0] * gw; yt += tgt[1] * gw; on += tgt[2] * gw; w += gw; } dz = (zt / w - z) * plant; dy = (yt / w - y) * plant; on /= w; }
      if (y + dy < 0) dy = -y; if (Math.abs(dy) > 1e-4 || Math.abs(dz) > 1e-4) reach(H, l, dy, dz);
      const c = on > .6 && plant > .5 && P.h < .05; if (c && !H.on[k] && vS > 1.5) { sole(H, l); contacts.push({ i: H.i, foot: k, lx: tv[5], lz: tv[4], speed: vS, x: 0, y: 0, z: 0 }); } H.on[k] = c; }
    flush(H); const ny = H.M[ix.Neck_Upper * 12 + 7]; H.un.uBob.value = cl((ny - H.py) * -4, -.5, .8); H.py = mix(H.py, ny, .5);
  }

  function lods() {
    ctx.camera.getWorldPosition(v); const tele = Math.tan((ctx.camera.fov || 40) * Math.PI / 360) / .36;
    for (const H of horses) { const d = Math.hypot(H.root.position.x - v.x, H.root.position.y - v.y, H.root.position.z - v.z) * tele, b = [9, 14, 20, 40][quality] * (H.lod === 0 ? 1.15 : 1), l = d < b ? 0 : d < b * 2.6 ? 1 : 2; H.dist = d; if (H.lod !== l) { H.lod = l; H.hair.geometry = gHair[l]; restyle(H, l); } H.hair.visible = H.un.uHair.value > .01 && d < 160; H.sty.visible = H.styN && d < 160; H.sty2.visible = H.styT && d < 160; H.hair.castShadow = H.sty.castShadow = H.sty2.castShadow = quality >= 3 || (quality === 2 && d < 12); H.tack.castShadow = quality >= 2 && d < 40; }
  }

  /** Đặt tư thế con i: x,y,z giữa bốn chân trên mặt đất (y đã gồm độ cao nhảy h). strides = tổng số sải đã chạy, là nhịp của cả bốn chân. */
  function setPose(i, p) { const H = horses[i]; Object.assign(H.pose, p); H.seen = false; }
  /** Cho phim: phát clip tự do. weight 0 = trả về cho sim. opts {loop} */
  function play(i, clip, time, weight = 1, opts) { const H = horses[i]; H.film = weight > 0 ? { clip, t: time, w: weight, loop: opts?.loop ?? !/jump|rear|shy/.test(clip) } : null; }
  const restyle = (H, l) => { if (H.styN) H.sty.geometry = styleGeo(false, H.wear, l); if (H.styT) H.sty2.geometry = styleGeo(true, H.wear, l); };
  const lin = (x) => Array.isArray(x) ? new THREE.Vector3(...x) : v3(x);
  /** màu nhuộm: số trong danh mục, hoặc chuỗi "#chân,#ngọn" tự chọn */
  const dyeOf = (v, c, md) => { if (!v && md) return [md[0], lin(md[1]), lin(md[2]), lin(md[3] || md[2])]; if (typeof v === 'string') { const [a, b] = v.split(','); return [1, v3(a), v3(b), v3(b)]; } const d = DYE_COLORS[v || 0]; return d ? [d[0], lin(d[1]), lin(d[2]), lin(d[3] || d[2])] : [0, v3(c.m), v3(c.mt), v3(c.mt)]; };
  /** Mặc đồ: o = {back, head, neck, mane, paint, wrap, hair, dye, mdye, skin, …, a, b, c} */
  function wear(i, o) { const H = horses[i]; return outfit(H, { ...(H.wear || wearDefault(i, SILKS[i])), ...o }); }
  /** Mặc trọn bộ w cho một con (hoặc khung trưng bày). */
  function outfit(H, w) { H.wear = w; const u = H.un, br = breedOf(w), c = br ? br.c : H.coat; shapeTo(H, H.shp = w.solo === 1 ? [1, 1, 1, 0, 0, 0, 0, 0] : shapeOf(br?.g)); u.uA.value.copy(v3(w.a)); u.uB.value.copy(v3(w.b)); u.uCc.value.copy(v3(w.c));
    w.fit = hairFit(w); H.styN = !bald(false, w.mane || 0) && !w.fit.noMane; H.styT = !bald(true, w.hair || 0) && !w.fit.noTop;
    const inked = ink.get(w.paint, w.sticker, w.ink || null, w.free, w.rev), V4 = (n, hex, q) => { const c = new THREE.Color(hex ?? 0); u[n].value.set(c.r, c.g, c.b, q); }; u.uInk.value = inked?.map || ink.blank; u.uInkFx.value.set(...(inked?.fx || [0, 0, 0, 0])); ink.trim(new Set(all.map((x) => x.un.uInk.value))); u.uPaint.value.set(inked ? 1 : 0, w.wrap, H.styN ? 0 : 1);
    const hf = HOOF[(w.hoof || 0) - 1]?.[2]; if (hf) { V4('uHoofA', hf[0], hf[2] || 0); V4('uHoofB', hf[1], hf[3]); } else u.uHoofA.value.w = -1; const wr = WRAP[(w.wrap || 0) - 1]?.[2]; V4('uWrapA', wr ? wr[0] : w.a, wr?.[2] || 0); V4('uWrapB', wr ? wr[1] : w.b, 1);
    const ey = EYE[(w.eye || 0) - 1]?.[2]; if (!ey && br?.eye) { V4('uEyeL', ...br.eye); V4('uEyeR', ...br.eye); } else if (ey) { V4('uEyeL', ey.l[0], ey.l[1]); V4('uEyeR', ey.r[0], ey.r[1]); } else u.uEyeL.value.w = u.uEyeR.value.w = -1; u.uHair.value = 0;
    w.gp = goatLook(br, c, w); if (w.gp) { const m = dyeOf(w.mdye, c, br?.md), h = (v) => new THREE.Color(v.x, v.y, v.z).getHex(); w.gp.tc = w.mdye ? [h(m[1]), h(m[2])] : w.skin ? [w.gp.bc, w.gp.wc] : w.gp.fl ? w.gp.fc : [h(m[1]), h(m[2])]; } H.tack.geometry = decor.build(w); H.tack.visible = H.tack.geometry !== decor.empty; { const A = !w.armor, tv = A && w.top && TOP[w.top - 5]?.[2].cut === 'vest', ps = A && w.pants && PANTS[w.pants - 4]?.[2].cut === 'short'; u.uCloth.value.set(A && w.top && !tv ? 1 : 0, A && w.pants && !ps ? 1 : 0, tv ? 1 : 0, ps ? 1 : 0); } decor.trim(new Set(all.map((x) => x.tack.geometry))); restyle(H, H.lod || 0); H.sty.visible = H.styN; H.sty2.visible = H.styT;
    // thuốc nhuộm thay màu tóc mái, bờm gốc, đuôi, bím và sợi
    const T = dyeOf(w.dye, c, br?.md), M = dyeOf(w.mdye, c, br?.md); u.uDye.value.set(T[0], M[0]); u.uT0.value.copy(T[1]); u.uT1.value.copy(T[2]); u.uT2.value.copy(T[3]); u.uD0.value.copy(M[1]); u.uD1.value.copy(M[2]); u.uD2.value.copy(M[3]); u.uRoot.value.copy(M[1]); u.uTip.value.copy(M[2]); u.uK.value[5].copy(M[0] >= 3 && M[0] < 3.5 ? v3('#c0306a') : M[1]); u.uK.value[6].copy(M[0] === 3 ? v3('#3060c0') : M[2]);
    // màu da (lông) tự chọn: suy ra sẫm lưng, sáng bụng, sẫm chân từ một màu
    const skin = typeof w.skin === 'string' ? new THREE.Color(w.skin) : null, k = (col, q = 1) => new THREE.Vector3(col.r * q, col.g * q, col.b * q);
    u.uK.value[0].copy(skin ? k(skin) : v3(c.b)); u.uK.value[1].copy(skin ? k(skin, .62) : v3(c.d)); u.uK.value[2].copy(skin ? k(skin.clone().lerp(new THREE.Color(1, 1, 1), .18)) : v3(c.l)); u.uK.value[3].copy(skin ? k(skin, .42) : v3(c.pt));
    // giống: mõm, tất chân, đốm, hoa văn, chất liệu
    u.uK.value[4].copy(v3(c.mz)); u.uSock.value.set(...c.socks); u.uX.value.set(c.dap, c.roan || 0, c.face, .45); u.uP.value.x = c.pa; { const p = br?.p || [0, 1, 0]; u.uBr.value.set(p[0], p[1], p[2], H.i * .37); V4('uBrA', br?.a, br?.em || 0); V4('uBrB', br?.e, br?.sheen || 0); u.uBrM.value.set(br?.metal || 0, br?.rough || 0, br?.rim || 0, br?.bare || 0); }
    // trang điểm: rgb + độ đậm
    const sh = SHADOW[(w.shadow || 0) - 1], bl = BLUSH[(w.blush || 0) - 1], lp = LIP[(w.lip || 0) - 1]; V4('uShadow', sh?.[2], sh ? 1 : 0); V4('uShadow2', sh?.[4], sh?.[3] || 0); V4('uBlush', bl?.[2], bl ? 1 : 0); V4('uLip', lp?.[2], lp ? 1 : 0); V4('uLip2', lp?.[4], lp?.[3] || 0); u.uFx.value.set(bl?.[3] || 0, hf?.[4] || 0, ey?.scar || 0);
    return w; }

  function update(dt, t, st) {
    frame++; dt = Math.min(dt || 0, .1); lods(); contacts.length = 0; const W = U.uWind?.value;
    for (const H of horses) {
      const P = H.pose, v0 = P.speed, k = 1 - Math.exp(-dt * 7), tl = v0 > 2 ? cl((P.vd || 0) / Math.max(6, v0) * 1.6, -.5, .5) : 0; if (dt > 0) { const a = cl((v0 - H.vPrev) / dt, -12, 12); H.acc = mix(H.acc, a, 1 - Math.exp(-dt * 5)); } H.vPrev = v0;
      H.burst = mix(H.burst, P.burst ? (P.burst === true ? 1 : P.burst) : 0, k * .5); H.turn = mix(H.turn, -tl, k); H.roll = mix(H.roll, tl * .22, k); H.stum = mix(H.stum, cl(P.stumble || 0, 0, 1), 1 - Math.exp(-dt * 11)); H.look = mix(H.look, P.look || 0, 1 - Math.exp(-dt * 3)); H.idle += dt * (.75 + .1 * (H.i % 4));
      // nước chạy: bật khỏi cổng thì vào nước đại ngay với sải ngắn; chạy chậm dần thì qua kiệu rồi đi bước
      const go = H.acc > 1.2, G = v0 < .12 ? 0 : go ? (v0 < 1.2 ? v0 / 1.2 : v0 < 5 ? 3 + (v0 - 1.2) / 3.8 : 4) : v0 < 1 ? v0 : v0 < 1.9 ? 1 : v0 < 2.9 ? 1 + (v0 - 1.9) : v0 < 4.8 ? 2 : v0 < 6 ? 2 + (v0 - 4.8) / 1.2 : v0 < 9 ? 3 : v0 < 11 ? 3 + (v0 - 9) / 2 : 4; H.g = dt > 0 && H.seen0 ? H.g + cl(G - H.g, -dt * 3.2, dt * (go ? 14 : 3.2)) : G; H.seen0 = true; if (H.g < .02 && G === 0) H.g = 0;
      if (dt > 0) { const vy = ((P.h || 0) - H.hPrev) / dt; H.hPrev = P.h || 0; if (P.h > .02) { H.vy0 = H.air < .05 ? Math.max(vy, 1) : Math.max(H.vy0, vy); H.vy = vy; } } H.air = P.h > 0 ? sm(.0, .22, P.h) : H.air * Math.exp(-dt * 10); if (H.air < .01) H.air = 0;
      const c = Math.cos(P.yaw || 0), s = Math.sin(P.yaw || 0), wx = W ? W.x * c - W.z * s : 0, wz = W ? W.x * s + W.z * c : 0;
      // con lắc và lò xo: đuôi, chuông, đèn, tua khăn chịu nhịp nhún, gia tốc, gió và lực ly tâm
      const n = Math.max(1, Math.ceil(dt * 90)), hd = dt / n, T = H.tail, Y = H.sway, cyc = (P.strides || 0) * 6.2832, pw = sm(3, 14, v0), rel = Math.max(0, v0 - wz); for (let q = 0; q < n; q++) {
        T[1] += (-46 * (T[0] - .05 * pw * Math.sin(cyc + 1.1) + H.acc * .012 + .18 * (P.h > .05 ? 1 : 0)) - 6.5 * T[1]) * hd; T[0] += T[1] * hd; T[3] += (-34 * (T[2] - wx * .035 - H.turn * .9 - (v0 < 1 ? .35 * Math.max(0, Math.sin(t * .9 + H.i * 2)) * Math.sin(t * 3.7) : .06 * Math.sin(cyc * .5))) - 5 * T[3]) * hd; T[2] += T[3] * hd;
        Y[1] += (-62 * (Y[0] + rel * .012 + H.acc * .03) - 3.2 * Y[1] + 17 * pw * Math.sin(cyc + 1)) * hd; Y[0] += Y[1] * hd; Y[3] += (-62 * (Y[2] - wx * .02 + H.roll) - 3.2 * Y[3] + 7 * pw * Math.sin(cyc * .5 + 2)) * hd; Y[2] += Y[3] * hd; }
      const u = H.un; u.uSway.value.set(cl(Y[2], -.9, .9), pw * .25 * Math.sin(cyc * 2 + .5), cl(Y[0], -1, 1)); u.uSpd.value = sm(1.5, 16, v0 + Math.max(0, -wz) * .6); u.uEmber.value = .86 + .14 * Math.sin(t * 13 + H.i * 5) * Math.sin(t * 5.1 + H.i); H.jaw = mix(H.jaw, sm(12, 18, v0) * (.6 + .4 * Math.sin(cyc)), k); u.uBreath.value = (v0 < 2 ? .008 : .006) * Math.sin(v0 < 2 ? t * 2.1 + H.i : cyc + 2); u.uP.value.z = mix(u.uP.value.z, .25 + .65 * sm(5, 14, v0), dt * .04); u.uMud.value = P.mud || 0; u.uGust.value.set(wx * .04, 0, wz * .04);
      H.root.position.set(P.x, P.y, P.z); H.root.rotation.set(P.pitch || 0, P.yaw || 0, 0);
      const far = quality >= 2 ? 90 : quality ? 38 : 22; if (dt > 0 && H.dist > far && (frame + H.i) % 2) continue; solveHorse(H, t);
    }
    for (const e of contacts) { const H = horses[e.i], c = Math.cos(H.pose.yaw), s = Math.sin(H.pose.yaw); e.x = H.pose.x + e.lx * c + e.lz * s; e.z = H.pose.z - e.lx * s + e.lz * c; e.y = H.pose.y - Math.sin(H.pose.pitch || 0) * e.lz; }
  }
  /** Quên quán tính cũ: gọi khi đặt ngựa sang chỗ khác. */
  const settle = () => { for (const H of horses) { H.seen0 = false; H.vPrev = H.pose.speed; H.acc = H.burst = H.stum = H.roll = H.turn = H.air = H.look = 0; H.tail.fill(0); H.sway.fill(0); H.on.fill(false); } };
  const setQuality = (q) => { quality = q; };
  /** Vị trí thế giới của xương theo tên (Head, Front_HoofL, BackMiddle ...). */
  const point = (i, name, out = new THREE.Vector3()) => { const H = horses[i], b = ix[name] * 12; out.set(H.M[b + 3], H.M[b + 7], H.M[b + 11]); H.root.updateMatrixWorld(); return out.applyMatrix4(H.root.matrixWorld); };
  /** Đế móng k ở toạ độ thế giới, để đo độ trượt. */
  const hoof = (i, k, out = new THREE.Vector3()) => { const H = horses[i]; sole(H, LEGS[k]); out.set(tv[5], tv[3], tv[4]); H.root.updateMatrixWorld(); return out.applyMatrix4(H.root.matrixWorld); };
  for (let i = 0; i < N; i++) wear(i, {}); lods(); for (const H of horses) solveHorse(H, 0); contacts.length = 0;
  /** Vẽ tiếp nét cọ L (từ điểm from) lên hình xăm con i đang mang. */
  const draw = (i, L, from) => { const m = horses[i].un.uInk.value; if (m !== ink.blank) ink.add(m, L, from); };
  return { group, rig, outfit, body: gBody, ink, draw, update, settle, setQuality, setPose, play, point, hoof, wear, horses, contacts, foot, PH, clips: Object.fromEntries(Object.entries(clips).map(([k, c]) => [k, c.dur])), stats: () => ({ tris: horses.reduce((a, H) => a + (H.body.geometry.index.count + (H.tack.geometry.index?.count || 0) + H.hair.geometry.index.count) / 3, 0), lods: horses.map((H) => H.lod).join('') }) };
}
