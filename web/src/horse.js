// Mười hai con ngựa đua + kỵ sĩ. Lưới: tools/convert_horse.mjs, models/tack.mjs. Mọi tư thế tính thẳng bằng số (không AnimationMixer, không cây Bone).
import * as THREE from 'three';
import horseBytes from '../public/models/horse.glb';
import tackBytes from '../public/models/tack.glb';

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
// áo lụa: kiểu 0 trơn+tay, 1 sọc dọc, 2 chữ V, 3 sao, 4 dải chéo, 5 vòng ngang, 6 ô bàn cờ, 7 chấm bi, 8 nửa/nửa, 9 thánh giá, 10 thoi, 11 kim cương lưng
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

// ---------- GLSL chung
const HEAD_A = -.40, HO = [2.055, 1.185], LANT = [-.318, 1.450, -.285];
const COMMON_V = `
 attribute vec4 aC; varying vec3 vR; varying vec3 vRN; varying vec4 vC; varying vec3 vT;
 uniform float uBreath;
 vec3 flowDir( vec3 p ) {
  vec3 b = vec3( 0., -.32 - .35 * smoothstep( .2, .7, p.z ), -1. ), nk = vec3( 0., -.73, -.68 ), hd = vec3( 0., -.389, .921 );
  vec3 f = mix( b, nk, smoothstep( 1.45, 1.75, p.y ) * smoothstep( .35, .75, p.z ) );
  f = mix( f, vec3( 0., -1., -.12 ), smoothstep( 1.12, .8, p.y ) );
  return mix( f, hd, smoothstep( 1.16, 1.26, p.z + ( p.y - 2. ) * -.3 ) * step( 1.5, p.y ) );
 }`;
const COMMON_F = `
 varying vec3 vR; varying vec3 vRN; varying vec4 vC; varying vec3 vT;
 uniform sampler2D uNoise; uniform float uWet, uEmber, uTime; uniform vec4 uP; uniform vec3 uSunColor;
 vec3 gT; vec4 gS; float gRim; float gAO; vec2 gDh;
 vec4 tri( vec3 p, float f ) { vec3 w = pow( abs( vRN ), vec3( 4. ) ); w /= w.x + w.y + w.z; return texture2D( uNoise, p.zy * f ) * w.x + texture2D( uNoise, p.xz * f ) * w.y + texture2D( uNoise, p.xy * f + .37 ) * w.z; }
 vec3 bumpN( vec3 n, float h, float k ) { vec3 dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition ); vec3 r1 = cross( dy, n ), r2 = cross( n, dx ); float det = dot( dx, r1 ); vec3 g = sign( det ) * ( ( dFdx( h ) + gDh.x ) * r1 + ( dFdy( h ) + gDh.y ) * r2 ); return normalize( abs( det ) * n + g * k ); }
 vec3 lantern( vec3 alb ) { vec3 d = vec3( ${LANT.join(', ')} ) - vR; float l = dot( d, d ); return alb * vec3( 1., .36, .08 ) * uEmber * max( dot( normalize( d ), normalize( vRN ) ), 0. ) * .10 / ( l + .015 ); }`;
// Kajiya-Kay cộng thêm vào PBR + viền ngược sáng của lông tơ; ánh sáng đã nhân bóng đổ
const RE_COAT = `
 void RE_Direct_Coat( const in IncidentLight sunLight, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 CN, const in PhysicalMaterial material, inout ReflectedLight r ) {
  // nắng thấp rất gắt: hạ mặt đón nắng để lông không cháy sáng, giữ nguyên viền ngược sáng
  IncidentLight directLight = sunLight; directLight.color *= mix( 1., .46, smoothstep( -.2, .5, dot( V, directLight.direction ) + .35 ) );
  RE_Direct_Physical( directLight, P, N, V, CN, material, r );
  vec3 L = directLight.direction, H = normalize( L + V ); float nl = dot( N, L ), th = dot( gT, H ), s = sqrt( max( 0., 1. - th * th ) ), nv = clamp( dot( N, V ), 0., 1. );
  float vis = smoothstep( -.05, .5, nl ), fz = pow( 1. - nv, 3. );
  r.directSpecular += directLight.color * vis * ( gS.x * pow( s, gS.y ) * ( .3 + .7 * fz + .35 ) + gS.z * pow( s, gS.w ) * material.diffuseColor );
  r.directDiffuse += directLight.color * gRim * fz * smoothstep( -.45, .35, nl ) * ( .35 + 1.3 * pow( clamp( dot( -V, L ), 0., 1. ), 2. ) ) * ( material.diffuseColor * 1.6 + .02 );
 }
 #undef RE_Direct
 #define RE_Direct RE_Direct_Coat`;
const AO_F = `reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO * gAO; reflectedLight.directDiffuse *= mix( 1., gAO, .35 );`;

const COAT_F = `
 uniform vec3 uK[8]; uniform vec4 uSock, uX; // uX: đốm, roan, kiểu mặt, bụi
 vec3 headL( vec3 p ) { vec2 q = p.zy - vec2( ${HO[1]}, ${HO[0]} ); float c = ${Math.cos(HEAD_A).toFixed(5)}, s = ${Math.sin(HEAD_A).toFixed(5)}; return vec3( abs( p.x ), q.x * c + q.y * s, -q.x * s + q.y * c ); }`;
const COAT_MAIN = `
 vec3 p = vR; float part = vC.g; gAO = vC.r; vec3 rn = normalize( vRN );
 vec4 n1 = tri( p, 1.1 ), n2 = tri( p + .31, 3.7 ); vec3 tr = flowDirF( p ); vec3 q = p - tr * dot( p, tr ) * .93; vec4 fur = tri( q, 26. ), fur2 = tri( q, 9. );
 vec3 h = headL( p ); float isHead = smoothstep( -.06, .02, h.y ) * step( 1.6, p.y ) * smoothstep( .2, .1, h.z ), leg = smoothstep( .92, .42, p.y );
 bool fore = p.z > 0.; float hoofY = .086;
 // nền: sống lưng tối, bụng và hông sáng, loang tự nhiên
 vec3 col = uK[0]; float top = smoothstep( .25, 1., rn.y ) * smoothstep( 1.2, 1.6, p.y );
 float under = smoothstep( .35, -.7, rn.y ) * .55 + smoothstep( .32, 0., distance( p.zy, vec2( -.22, 1.12 ) ) ) * .55 + isHead * smoothstep( .3, .6, h.y ) * .25;
 col = mix( col, uK[1], clamp( top * .75 + ( n1.r - .5 ) * 1.1, 0., 1. ) ); col = mix( col, uK[2], clamp( under + ( n2.r - .5 ) * .5, 0., .85 ) );
 // đốm tròn trên mông, sườn, vai
 float dz = smoothstep( .95, 1.25, p.y ) * ( 1. - isHead ) * smoothstep( 2., 1.5, p.y ); float dap = smoothstep( .05, .85, tri( p + ( n2.r - .5 ) * .07, 2.15 ).b ) * smoothstep( .25, .6, n1.r + n2.r * .3 );
 col = mix( col, mix( mix( uK[0], uK[1], .55 ), uK[2], dap ), uX.x * dz * .55 );
 col = mix( col, vec3( .52, .50, .49 ) * ( .4 + .8 * fur.g ), uX.y * .42 * smoothstep( .75, 1.05, p.y ) * ( 1. - isHead * .85 ) );
 // chân, tai, mõm sẫm
 float pts = max( smoothstep( fore ? .80 : .92, fore ? .47 : .62, p.y + ( n2.r - .5 ) * .16 ), smoothstep( 2.11, 2.2, p.y ) * step( 1.1, p.z ) * step( p.z, 1.3 ) );
 col = mix( col, uK[3], pts * uP.x ); 
 float muz = isHead * smoothstep( .50, .60, h.y + ( n2.r - .5 ) * .06 ); col = mix( col, uK[4], muz * .8 );
 float eyeD = distance( h, vec3( .078, .225, -.014 ) ); col = mix( col, uK[4] * .5, isHead * smoothstep( .052, .030, eyeD ) * .8 );
 float shine = 1., rough = .56;
 // vết trắng ở mặt
 float bw = uX.z > 2.5 ? .024 + .010 * sin( h.y * 13. + 1. ) : uX.z > 1.5 ? .010 + .004 * sin( h.y * 17. ) : 0.;
 float bl = isHead * smoothstep( .0035, -.0035, h.x - bw * smoothstep( .085, .15, h.y ) - ( n2.r - .5 ) * .012 ) * step( .01, bw ) * smoothstep( -.05, -.02, h.z ) * smoothstep( .665, .63, h.y );
 bl = max( bl, isHead * step( .5, uX.z ) * smoothstep( .026, .019, length( vec2( h.x * 1.15, ( h.y - .185 ) * .75 ) ) + ( n2.r - .5 ) * .012 ) * step( 0., h.z ) );
 float sk = fore ? ( p.x > 0. ? uSock.x : uSock.y ) : ( p.x > 0. ? uSock.z : uSock.w ); float sock = step( .05, sk ) * smoothstep( .012, -.012, p.y - sk - ( n2.r - .5 ) * .09 ) * step( p.y, .8 );
 float wh = max( bl, sock ); col = mix( col, vec3( .72, .69, .64 ) * ( .82 + .3 * fur2.r ), wh );
 if ( bl > .5 && h.y > .57 ) col = mix( col, vec3( .55, .33, .29 ), smoothstep( .57, .63, h.y ) * .7 );
 // sợi lông ngắn
 float near = clamp( .0011 / length( fwidth( p ) ), 0., 1. ); float fb = fur.g * .6 + fur2.g * .4; col *= 1. + .30 * ( fb - .5 ) * mix( .4, 1., near ); float hgt = fb * .00042 * near;
 // da mỏng: mạch máu ở mặt, vai, bụng, đùi trong
 float vz = max( isHead * smoothstep( .24, .3, h.y ) * smoothstep( .56, .48, h.y ), smoothstep( .75, .95, p.y ) * smoothstep( 1.35, 1.1, p.y ) ) * ( 1. - uP.z * .5 ); { float vf = isHead > .5 ? 2.2 : 1.3; vec3 vp = p + .13, vx = dFdx( p ), vy = dFdy( p ); float v0 = tri( vp, vf ).a, vk = mix( .0009, .0006, isHead ) * vz * uP.y * smoothstep( .42, .6, n1.r + n2.r * .15 ) ; gDh = vec2( tri( vp + vx, vf ).a - v0, tri( vp + vy, vf ).a - v0 ) * vk; }
 // sườn thấp thoáng
 hgt += sin( ( p.z + p.y * .22 ) * 92. ) * .0006 * smoothstep( -.24, -.05, p.z ) * smoothstep( .34, .16, p.z ) * smoothstep( .98, 1.12, p.y ) * smoothstep( 1.46, 1.3, p.y ) * smoothstep( .3, .7, abs( rn.x ) );
 // lỗ mũi, miệng, trong tai
 float nos = isHead * smoothstep( .030, .012, distance( h * vec3( .7, 1., 1. ), vec3( .033, .583, -.042 ) ) ) * smoothstep( .95, .5, gAO ); col = mix( col, vec3( .035, .013, .011 ), nos );
 float lip = isHead * smoothstep( .0075, .002, abs( h.z + .1005 + .002 * sin( h.y * 40. ) ) ) * smoothstep( .53, .56, h.y ); col *= 1. - .75 * lip; gAO *= 1. - .5 * lip;
 float ear = step( 2.09, p.y ) * step( 1.17, p.z ) * step( p.z, 1.3 ) * smoothstep( .15, .6, rn.z ); col = mix( col, uK[4] * .7, ear * .6 );
 rough = mix( rough, .42, muz ); shine *= 1. - .6 * muz - .4 * ear;
 // móng
 float hoof = smoothstep( .004, -.004, p.y - hoofY - ( rn.z ) * -.004 ); vec3 hc = mix( vec3( .045, .036, .030 ), vec3( .30, .22, .15 ), sock ); hc *= .75 + .5 * texture2D( uNoise, vec2( atan( p.x - sign( p.x ) * .167, p.z - ( fore ? .655 : -.70 ) ) * .9, p.y * .25 ) ).g; hc *= .96 + .04 * sin( p.y * 380. );
 col = mix( col, hc, hoof ); rough = mix( rough, .5, hoof ); shine *= 1. - hoof;
 // mồ hôi + mưa: sẫm và bóng thành mảng ở cổ, ngực, hông; bọt nhẹ cạnh yên
 float sw = clamp( uP.z * ( smoothstep( .3, .75, p.z ) * smoothstep( 1., 1.3, p.y ) + .75 * smoothstep( -.2, -.5, p.z ) * smoothstep( .9, 1.2, p.y ) + .35 ) * smoothstep( .36, .62, n1.r + n2.r * .25 ) + uWet * ( .55 + .6 * n1.r ), 0., 1. ) * ( 1. - hoof );
 col *= 1. - .42 * sw; rough = mix( rough, .27, sw * .85 );
 // bụi đường bám chân và bụng
 float dst = uX.w * ( smoothstep( .95, .05, p.y ) * .75 + smoothstep( .2, -.8, rn.y ) * .25 ) * smoothstep( .25, .75, n2.r * .7 + fur2.g * .4 ) * ( 1. - uWet * .3 ); col = mix( col, mix( vec3( .23, .15, .09 ), vec3( .06, .04, .028 ), uWet ), dst * .75 ); shine *= 1. - .7 * dst; rough = mix( rough, .85, dst * ( 1. - uWet ) );
 col *= mix( .55, 1., smoothstep( .1, .8, gAO ) );
 // mắt: con ngươi ngang, mống nâu, bóng ướt
 if ( part > .5 ) { vec3 e = vec3( h.x - .0715, h.y - .225, h.z + .014 ) / .0262; float r = length( e.yz ), pu = length( e.yz * vec2( .62, 1.15 ) ); col = mix( vec3( .055, .022, .009 ), vec3( .003 ), smoothstep( .46, .36, pu ) ); col = mix( col, vec3( .012, .008, .007 ), smoothstep( .60, .72, r ) ); rough = .045; shine = 0.; gAO = .8; hgt = 0.; }
 gS = vec4( mix( .055, .13, sw ) * shine, mix( 42., 110., sw ), .75 * shine, 11. ); gRim = .95 * shine * ( 1. - part );
 diffuseColor.rgb = col; float gRough = rough, gHgt = hgt;`;

const RIDER_F = `
 uniform vec3 uA, uB, uCc; uniform vec2 uKind; uniform sampler2D uNum;
 float fold( vec3 p ) { float a = tri( p * vec3( .5, 1.7, .5 ), 2.0 ).r, b = tri( p * vec3( 1.2, .8, 1.6 ) + a * .06, 3.6 ).r; return abs( a - .5 ) * -.015 + ( b - .5 ) * .0028; }
 float st( float x ) { return smoothstep( -.008, .008, x ); }
 float star( vec2 p, float r ) { float a = atan( p.x, p.y ), n = 6.28318 / 5.; a = mod( a + n * .5, n ) - n * .5; vec2 q = length( p ) * vec2( cos( a ), abs( sin( a ) ) ); return smoothstep( .003, -.003, dot( q - vec2( r, 0. ), normalize( vec2( .588, .95 ) ) ) ); }`;
const RIDER_MAIN = `
 vec3 p = vR, rn = normalize( vRN ); float id = floor( vC.g * 255. / 8. ); gAO = vC.r; vec3 col = vec3( .5 ); float rough = .6, metal = 0., hgt = 0., shine = 0.; vec3 emi = vec3( 0. );
 vec3 px = dFdx( p ), py = dFdy( p ); vec4 n1 = tri( p, 2.3 ), n2 = tri( p + .2, 9. ), n3 = tri( p, 38. );
 if ( id < .5 || id == 5. || id == 17. ) { // lụa
  float k = uKind.x, m = 0.; float slv = smoothstep( .150, .162, abs( p.x ) + max( 0., 1.93 - p.y ) * .16 ); float x = p.x, al = ( p.z - .10 ) * .92 + ( p.y - 1.9 ) * .36, th = p.y - ( 1.90 + ( p.z - .15 ) * .30 );
  if ( id == 5. ) { vec3 c = p - vec3( 0., 2.19, .72 ); float an = atan( c.x, c.z ); m = k == 1. || k == 5. ? step( 0., sin( an * 8. ) ) : k == 6. ? step( 0., sin( an * 6. ) * sin( c.y * 70. ) ) : k == 0. || k == 8. ? step( 0., c.x ) : 0.; col = mix( uCc, uA == uCc ? uB : uA, m ); if ( length( c.xz ) < .017 ) col = uB; hgt = abs( sin( an * 4. ) ) * .0006; }
  else if ( id == 17. ) col = uCc;
  else {
   if ( k == 1. ) m = st( sin( x * 62. ) * .1 ); else if ( k == 2. ) m = st( .028 - abs( mod( al + abs( x ) * .75, .145 ) - .07 ) ); else if ( k == 3. ) m = max( star( vec2( x, al - .26 ), .085 ), star( vec2( abs( abs( x ) - .115 ), al - .37 ), .03 ) );
   else if ( k == 4. ) m = st( .058 - abs( x * .82 + ( al - .24 ) * .62 ) ); else if ( k == 5. ) m = st( sin( al * 44. ) * .1 ); else if ( k == 6. ) m = st( sin( x * 48. ) * sin( al * 48. ) * .1 ); else if ( k == 7. ) { vec2 g = vec2( x, al ) / .075; g.x += .5 * mod( floor( g.y ), 2. ); g = fract( g ) - .5; m = st( ( .27 - length( g ) ) * .1 ); }
   else if ( k == 8. ) m = st( x ); else if ( k == 9. ) m = max( st( .036 - abs( x ) ), st( .036 - abs( al - .30 ) ) ); else if ( k == 10. ) { vec2 g = abs( fract( vec2( x / .10, al / .15 ) ) - .5 ); m = st( ( .36 - g.x - g.y ) * .1 ); } else if ( k == 11. ) m = st( .105 - abs( x ) * 1.1 - abs( al - .27 ) * .72 );
   float sv = k == 0. || k == 3. || k == 9. || k == 11. ? 1. : k == 5. || k == 1. || k == 7. ? m : k == 4. ? st( sin( p.y * 70. ) * .1 ) : 0.; m = mix( m, sv, slv );
   col = mix( uA, uB, m );
   // nếp nhăn lụa: gấp theo khuỷu, hông, và rung theo gió
   float f0 = fold( p ); gDh = vec2( fold( p + px ) - f0, fold( p + py ) - f0 ) * 1.3; col *= .82 + .36 * smoothstep( -.006, .0015, f0 );
  }
  rough = .40; shine = 1.; col *= .93 + .14 * n3.g; }
 else if ( id == 1. ) { col = vec3( .80, .79, .76 ) * ( .94 + .1 * n3.g ); float f0 = fold( p.yzx * .8 ); gDh = vec2( fold( ( p + px ).yzx * .8 ) - f0, fold( ( p + py ).yzx * .8 ) - f0 ) * .75; col *= 1. - .45 * smoothstep( .0035, .0012, abs( p.x ) ) * step( p.z, .22 ); { float wl = p.y - 1.955 + p.z * .35; col *= 1. - .3 * smoothstep( .003, .001, abs( wl ) ); } col *= .90 + .18 * smoothstep( -.006, .001, f0 ); rough = .74; float d = smoothstep( 1.9, 1.5, p.y ) * smoothstep( .45, .7, n2.r + n1.r * .3 ); col = mix( col, vec3( .30, .20, .13 ), d * uP.w ); col *= 1. - .35 * uWet; if ( p.y > 1.90 && p.z > .13 ) col = mix( col, uB, .0 ); }
 else if ( id == 2. ) { float cuff = smoothstep( 1.498, 1.502, p.y ); col = mix( vec3( .012, .011, .011 ), vec3( .16, .066, .026 ), cuff ); rough = .26 + .2 * n1.r;  col = mix( col, vec3( .23, .15, .09 ), smoothstep( .5, .8, n2.r + .25 * n1.r ) * uP.w * .7 ); }
 else if ( id == 3. ) { col = vec3( .03 ); rough = .55; hgt = n3.g * .0006; }
 else if ( id == 4. ) { col = vec3( .52, .30, .20 ) * ( .92 + .16 * n2.r ); vec3 h = p - vec3( 0., 2.155, .73 ); col = mix( col, vec3( .42, .15, .12 ), smoothstep( 1., .6, length( vec2( h.x / .029, ( h.y + .0722 ) / .0135 ) ) ) * step( .06, h.z ) * .75 ); col = mix( col, vec3( .55, .24, .17 ), .35 * smoothstep( .03, .0, distance( vec3( abs( h.x ), h.yz ), vec3( .042, -.03, .085 ) ) ) ); col = mix( col, vec3( .30, .19, .14 ), .35 * smoothstep( -.06, -.095, h.y ) * smoothstep( .3, .7, n3.g + .2 ) ); rough = .46; if ( p.y < 2.075 && p.z < .66 ) { col = vec3( .75 ); rough = .8; } }
 else if ( id == 6. ) { col = uCc * .85; rough = .4; }
 else if ( id == 7. ) { col = vec3( .012, .010, .008 ); rough = .06; }
 else if ( id == 8. ) { col = vec3( .02 ); rough = .6; }
 else if ( id == 9. ) { float sd = sign( p.x ); vec2 uv = vec2( .5 + ( p.z + .175 ) * -sd / .235, .5 - ( p.y - 1.285 ) / .20 ); float nm = 0.; if ( abs( p.x ) > .15 && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1. ) nm = texture2D( uNum, ( uv + vec2( mod( uKind.y, 4. ), floor( uKind.y / 4. ) ) ) / vec2( 4., 3. ) ).r;
  float ed = max( smoothstep( 1.135, 1.128, p.y - .05 * ( p.z + .33 ) / .6 ), smoothstep( -.308, -.313, p.z ) ); col = mix( vec3( .74, .72, .68 ), uA, ed ); col = mix( col, vec3( .012 ), nm ); rough = .85; hgt = n3.g * .0007 + abs( sin( p.z * 700. ) * sin( p.y * 700. ) ) * .0002; col = mix( col, vec3( .23, .15, .09 ), smoothstep( .45, .8, n2.r + .2 * n1.r ) * uP.w * .55 ); }
 else if ( id == 10. ) { col = vec3( .035, .017, .009 ); rough = .34 + .2 * n1.r; hgt = n3.r * .0008; }
 else if ( id == 11. ) { col = vec3( .62, .60, .56 ) * ( .8 + .3 * n3.g ); rough = .85; }
 else if ( id == 12. ) { col = vec3( .055, .022, .010 ) * ( .8 + .4 * n2.r ); rough = .42; hgt = n3.r * .0004; }
 else if ( id == 13. ) { col = vec3( .62, .61, .60 ); metal = 1.; rough = .24; }
 else if ( id == 14. ) { col = vec3( .78, .50, .20 ) * ( .55 + .5 * n1.r ); metal = 1.; rough = .30 + .25 * n2.r; }
 else if ( id == 15. ) { vec3 l = p - vec3( ${LANT.join(', ')} ); float y = clamp( ( l.y + .036 ) / .087, 0., 1. ), fl = texture2D( uNoise, vec2( atan( l.x, l.z ) * .32, y * .30 - uTime * .55 ) ).r + .6 * texture2D( uNoise, vec2( l.x * 3. + uTime * .13, y * .7 - uTime * 1.1 ) ).r; float fz = pow( clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. ), 1.6 ); float core = smoothstep( .35 + y * .75, 1.15, fl * .55 + fz * .85 ); 
  emi = ( mix( vec3( 1., .11, .008 ), vec3( 1., .33, .05 ), core ) * ( .7 + 3.6 * core * core ) ) * uEmber * ( .82 + .18 * sin( uTime * 17. ) * sin( uTime * 7.3 ) ); col = vec3( .02, .012, .008 ); rough = .08; }
 else if ( id == 16. ) { col = mix( vec3( .035, .02, .012 ), vec3( .05 ), step( p.z, 1.1 ) ); rough = .6; hgt = step( p.z, 1.05 ) * abs( sin( p.z * 420. ) ) * .0008; }
 else if ( id == 18. ) { col = vec3( .70, .68, .63 ) * ( .7 + .5 * n3.g ); rough = 1.; hgt = n3.g * .004; }
 if ( metal < .5 && id != 15. ) { col *= mix( .6, 1., smoothstep( .1, .7, gAO ) ); rough = mix( rough, rough * .6, uWet * .7 ); }
 gS = vec4( .05 * shine, 24., .30 * shine, 7. ); gRim = id < 2. || id == 9. || id == 5. ? .55 : id == 4. ? .6 : .15;
 diffuseColor.rgb = col; float gRough = rough, gHgt = hgt, gMetal = metal; vec3 gEmi = emi;`;

function patch(mat, un, kind) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + COMMON_V + (kind === 'rider' ? 'uniform float uTime, uSpd;' : ''))
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n vR = position; vRN = normal; vC = aC; vec3 fl = flowDir( position ); fl = normalize( fl - objectNormal * dot( fl, objectNormal ) );${kind === 'rider' ? ' fl = normalize( cross( objectNormal, vec3( .35, .1, .9 ) ) );' : ''}`)
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n fl = ( skinMatrix * vec4( fl, 0. ) ).xyz; vT = normalize( ( modelViewMatrix * vec4( fl, 0. ) ).xyz );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (kind === 'rider'
        ? 'if ( aC.g * 255. < 8. ) { float bk = smoothstep( .1, .7, normal.y ) * smoothstep( .62, .30, position.z ), w = sin( position.z * 34. + uTime * 31. ) * .55 + sin( position.z * 21. + position.x * 26. + uTime * 23. ) * .45; transformed += normal * ( bk * uSpd * ( .010 + .008 * w ) + uSpd * .0035 * sin( position.y * 60. + uTime * 37. ) * smoothstep( .15, .2, abs( position.x ) ) ); }'
        : 'transformed += normal * uBreath * smoothstep( .5, .1, abs( position.z - .02 ) ) * smoothstep( .85, 1.1, position.y ) * smoothstep( 1.55, 1.35, position.y );'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON_F.replace('gAO;', `gAO;\n${COMMON_V.slice(COMMON_V.indexOf('vec3 flowDir')).replace('flowDir(', 'flowDirF_(')}\n vec3 flowDirF( vec3 p ) { return normalize( flowDirF_( p ) ); }`) + (kind === 'rider' ? RIDER_F : COAT_F))
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + RE_COAT)
      .replace('#include <map_fragment>', '').replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', kind === 'rider' ? 'float metalnessFactor = gMetal;' : 'float metalnessFactor = 0.;')
      .replace('#include <normal_fragment_maps>', '')
      .replace('#include <emissivemap_fragment>', (kind === 'rider' ? 'totalEmissiveRadiance += gEmi;' : '') + ' totalEmissiveRadiance += lantern( diffuseColor.rgb );')
      .replace('#include <aomap_fragment>', AO_F)
      .replace('#include <logdepthbuf_fragment>', '#include <logdepthbuf_fragment>\n#include <normal_fragment_begin>\n' + (kind === 'rider' ? RIDER_MAIN : COAT_MAIN) + '\n normal = bumpN( normal, gHgt, 1. ); gT = normalize( vT - normal * dot( vT, normal ) );')
      .replace(/#include <normal_fragment_begin>(?=[\s\S]*#include <emissivemap_fragment>|\s*$)/g, (m, o, str) => m);
    // normal_fragment_begin đã chèn sớm: bỏ bản gốc phía sau
    const a = s.fragmentShader.indexOf('#include <normal_fragment_begin>'), b = s.fragmentShader.lastIndexOf('#include <normal_fragment_begin>'); if (b > a) s.fragmentShader = s.fragmentShader.slice(0, b) + s.fragmentShader.slice(b + 32);
  };
  mat.customProgramCacheKey = () => 'vobao-' + kind; return mat;
}

// ---------- bờm và đuôi: dải sợi alpha-test uốn theo gió trong vertex shader
const HAIR_V = `attribute vec4 aH; attribute vec3 aD, aS; varying vec2 vU; varying vec3 vT; varying vec4 vH; uniform float uTime, uSpd, uBob; uniform vec3 uGust;`;
const HAIR_BEGIN = ` // aH: t, dài, ngẫu nhiên, loại (0 bờm, 1 đuôi, 2 tóc mái)
 float t = aH.x, L = aH.y, rd = aH.z; vec3 rp = ( skinMatrix * vec4( position, 1. ) ).xyz, d0 = normalize( mat3( skinMatrix ) * aD ), sd = mat3( skinMatrix ) * aS;
 float fl = uTime * ( 9. + 7. * uSpd ); vec3 wv = vec3( sin( fl + rd * 23. - t * 4. + position.z * 9. ), .7 * sin( fl * 1.23 + rd * 41. - t * 3.4 + position.z * 7. ), .4 * sin( fl * .8 + rd * 11. ) );
 vec3 tan;
 if ( aH.w < .5 || aH.w > 1.5 ) { float hd = step( 1.5, aH.w ); vec3 wd = normalize( vec3( d0.x * .28, .10 + uBob * .8 + .22 * rd - hd * .1, -1. ) + uGust * .5 + wv * .26 ); float a = clamp( uSpd * ( 1.25 + .5 * rd ) * ( 1. - hd * .45 ), 0., 1.75 ), q = min( t * t * .5 * a + max( 0., a - 1. ) * t * .35, t ); vec3 dn = normalize( d0 + vec3( 0., -.9 * t, 0. ) * ( 1. - uSpd * .7 ) ); rp += L * ( dn * ( t - q ) + wd * q ); rp += wv * L * .10 * t * t * ( .15 + uSpd ); tan = normalize( mix( dn, wd, clamp( a * t + max( 0., a - 1. ) * .35, 0., 1. ) ) ); }
 else { rp += wv * vec3( .05, .035, .02 ) * t * t * ( .22 + uSpd ) + d0 * .02 * t * t * wv.y * uSpd + uGust * .10 * t * t; tan = d0; }
 vec3 transformed = rp + sd * ( 1. - .35 * t ); vT = normalize( ( modelViewMatrix * vec4( tan, 0. ) ).xyz ); vU = uv; vH = aH; vec3 objectNormal = normalize( cross( tan, sd ) );`;
function hairMat(un, map) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9, envMapIntensity: .5, map, alphaTest: .32, alphaToCoverage: true });
  const vert = (s) => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HAIR_V); };
  m.onBeforeCompile = (s) => {
    vert(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '').replace('#include <morphnormal_vertex>', '').replace('#include <skinnormal_vertex>', '').replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n mat4 skinMatrix = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;\n' + HAIR_BEGIN).replace('#include <begin_vertex>', '').replace('#include <skinning_vertex>', '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec2 vU; varying vec3 vT; varying vec4 vH; uniform vec3 uRoot, uTip; uniform float uWet; vec3 gT; float gShift, gThin;')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
 void RE_Direct_Hair( const in IncidentLight directLight, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 CN, const in PhysicalMaterial material, inout ReflectedLight r ) {
  vec3 L = directLight.direction, H = normalize( L + V ), T1 = normalize( gT + N * gShift ), T2 = normalize( gT + N * ( gShift - .16 ) ); float tl = dot( gT, L ), th1 = dot( T1, H ), th2 = dot( T2, H );
  float df = sqrt( max( 0., 1. - tl * tl ) ) * ( .35 + .65 * clamp( dot( N, L ) * .5 + .5, 0., 1. ) ), s1 = pow( sqrt( max( 0., 1. - th1 * th1 ) ), 120. ), s2 = pow( sqrt( max( 0., 1. - th2 * th2 ) ), 22. ), bk = pow( clamp( dot( -V, L ), 0., 1. ), 5. );
  r.directDiffuse += directLight.color * material.diffuseColor * ( df * .20 + bk * gThin * .26 ); r.directSpecular += directLight.color * ( s1 * mix( .02, .10, uWet ) + s2 * material.diffuseColor * .32 );
 }
 #undef RE_Direct
 #define RE_Direct RE_Direct_Hair`)
      .replace('#include <map_fragment>', 'vec4 sx = texture2D( map, vU ); diffuseColor.a = sx.a * ( .75 + .25 * smoothstep( 1., .7, vH.x ) ); diffuseColor.rgb = mix( uRoot, uTip, clamp( vH.x * .75 + ( vH.z - .5 ) * .5, 0., 1. ) ) * ( .45 + .85 * sx.r ) * ( 1. - .45 * uWet ) * mix( .55, 1., smoothstep( 0., .35, vH.x ) ); gT = normalize( vT ); gShift = ( sx.g - .5 ) * .34; gThin = .35 + .65 * vH.x;');
  };
  m.customProgramCacheKey = () => 'vobao-hair';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4, side: THREE.DoubleSide });
  d.onBeforeCompile = (s) => { vert(s); s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n mat4 skinMatrix = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;\n' + HAIR_BEGIN.replace('vec3 objectNormal =', 'vec3 oN =')).replace('#include <begin_vertex>', '').replace('#include <skinning_vertex>', ''); };
  d.customProgramCacheKey = () => 'vobao-hairdepth'; return [m, d];
}
function hairGeo(body, bones, k) { // k: mật độ 0..1
  const r = rng(9), P = [], D = [], S = [], Hh = [], U = [], J = [], W = [], I = [], bp = body.attributes.position.array, bn = body.attributes.normal.array, bj = body.attributes.skinIndex.array, bw = body.attributes.skinWeight.array, ix = (n) => bones.findIndex((b) => b.name === n);
  const near = (p) => { let bd = 1e9, bi = 0; for (let i = 0; i < bp.length; i += 3) { const d = (bp[i] - p[0]) ** 2 + (bp[i + 1] - p[1]) ** 2 + (bp[i + 2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i / 3; } } return bi; };
  const crest = [[1.632, .44], [1.722, .62], [1.808, .745], [1.878, .848], [1.962, .955], [2.038, 1.06], [2.085, 1.165]], at = (u) => { const f = cl(u, 0, .9999) * 6, i = f | 0; return [mix(crest[i][0], crest[i + 1][0], f - i), mix(crest[i][1], crest[i + 1][1], f - i)]; };
  const card = (pts, dir, side, len, kind, w, seg) => { const b = P.length / 3, rd = r(), u0 = r() * .6, uw = .4; for (let s = 0; s <= seg; s++) for (const e of [-1, 1]) { const t = s / seg, q = pts(t); P.push(...q.p); D.push(...(q.d || dir)); S.push(...side.map((v) => v * e * w * .5)); Hh.push(t, len, rd, kind); U.push(u0 + (e > 0 ? uw : 0), t); J.push(...q.j); W.push(...q.w); }
    for (let s = 0; s < seg; s++) { const a = b + s * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
  const sg = k > .6 ? 6 : k > .3 ? 4 : 3, wd = k > .6 ? 1 : k > .3 ? 1.5 : 2.3;
  const root = (p, inn) => { const v = near(p); const q = [0, 1, 2].map((e) => mix(p[e], bp[v * 3 + e], .5) - bn[v * 3 + e] * inn); return { p: q, j: [...bj.slice(v * 4, v * 4 + 4)], w: [...bw.slice(v * 4, v * 4 + 4)] }; };
  const nm = Math.round(170 * k); for (let i = 0; i < nm; i++) { const u = (i + r()) / nm, [y, z] = at(u), rt = r() < .74 ? -1 : 1, lay = r(), o = root([rt * (.004 + .016 * lay), y - .006 * lay, z], .004), len = (.17 + .11 * Math.sin(Math.PI * cl(u * 1.1, 0, 1)) + .06 * r()) * (u < .1 ? .55 + u * 4 : 1); const d = [rt * (.95 - .4 * lay), .18 - .55 * lay + .3 * r(), -.35 - .3 * r()], l = Math.hypot(...d); card(() => o, d.map((v) => v / l), [0, .70, .71], len, 0, .062 * wd, sg); }
  const nf = Math.round(22 * k); for (let i = 0; i < nf; i++) { const x = ((i + .5) / nf - .5) * .07, o = root([x, 2.098, 1.215 + r() * .02], .004); const d = [x * 4 + (r() - .5) * .3, -.24 + .25 * r(), .95], l = Math.hypot(...d); card(() => o, d.map((v) => v / l), [1, 0, 0], .13 + .08 * r(), 2, .034 * wd, sg); }
  // đuôi: bám chuỗi xương Tail
  const TB = [ix('Tail_Base'), ...[1, 2, 3, 4, 5, 6, 7].map((n) => ix('Tail00' + n))], tz = TB.map((b) => bones[b].w[2]), nt = Math.round(120 * k), sgT = k > .6 ? 9 : k > .3 ? 6 : 4;
  for (let i = 0; i < nt; i++) { const a = r() * 6.283, st = r(), z0 = -.625 - .24 * st, y0 = mix(1.548, 1.505, st), rr = mix(.048, .022, st), L = (.80 + .28 * r()) * (st < .25 ? .72 : 1), sp = .5 + r() * .8, up = Math.sin(a);
    card((t) => { const z = z0 - t * L, y = y0 + mix(0, -.03, t), sw = rr * (1 - t * .3) + .055 * sp * Math.sin(Math.PI * Math.pow(t, .7)) * (1 - .35 * t), p = [Math.cos(a) * sw, y + up * sw * 1.15, z]; let q = 0; while (q < 6 && z < tz[q + 1]) q++; const f = cl((z - tz[q]) / (tz[q + 1] - tz[q]), 0, 1); return { p, d: [Math.cos(a) * .05, up * .05 - .03, -1], j: [TB[q], TB[q + 1], 0, 0], w: [1 - f, f, 0, 0] }; }, null, [-Math.sin(a), Math.cos(a), 0], 0, 1, .058 * wd, sgT); }
  const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); f('position', P, 3); f('aD', D, 3); f('aS', S, 3); f('aH', Hh, 4); f('uv', U, 2); f('skinWeight', W, 4); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(J), 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); return g;
}

// ---------- toán quaternion trên mảng (x,y,z,w)
const qmul = (o, k, a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const qrot = (o, k, q, i, x, y, z) => { const qx = q[i], qy = q[i + 1], qz = q[i + 2], qw = q[i + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); o[k] = x + qw * tx + qy * tz - qz * ty; o[k + 1] = y + qw * ty + qz * tx - qx * tz; o[k + 2] = z + qw * tz + qx * ty - qy * tx; };

export async function create(ctx) {
  const { U } = ctx, group = new THREE.Group(); group.name = 'horses';
  const [hg, tg] = [await ctx.loadGLB(horseBytes), await ctx.loadGLB(tackBytes)];
  const rootOf = (g) => { let r = null; g.scene.traverse((o) => { if (o.userData.posScale) r = o; }); return r; }, tr = rootOf(tg), TJ = tr.userData.J, LAN = tr.userData.LAN, PS = tr.userData.posScale;
  // xương ngựa + kỵ sĩ, hướng nghỉ = đơn vị nên chỉ cần vị trí nghỉ
  let sk = null; tg.scene.traverse((o) => { if (o.isSkinnedMesh) sk ??= o.skeleton; }); let hs = null; hg.scene.traverse((o) => { if (o.isSkinnedMesh) hs ??= o.skeleton; });
  const HB = hs.bones.length, bones = sk.bones.map((b, i) => { const m = sk.boneInverses[i].elements; return { name: b.name, w: [-m[12], -m[13], -m[14]], par: i < HB && hs.bones[i].parent.isBone ? hs.bones.indexOf(hs.bones[i].parent) : -1 }; }), NB = bones.length;
  const ix = Object.fromEntries(bones.map((b, i) => [b.name, i])), RP = new Float32Array(NB * 3); bones.forEach((b, i) => RP.set(b.w, i * 3)); const LP = new Float32Array(HB * 3); for (let i = 0; i < HB; i++) for (let k = 0; k < 3; k++) LP[i * 3 + k] = RP[i * 3 + k] - (bones[i].par < 0 ? 0 : RP[bones[i].par * 3 + k]);
  const PAR = Int16Array.from(bones, (b) => b.par);
  // clip -> bảng phẳng
  const clips = {}; for (const a of hg.animations) { const n = a.tracks[0].times.length, q = new Float32Array(n * HB * 4), p = new Float32Array(n * HB * 3); for (let f = 0; f < n; f++) for (let b = 0; b < HB; b++) { q[(f * HB + b) * 4 + 3] = 1; for (let k = 0; k < 3; k++) p[(f * HB + b) * 3 + k] = LP[b * 3 + k]; }
    for (const t of a.tracks) { const [nm, pr] = t.name.split('.'), b = ix[nm], s = pr === 'quaternion' ? 4 : 3, o = s === 4 ? q : p; for (let f = 0; f < n; f++) for (let k = 0; k < s; k++) o[(f * HB + b) * s + k] = t.values[f * s + k]; }
    if (a.name === 'jump') for (let f = 0; f < n; f++) p[(f * HB + ix.Root_Motion) * 3 + 1] = 0; clips[a.name] = { n, dur: a.duration, q, p }; }
  // hình học 3 mức
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 1.25, 0), 2.3);
  const geos = (g) => { const L = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) L.push(o); }); L.sort((a, b) => (a.name < b.name ? -1 : 1)); return L.map((m) => { const s = m.geometry, d = new THREE.BufferGeometry(), a = s.attributes.position, P = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { P[i * 3] = a.getX(i) * PS; P[i * 3 + 1] = a.getY(i) * PS; P[i * 3 + 2] = a.getZ(i) * PS; } const nn = s.attributes.normal, Q = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { Q[i * 3] = nn.getX(i); Q[i * 3 + 1] = nn.getY(i); Q[i * 3 + 2] = nn.getZ(i); } d.setAttribute('position', new THREE.BufferAttribute(P, 3)); d.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); d.setAttribute('aC', s.attributes.color); d.setAttribute('skinIndex', s.attributes.skinIndex); const sw = s.attributes.skinWeight, WW = new Float32Array(a.count * 4); for (let i = 0; i < a.count; i++) { WW[i * 4] = sw.getX(i); WW[i * 4 + 1] = sw.getY(i); WW[i * 4 + 2] = sw.getZ(i); WW[i * 4 + 3] = sw.getW(i); } d.setAttribute('skinWeight', new THREE.BufferAttribute(WW, 4)); d.setIndex(s.index); d.boundingSphere = sphere; return d; }); };
  const gBody = geos(hg), gRider = geos(tg), gHair = [1, .42, .18].map((k) => { const g = hairGeo(gBody[0], bones, k); g.boundingSphere = sphere; return g; });
  const tNoise = noiseTex(), tHair = strandTex(), tNum = numberTex(), col = (h) => new THREE.Color(h), v3 = (h) => { const c = col(h); return new THREE.Vector3(c.r, c.g, c.b); };
  const shared = { uNoise: { value: tNoise }, uNum: { value: tNum }, uTime: U.uTime, uWet: U.uWet, uSunColor: U.uSunColor };
  let quality = ctx.quality ?? 1, frame = 0; const v = new THREE.Vector3();

  const horses = Array.from({ length: N }, (_, i) => {
    const c = COATS[i], s = SILKS[i], root = new THREE.Group(); root.name = 'horse' + i; root.rotation.order = 'YXZ'; group.add(root);
    const un = { ...shared, uEmber: { value: 1 }, uSpd: { value: 0 }, uBob: { value: 0 }, uBreath: { value: 0 }, uGust: { value: new THREE.Vector3() }, uP: { value: new THREE.Vector4(c.pa, i % 3 === 0 ? 1 : .8, .25, .4) }, uSock: { value: new THREE.Vector4(...c.socks) }, uX: { value: new THREE.Vector4(c.dap, c.roan || 0, c.face, .45) },
      uK: { value: [v3(c.b), v3(c.d), v3(c.l), v3(c.pt), v3(c.mz), v3(c.m), v3(c.mt), v3(0)] }, uRoot: { value: v3(c.m) }, uTip: { value: v3(c.mt) }, uA: { value: v3(s.a) }, uB: { value: v3(s.b) }, uCc: { value: v3(s.c) }, uKind: { value: new THREE.Vector2(s.k, i) } };
    const mb = patch(new THREE.MeshStandardMaterial({ name: 'coat' }), un, 'coat'), mr = patch(new THREE.MeshStandardMaterial({ name: 'rider' }), un, 'rider'), [mh, md] = hairMat(un, tHair);
    const skel = new THREE.Skeleton(bones.map(() => new THREE.Bone()), bones.map(() => new THREE.Matrix4())); skel.update = () => {}; skel.computeBoneTexture();
    const mk = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bindMode = THREE.DetachedBindMode; o.bind(skel, new THREE.Matrix4()); o.boundingSphere = sphere; o.computeBoundingSphere = () => {}; root.add(o); return o; };
    const body = mk(gBody[0], mb), rider = mk(gRider[0], mr), hair = mk(gHair[0], mh); body.castShadow = body.receiveShadow = rider.castShadow = rider.receiveShadow = true; hair.receiveShadow = true; hair.castShadow = i === 0; hair.customDepthMaterial = md;
    return { i, name: c.name, coat: c, silk: s, root, body, rider, hair, un, skel, pose: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, vd: 0, stride: 0, h: 0, state: 'stall', stumble: 0, ember: 1, burst: 0 }, WQ: new Float32Array(NB * 4), WP: new Float32Array(NB * 3), LQ: new Float32Array(HB * 4), LPp: new Float32Array(HB * 3),
      ph: fr(i * .37), idle: i * .41, roll: 0, burst: 0, push: 0, hPrev: 0, vy: 0, vy0: 1, air: 0, sp: 0, turn: 0, lan: 0, lanV: 0, lanZ: 0, lanZV: 0, py: 0, film: null, riderOn: true, lod: -1, seen: false, acc: 0 };
  });

  // ---------- trộn clip
  let accW = 0; const sample = (H, name, u, w) => { // u: 0..1 chu kỳ
    const c = clips[name]; if (!c || w < .002) return; const f = cl(u, 0, 1) * (c.n - 1), i = Math.min(c.n - 2, f | 0), t = f - i, A = i * HB * 4, B = A + HB * 4, a3 = i * HB * 3, b3 = a3 + HB * 3, { LQ, LPp } = H, q = c.q, p = c.p, w0 = w * (1 - t), w1 = w * t;
    for (let b = 0; b < HB; b++) { const k = b * 4, d = accW ? LQ[k] * q[A + k] + LQ[k + 1] * q[A + k + 1] + LQ[k + 2] * q[A + k + 2] + LQ[k + 3] * q[A + k + 3] : 1, s0 = d < 0 ? -w0 : w0, s1 = d < 0 ? -w1 : w1; for (let e = 0; e < 4; e++) LQ[k + e] += q[A + k + e] * s0 + q[B + k + e] * s1; for (let e = 0; e < 3; e++) LPp[b * 3 + e] += p[a3 + b * 3 + e] * w0 + p[b3 + b * 3 + e] * w1; } accW += w; };
  const rx = new Float32Array(4), tq = new Float32Array(16), tv = new Float32Array(24);
  const rotX = (H, b, a, y = 0, z = 0) => { rx[0] = Math.sin(a / 2); rx[1] = y / 2; rx[2] = z / 2; const w = Math.sqrt(Math.max(0, 1 - rx[0] * rx[0] - rx[1] * rx[1] - rx[2] * rx[2])); rx[3] = w; qmul(tq, 0, H.LQ, b * 4, rx, 0); H.LQ.set(tq.subarray(0, 4), b * 4); };
  const fk = (H, a = 0) => { const { WQ, WP, LQ, LPp } = H; for (let b = a; b < HB; b++) { const p = PAR[b]; if (p < 0) { WQ.set(LQ.subarray(b * 4, b * 4 + 4), b * 4); WP.set(LPp.subarray(b * 3, b * 3 + 3), b * 3); } else { qmul(WQ, b * 4, WQ, p * 4, LQ, b * 4); qrot(WP, b * 3, WQ, p * 4, LPp[b * 3], LPp[b * 3 + 1], LPp[b * 3 + 2]); WP[b * 3] += WP[p * 3]; WP[b * 3 + 1] += WP[p * 3 + 1]; WP[b * 3 + 2] += WP[p * 3 + 2]; } } };
  /** điểm nghỉ p gắn xương b -> toạ độ ngựa hiện tại, ghi tv[k..] */
  const xf = (H, b, x, y, z, o, k) => { qrot(o, k, H.WQ, b * 4, x - RP[b * 3], y - RP[b * 3 + 1], z - RP[b * 3 + 2]); o[k] += H.WP[b * 3]; o[k + 1] += H.WP[b * 3 + 1]; o[k + 2] += H.WP[b * 3 + 2]; };
  const LEGS = [['L', 1], ['R', -1]].flatMap(([s, m]) => [{ top: ix['Front_UpperLeg' + s], shin: ix['Front_Shin' + s], calf: ix['Front_Calf' + s], hoof: ix['Front_Hoof' + s], x: .165 * m, z0: .735, z1: .605 }, { top: ix['Rear_UpperThigh' + s], shin: ix['Rear_Shin' + s], calf: ix['Rear_Calf' + s], hoof: ix['Rear_Hoof' + s], x: .17 * m, z0: -.62, z1: -.75 }]), INV = new Float32Array(4);
  const swing = [ix.Front_UpperLegL, ix.Front_UpperLegR, ix.Rear_UpperThighL, ix.Rear_UpperThighR];

  // ---------- IK hai đoạn cho kỵ sĩ
  const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), QC = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), Fv = new THREE.Vector3(), eul = new THREE.Euler();
  const setB = (H, b, q, p) => { H.WQ[b * 4] = q.x; H.WQ[b * 4 + 1] = q.y; H.WQ[b * 4 + 2] = q.z; H.WQ[b * 4 + 3] = q.w; H.WP[b * 3] = p.x; H.WP[b * 3 + 1] = p.y; H.WP[b * 3 + 2] = p.z; };
  const mm = (a, m) => [a[0] * m, a[1], a[2]], limb = {}; for (const [s, m] of [['L', 1], ['R', -1]]) { limb['a' + s] = { a: mm(TJ.sho, m), b: mm(TJ.elb, m), c: mm(TJ.wri, m), u: ix['R_UArm' + s], f: ix['R_FArm' + s] }; limb['l' + s] = { a: mm(TJ.hip, m), b: mm(TJ.knee, m), c: mm(TJ.ankle, m), u: ix['R_Thigh' + s], f: ix['R_Shin' + s] }; }
  for (const k in limb) { const l = limb[k], a = new THREE.Vector3(...l.a), b = new THREE.Vector3(...l.b), c = new THREE.Vector3(...l.c); l.l1 = a.distanceTo(b); l.l2 = b.distanceTo(c); l.d1 = b.clone().sub(a).normalize(); l.d2 = c.clone().sub(b).normalize(); const ac = c.clone().sub(a).normalize(); l.pole = b.clone().sub(a).addScaledVector(ac, -b.clone().sub(a).dot(ac)).normalize(); }
  const solve = (H, l, a, c, ref) => { D.subVectors(c, a); const d = cl(D.length(), .05, (l.l1 + l.l2) * .998); D.normalize(); E.copy(l.pole).applyQuaternion(ref); E.addScaledVector(D, -E.dot(D)).normalize(); const x = (d * d + l.l1 * l.l1 - l.l2 * l.l2) / (2 * d), h = Math.sqrt(Math.max(1e-5, l.l1 * l.l1 - x * x)); Fv.copy(a).addScaledVector(D, x).addScaledVector(E, h);
    A.copy(l.d1).applyQuaternion(ref); D.subVectors(Fv, a).normalize(); Q0.setFromUnitVectors(A, D).multiply(ref); setB(H, l.u, Q0, a); A.copy(l.d2).applyQuaternion(ref); D.subVectors(c, Fv).normalize(); Q0.setFromUnitVectors(A, D).multiply(ref); setB(H, l.f, Q0, Fv); };

  function poseRider(H, up, t) {
    const bk = ix.BackMiddle, w = H.WQ, P = H.pose, cyc = H.gph * 6.2832, push = H.push, run = 1 - up;
    // khung lưng: lấy độ dịch và góc chúc của lưng, kỵ sĩ chỉ nhận một phần nên hông gần như đứng yên
    xf(H, bk, 0, 1.55, .16, tv, 0); const dy = tv[1] - 1.55, dz = tv[2] - .16, bp = 2 * Math.atan2(w[bk * 4], w[bk * 4 + 3]), br = 2 * Math.atan2(w[bk * 4 + 2], w[bk * 4 + 3]), air = H.air;
    const py = TJ.pelvis[1] + dy * mix(.32, .95, up) - up * .175 - push * .028 + run * .014 * Math.sin(cyc + 2.2) + air * .03, pz = TJ.pelvis[2] + dz * .5 - up * .015 - push * .012 + run * .016 * Math.sin(cyc + .6) - air * .05;
    const pit = bp * mix(.25, .7, up) - up * .80 + push * .07 + run * .035 * Math.sin(cyc + 1.2) + air * .10, rl = br * .4 - H.roll * .35;
    const at = sm(.35, .75, Math.abs(bp)); xf(H, bk, 0, TJ.pelvis[1] - .13, TJ.pelvis[2] - .02, tv, 0); eul.set(mix(pit * .7, bp * .8 - .1, at), 0, rl); QC.setFromEuler(eul); C.set(0, mix(py, tv[1], at), mix(pz, tv[2], at)); setB(H, ix.R_Pelvis, QC, C); const pq = Q1.copy(QC);
    eul.set(mix(pit, bp * .62 - .25, at), H.turn * .12, rl * 1.2); QC.setFromEuler(eul); A.set(0, TJ.chest[1] - TJ.pelvis[1], TJ.chest[2] - TJ.pelvis[2]).applyQuaternion(QC).add(C); setB(H, ix.R_Chest, QC, A); const cx = A.x, cy = A.y, cz = A.z;
    // đầu: giữ tầm mắt ngang, nhìn về phía trước
    B.set(0, TJ.neck[1] - TJ.chest[1], TJ.neck[2] - TJ.chest[2]).applyQuaternion(QC); D.set(0, TJ.head[1] - TJ.neck[1], TJ.head[2] - TJ.neck[2]); eul.set(mix(pit * .55, bp * .35, at), H.turn * .3 + .06 * Math.sin(t * .4 + H.i * 2) * up, -rl * .5); Q0.setFromEuler(eul); D.applyQuaternion(Q0); B.add(A).add(D); setB(H, ix.R_Head, Q0, B);
    for (const [s, m] of SIDE) { // chân: bàn đạp theo lưng; tay: theo cổ ngựa
      const L = limb['l' + s], R = limb['a' + s]; xf(H, bk, L.c[0], L.c[1], L.c[2], tv, 0); const an = Cc.set(tv[0], tv[1] - up * .12, tv[2] + up * .06); eul.set(bp * .4 - .04 * push, 0, 0); Q0.setFromEuler(eul); setB(H, ix['R_Foot' + s], Q0, an);
      const hip = Ha.set(L.a[0], L.a[1] - TJ.pelvis[1], L.a[2] - TJ.pelvis[2]).applyQuaternion(pq).add(C); solve(H, L, hip, an, IDQ);
      xf(H, ix.Neck_Middle, R.c[0], R.c[1], R.c[2], tv, 0); const lv = .35 * (1 - at), hd = Cc.set(mix(tv[0], R.c[0], .4), mix(tv[1], R.c[1] + dy, lv) - up * .03, mix(tv[2], R.c[2] + dz, lv) + push * (.045 + .055 * Math.sin(cyc + .4)) - up * .10); if (at > 0) { xf(H, bk, R.c[0], R.c[1] - .06, R.c[2] - .10, tv, 0); hd.x = mix(hd.x, tv[0], at * .75); hd.y = mix(hd.y, tv[1], at * .75); hd.z = mix(hd.z, tv[2], at * .75); } eul.set(-.10 * push, 0, 0); Q0.setFromEuler(eul); setB(H, ix['R_Hand' + s], Q0, hd);
      const sh = Ha.set(R.a[0], R.a[1] - TJ.chest[1], R.a[2] - TJ.chest[2]).applyQuaternion(QC); sh.x += cx; sh.y += cy; sh.z += cz; solve(H, R, sh, hd, QC); }
    // đèn: con lắc treo ở móc sau yên
    xf(H, bk, LAN.hook[0], LAN.hook[1], LAN.hook[2], tv, 0); eul.set(H.lan, 0, H.lanZ); Q0.setFromEuler(eul); A.set(tv[0], tv[1], tv[2]); setB(H, ix.Lantern, Q0, A);
  }
  const SIDE = [['L', 1], ['R', -1]], IDQ = new THREE.Quaternion(), Cc = new THREE.Vector3(), Ha = new THREE.Vector3();
  const flush = (H) => { const M = H.skel.boneMatrices, { WQ, WP } = H; for (let b = 0; b < NB; b++) { const k = b * 4, x = WQ[k], y = WQ[k + 1], z = WQ[k + 2], w = WQ[k + 3], o = b * 16, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2, rX = RP[b * 3], rY = RP[b * 3 + 1], rZ = RP[b * 3 + 2];
    const a = 1 - yy - zz, d = xy + wz, g = xz - wy, bb = xy - wz, e = 1 - xx - zz, h = yz + wx, c = xz + wy, f = yz - wx, i = 1 - xx - yy; M[o] = a; M[o + 1] = d; M[o + 2] = g; M[o + 3] = 0; M[o + 4] = bb; M[o + 5] = e; M[o + 6] = h; M[o + 7] = 0; M[o + 8] = c; M[o + 9] = f; M[o + 10] = i; M[o + 11] = 0; M[o + 12] = WP[b * 3] - a * rX - bb * rY - c * rZ; M[o + 13] = WP[b * 3 + 1] - d * rX - e * rY - f * rZ; M[o + 14] = WP[b * 3 + 2] - g * rX - h * rY - i * rZ; M[o + 15] = 1; } H.skel.boneTexture.needsUpdate = true; };

  function solveHorse(H, t) {
    const P = H.pose, vS = H.sp; H.LQ.fill(0); H.LPp.fill(0); accW = 0; let up = 1 - sm(3, 9.5, vS), gph = 0;
    if (H.film && H.film.w > 0) { const f = H.film, c = clips[f.clip], u = f.loop ? fr(f.t / c.dur) : cl(f.t / c.dur, 0, 1); sample(H, f.clip, u, f.w); if (f.clip === 'gallop' || f.clip === 'gallopHarsh') { gph = u + .5; up = 0; } else up = mix(up, 1, f.w); }
    const rest = 1 - accW; H.gph = 0;
    if (rest > .002) {
      const g = vS < .15 ? 0 : vS < 1.6 ? (vS - .15) / 1.45 : vS < 4 ? 1 + (vS - 1.6) / 2.4 : vS < 7 ? 2 + (vS - 4) / 3 : vS < 11 ? 3 + (vS - 7) / 4 : 4, aw = H.air * rest, gw = rest - aw, k = Math.min(3, g | 0), f = sm(0, 1, g - k), GA = ['idle', 'walk', 'trot', 'canter', 'gallop'], ph = [fr(H.idle / clips.idle.dur), H.ph, H.ph, fr(H.ph + .25), fr(P.stride + .5)];
      sample(H, GA[k], ph[k], gw * (1 - f)); if (f > 0) sample(H, GA[k + 1], ph[k + 1], gw * f); if (aw > 0) sample(H, 'jump', .29 + .41 * cl(.5 - .5 * H.vy / (H.vy0 || 1), 0, 1), aw); H.gph = P.stride; }
    const { LQ, LPp } = H; for (let b = 0; b < HB; b++) { const k = b * 4, l = 1 / (Math.hypot(LQ[k], LQ[k + 1], LQ[k + 2], LQ[k + 3]) || 1); LQ[k] *= l; LQ[k + 1] *= l; LQ[k + 2] *= l; LQ[k + 3] *= l; const s = 1 / accW; LPp[b * 3] *= s; LPp[b * 3 + 1] *= s; LPp[b * 3 + 2] *= s; }
    if (gph) H.gph = fr(gph);
    const bu = H.burst, run = sm(8, 14, vS), stm = P.stumble || 0;
    // cổ vươn khi bứt tốc, cúi khi vấp; đầu bù lại để vẫn nhìn thẳng; cổ ngả theo hướng lách
    rotX(H, ix.Neck_Back, bu * .10 + stm * .28, H.turn * .05); rotX(H, ix.Neck_Middle, bu * .06 + stm * .12, H.turn * .06); rotX(H, ix.Head, -bu * .13 - run * .02, H.turn * .08); const e = bu * .75 + stm * .6 - H.air * .3 + (vS < .5 ? .12 * Math.sin(t * .9 + H.i * 1.7) * Math.sin(t * .37 + H.i) : 0); rotX(H, ix.EarBaseL, -e, .15 * Math.sin(t * .7 + H.i)); rotX(H, ix.EarBaseR, -e, .15 * Math.sin(t * .53 + H.i * 3));
    fk(H);
    // sải của sim dài hơn sải của clip: vươn chân thêm để móng không trượt
    const L0 = 6.21, Ls = Math.min(7.2, 1.6 + .36 * vS), ex = H.film?.w > .5 ? 0 : run * (Ls / L0 - 1) * .85; if (ex > .01) { for (let j = 0; j < 4; j++) { const l = LEGS[j], tp = l.top * 3, hz = H.WP[l.hoof * 3 + 2] - H.WP[tp + 2], hy = H.WP[tp + 1] - H.WP[l.hoof * 3 + 1]; const a = -Math.atan2(hz, Math.max(.35, hy)); const da = a * ex; rotPar(H, l.top, da); } fk(H); }
    // móng không lún quá mặt đường: co ống chân lên
    if (H.air < .5) { let ch = false; for (const l of LEGS) { xf(H, l.hoof, l.x, 0, l.z0, tv, 0); xf(H, l.hoof, l.x, 0, l.z1, tv, 3); const y = Math.min(tv[1], tv[4]), lim = -.012; if (y < lim) { const d = lim - y, b = l.shin, p = PAR[b] * 4; INV[0] = -H.WQ[p]; INV[1] = -H.WQ[p + 1]; INV[2] = -H.WQ[p + 2]; INV[3] = H.WQ[p + 3]; qrot(tv, 6, INV, 0, 0, d, 0); LPp[b * 3] += tv[6]; LPp[b * 3 + 1] += tv[7]; LPp[b * 3 + 2] += tv[8]; ch = true; } } if (ch) fk(H); }
    poseRider(H, up, t); flush(H);
    H.un.uBob.value = cl((H.WP[ix.Neck_Upper * 3 + 1] - H.py) * -4, -.5, .8); H.py = mix(H.py, H.WP[ix.Neck_Upper * 3 + 1], .5);
  }
  // xoay xương b quanh trục ngang của ngựa (trước phép xoay cục bộ)
  const rotPar = (H, b, a) => { const p = PAR[b] * 4; qrot(tv, 9, INV2(H, p), 0, 1, 0, 0); const s = Math.sin(a / 2); tq[4] = tv[9] * s; tq[5] = tv[10] * s; tq[6] = tv[11] * s; tq[7] = Math.cos(a / 2); qmul(tq, 8, tq, 4, H.LQ, b * 4); H.LQ.set(tq.subarray(8, 12), b * 4); }, iv2 = new Float32Array(4), INV2 = (H, p) => { iv2[0] = -H.WQ[p]; iv2[1] = -H.WQ[p + 1]; iv2[2] = -H.WQ[p + 2]; iv2[3] = H.WQ[p + 3]; return iv2; };

  const setLod = (H, l) => { if (H.lod === l) return; H.lod = l; H.body.geometry = gBody[l]; H.rider.geometry = gRider[l]; H.hair.geometry = gHair[l]; };
  function lods() {
    ctx.camera.getWorldPosition(v); const tele = Math.tan((ctx.camera.fov || 40) * Math.PI / 360) / .36;
    for (const H of horses) { const d = Math.hypot(H.root.position.x - v.x, H.root.position.y - v.y, H.root.position.z - v.z) * tele; H.dist = d; const h = H.hyst = H.lod < 0 ? 1 : H.lod;
      setLod(H, H.i === 0 ? 0 : quality >= 3 ? (d < 22 ? 0 : d < 70 ? 1 : 2) : quality === 2 ? (d < (h ? 7 : 8.5) ? 0 : d < (h < 2 ? 42 : 36) ? 1 : 2) : quality === 1 ? (d < (h < 2 ? 24 : 20) ? 1 : 2) : d < (h < 2 ? 12 : 9) ? 1 : 2);
      H.rider.castShadow = quality >= 2 || H.i === 0 || d < 20; H.hair.castShadow = H.i === 0 ? quality >= 2 : quality >= 3; }
  }

  /** Đặt tư thế con i. x,y,z: điểm giữa bốn chân trên mặt đất (y đã gồm độ cao nhảy h; h chỉ chọn clip nhảy). yaw/pitch theo course.frame. burst 0..1|bool. */
  function setPose(i, p) { const H = horses[i]; Object.assign(H.pose, p); H.seen = false; }
  /** Cho phim: phát clip tự do. weight 0 = trả về cho sim. opts {loop} */
  function play(i, clip, time, weight = 1, opts) { const H = horses[i]; H.film = weight > 0 ? { clip, t: time, w: weight, loop: opts?.loop ?? !/jump|rear|shy/.test(clip) } : null; H.seen = false; }

  function update(dt, t, st) {
    frame++; dt = Math.min(dt || 0, .1); lods(); const W = U.uWind?.value;
    for (const H of horses) {
      const P = H.pose, k = 1 - Math.exp(-dt * 7), tl = P.speed > 2 ? cl((P.vd || 0) / Math.max(6, P.speed) * 1.6, -.5, .5) : 0;
      H.sp = H.first === undefined ? P.speed : P.speed; H.first = 1; H.burst = mix(H.burst, P.burst ? (P.burst === true ? 1 : P.burst) : 0, k); H.push = H.burst; H.turn = mix(H.turn, -tl, k); H.roll = mix(H.roll, tl * .30, k); H.idle += dt * (.75 + .1 * (H.i % 4));
      // pha riêng cho bước chậm; khi vào nước đại thì bám pha của sim
      const L = P.speed < 2.6 ? 1.65 : P.speed < 5.5 ? 2.3 : 3.4; H.ph = fr(H.ph + P.speed * dt / L); if (P.speed > 5.5) { let e = fr(P.stride - H.ph + .5) - .5; H.ph = fr(H.ph + e * (1 - Math.exp(-dt * 8))); }
      if (dt > 0) { const vy = ((P.h || 0) - H.hPrev) / dt; H.hPrev = P.h || 0; if (P.h > .02) { H.vy0 = H.air < .05 ? Math.max(vy, 1) : Math.max(H.vy0, vy); H.vy = vy; } } H.air = P.h > 0 ? sm(.0, .22, P.h) : H.air * Math.exp(-dt * 10); if (H.air < .01) H.air = 0;
      // đèn lắc
      const n = Math.max(1, Math.ceil(dt * 90)), hd = dt / n; for (let s = 0; s < n; s++) { const w0 = 62, dr = 3.2; H.lanV += (-w0 * (H.lan - .10 * sm(4, 15, P.speed)) - dr * H.lanV + 16 * sm(3, 12, P.speed) * Math.sin(P.stride * 6.2832 + 1)) * hd; H.lan += H.lanV * hd; H.lanZV += (-w0 * (H.lanZ + H.roll) - dr * H.lanZV + 7 * sm(3, 12, P.speed) * Math.sin(P.stride * 6.2832 * .5 + 2)) * hd; H.lanZ += H.lanZV * hd; }
      const u = H.un, sp = sm(1.5, 16, P.speed); u.uSpd.value = sp; u.uEmber.value = (P.ember ?? 1) * (.86 + .14 * Math.sin(t * 13 + H.i * 5) * Math.sin(t * 5.1 + H.i)); u.uBreath.value = (P.speed < 2 ? .006 : .004) * Math.sin(t * (P.speed < 2 ? 2.1 : 12) + H.i); u.uP.value.z = mix(u.uP.value.z, .25 + .65 * sm(5, 14, P.speed), dt * .04);
      if (W) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), q = .04; u.uGust.value.set((W.x * c - W.z * s) * q, W.y * q, (W.x * s + W.z * c) * q); }
      H.root.position.set(P.x, P.y, P.z); H.root.rotation.set(P.pitch || 0, P.yaw || 0, H.roll);
      const far = quality >= 2 ? 90 : quality ? 38 : 22; if (dt > 0 && H.i && H.dist > far && (frame + H.i) % 2) continue; solveHorse(H, t);
    }
  }
  const setQuality = (q) => { quality = q; };
  /** Vị trí thế giới của điểm gắn theo tên xương (Head, R_HandL, Lantern, Front_HoofL ...). */
  const point = (i, name, out = new THREE.Vector3()) => { const H = horses[i], b = ix[name] * 3; out.set(H.WP[b], H.WP[b + 1], H.WP[b + 2]); if (name === 'Lantern') out.y -= .15; H.root.updateMatrixWorld(); return out.applyMatrix4(H.root.matrixWorld); };
  const setRider = (i, on) => { horses[i].rider.visible = on; };
  lods(); for (const H of horses) solveHorse(H, 0);
  return { group, update, setQuality, setPose, play, point, setRider, horses, clips: Object.fromEntries(Object.entries(clips).map(([k, c]) => [k, c.dur])), stats: () => ({ tris: horses.reduce((a, H) => a + (H.body.geometry.index.count + H.rider.geometry.index.count + H.hair.geometry.index.count) / 3, 0), lods: horses.map((H) => H.lod).join('') }) };
}
