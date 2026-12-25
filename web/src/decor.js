// Đồ trang trí cho dê: yên gốc của Unity, chăn, áo choàng, dây cương, lông vũ, chuông, khăn, hoa, bím tóc, đèn lồng.
// Vải và dây đai được may trực tiếp trên lưới ngựa gốc (bắn tia lấy bề mặt + trọng số xương); mảnh cứng do models/decor.mjs dựng bằng sculta.
import * as THREE from 'three';
import bytes from '../public/models/decor.glb';
import maskBytes from '../public/models/mask.glb';
import { FIT } from './maskfit.js';

/** Danh mục cho giao diện: [khoá, tên nhóm, tên từng món]. Số thứ tự món = giá trị lưu trong wear. */
import { STYLES, DYES, MANES } from './hair.js';
import { wardrobeItems, tailCut } from './wardrobe.js';
import * as G from './gear/data.js';
import { gearItems } from './gear/build.js';
import { PAT_F, GEAR_F } from './gear/glsl.js';
import { PAINTS, FACES } from './tattoo.js';
import gearBytes from '../public/models/gear.glb';
import { createTailor } from './tailor.js';
import { BREEDS, breedOf } from './breeds.js';
const HAIR_TIER = (i) => (i < 6 ? 0 : i < 14 ? 1 : i < 20 ? 2 : i < 25 ? 3 : i < 28 ? 4 : 5), DYE_TIER = (i) => (i < 6 ? 0 : i < 10 ? 1 : i === 10 ? 4 : i < 18 ? 1 : i < 24 ? 2 : i < 28 ? 3 : 5);
const none = (n, L) => [n, ...L.map((r) => r[0])], tiers = (...L) => [0, ...L.flat().map((r) => (Array.isArray(r) ? r[1] : r))];
/** [khoá, tên nhóm, tên từng món, bậc từng món] */
export const CATALOG = [
  ['breed', 'Giống dê', ['Giống gốc', ...BREEDS.map((b) => b.n)], [0, ...BREEDS.map((b) => b.t)]],
  ['armor', 'Giáp toàn thân', none('Không mặc', G.ARMOR), tiers(G.ARMOR)],
  ['back', 'Trên lưng', none('Để trần', G.BACK), tiers(G.BACK)], ['head', 'Trên đầu', none('Để trần', G.HEAD), tiers(G.HEAD)], ['neck', 'Quanh cổ', none('Để trần', G.NECK), tiers(G.NECK)], ['bridle', 'Dây cương', none('Để trần', G.BRIDLE), tiers(G.BRIDLE)],
  ['top', 'Áo', ['Không', 'Khoác da đen', 'Hoodie màu đội', 'Monogram VB', 'Phao hồng', ...G.TOP.map((r) => r[0])], tiers([1, 0, 2, 2], G.TOP)], ['pants', 'Quần', ['Không', 'Bò xanh', 'Bò đen', 'Bò rách gối', ...G.PANTS.map((r) => r[0])], tiers([0, 0, 1], G.PANTS)],
  ['shoes', 'Giày', ['Không', 'Sneaker trắng', 'Bốt da', 'Đỏ bóng', ...G.SHOES.map((r) => r[0])], tiers([0, 1, 1], G.SHOES)], ['bag', 'Túi xách', ['Không', 'Monogram VB', 'Trần trám đen', 'Da hồng', ...G.BAG.map((r) => r[0])], tiers([2, 2, 1], G.BAG)],
  ['hoof', 'Móng', none('Móng thật', G.HOOF), tiers(G.HOOF)], ['wrap', 'Băng chân', none('Để trần', G.WRAP), tiers(G.WRAP)],
  ['mask', 'Mặt nạ', ['Không đeo', 'Spider-Man', 'Batman', ...G.MASK.map((r) => r[0])], tiers([4, 4], G.MASK)], ['eye', 'Mắt', none('Mắt thật', G.EYE), tiers(G.EYE)],
  ['paint', 'Hình xăm và vẽ thân', none('Không vẽ', PAINTS), tiers(PAINTS)], ['sticker', 'Vẽ và đính đá trên mặt', none('Không', FACES), tiers(FACES)],
  ['lash', 'Mi giả', none('Không', G.LASH), tiers(G.LASH)], ['shadow', 'Phấn mắt', none('Không', G.SHADOW), tiers(G.SHADOW)], ['blush', 'Má hồng', none('Không', G.BLUSH), tiers(G.BLUSH)], ['lip', 'Son môi', none('Không', G.LIP), tiers(G.LIP)],
  ['hair', 'Kiểu tóc (trán, đỉnh đầu)', STYLES, STYLES.map((_, i) => HAIR_TIER(i))], ['dye', 'Màu tóc', DYES, DYES.map((_, i) => DYE_TIER(i))], ['mane', 'Kiểu bờm (dọc cổ)', MANES, MANES.map((_, i) => HAIR_TIER(i))], ['mdye', 'Màu bờm và đuôi', DYES, DYES.map((_, i) => DYE_TIER(i))]];
const find = (k, name) => { const i = CATALOG.find((c) => c[0] === k)[2].indexOf(name); if (i < 0) console.warn('thiếu món', k, name); return Math.max(0, i); };
/** Bộ sẵn: [tên, bậc, {nhóm: số món}] */
export const SETS = G.SETS.map(([n, t, o]) => [n, t, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, find(k, v)]))]);
/** 12 con dê đua: mỗi con một cá tính, có con chột, có con mặc giáp */
const LOOKS = [{ breed: 'Dê Bách Thảo', back: 4, bridle: 1, neck: 5 }, { breed: 'Dê Nera Verzasca', set: 'Chột lang thang' }, { breed: 'Dê một sừng trắng', bridle: 11, neck: 9, mane: 26, hair: 29 }, { breed: 'Dê Boer', set: 'Hiệp sĩ toàn giáp' }, { breed: 'Dê vàng Guernsey', head: 18, neck: 3, bridle: 15 }, { breed: 'Dê sừng xoắn Markhor', back: 5, bridle: 13, neck: 30, wrap: 1 }, { breed: 'Dê băng', mane: 17, hair: 4, neck: 42 }, { breed: 'Dê núi Alps (Ibex)', set: 'Độc nhãn cướp biển' }, { breed: 'Dê Rove', neck: 1, hair: 5, dye: 3, mask: 2 }, { breed: 'Dê Cỏ', set: 'Tướng quân Đại Việt' }, { breed: 'Dê cổ đen Valais', bridle: 19, neck: 1 }, { breed: 'Dê lửa địa ngục', mane: 1, hair: 3, neck: 33 }];
/** Bộ đồ có sẵn của con i, màu lấy theo màu đội. Món không có trong bảng thì để trống. */
export const wearDefault = (i, s) => { const L = LOOKS[i % 12], S = L.set ? SETS.find((x) => x[0] === L.set)[2] : L, o = Object.fromEntries(CATALOG.map(([k]) => [k, S[k] || 0])); o.breed = BREEDS.findIndex((b) => b.n.split(' · ')[0] === L.breed) + 1; if (S.mane === undefined) o.mane = 13; if (S.hair === undefined) o.hair = 11; return { ...o, mdye: S.mdye ?? o.dye, ink: 0, skin: 0, ht: 1, hm: 1, tt: 1, tm: 1, nt: 1, nm: 1, a: s.a, b: s.b, c: s.c }; };

const M = { cloth: 0, leather: 1, fleece: 2, steel: 3, brass: 4, silk: 5, feather: 6, petal: 7, leaf: 8, glass: 9, strap: 10, petal2: 11, hair: 12, spider: 13, bat: 14, lash: 15, lashP: 16, sole: 17, sneaker: 18, boot: 19, patent: 20, denim: 21, denimK: 22, leatherK: 23, hoodie: 24, mono: 25, puffer: 26, quilt: 27, pinkbag: 28, rib: 29 };
export const DECOR_V = `
 uniform float uTime, uSpd; uniform vec3 uSway, uGust; attribute vec4 aT, aV; varying vec4 vTa, vTb;
 // aC.b: độ mềm (0 dính thân, 1 đầu tự do), aC.a: pha riêng. Vật treo lắc theo con lắc tính ở CPU, vải thêm sóng gió.
 vec3 decorMove( vec3 q ) { float f = aC.b; if ( f < .004 ) return vec3( 0. ); float id = floor( aC.g * 255. + .5 ), cl = id < .5 || id == 5. || id == 6. || id == 12. ? 1. : 0., ph = aC.a * 6.28; vec3 s = uSway * ( .8 + .4 * aC.a ); float l = f * .5;
  vec3 o = vec3( s.x, 0., s.z ) * l; o.y = -l * .5 * dot( s.xz, s.xz ) + abs( s.y ) * l * .3;
  float w = uTime * ( 7. + 9. * uSpd ); o += cl * f * vec3( sin( w + q.z * 9. + q.y * 7. + ph ) * ( .022 + .035 * uSpd ), sin( w * .8 + q.z * 8. + ph ) * ( .010 + .020 * uSpd ), sin( w * .7 + q.y * 9. + ph ) * .015 - uSpd * .10 * f ) + cl * f * uGust * .35; return o; }`;
export const DECOR_F = `
 #define FIT_S0 ${FIT.s0.toFixed(3)}
 #define FIT_S1 ${FIT.s1.toFixed(3)}
 uniform vec3 uA, uB, uCc, uRoot, uTip; uniform vec2 uKind; uniform sampler2D uNum; float gKill = 0.;

#ifndef SF
#define SF
 float sf( float x ) { return sin( x ) * smoothstep( 2.4, .9, fwidth( x ) ); }   // sóng mịn quá cỡ điểm ảnh thì tắt dần, khỏi nổi vân nhiễu
#endif
 float ln( float d, float w ) { float e = max( fwidth( d ), 1e-5 ); return 1. - smoothstep( w - e, w + e, abs( d ) ); }
 // khoảng cách gần đúng tới con dơi (x ngang, y lên), rộng 2 đơn vị
 float batShape( vec2 q ) { q.x = abs( q.x ); float d = ( length( q / vec2( 1., .56 ) ) - 1. ) * .56; d = max( d, .30 - length( ( q - vec2( .46, -.56 ) ) / vec2( 1.15, 1. ) ) ); d = max( d, .24 - length( q - vec2( .0, -.70 ) ) ); d = max( d, .27 - length( ( q - vec2( .40, .58 ) ) / vec2( 1., .9 ) ) ); float ear = max( abs( q.x - .085 ) * 2.2 + ( q.y - .48 ), -q.y ); return min( d, ear ); }
 float st( float x ) { return smoothstep( -.004, .004, x ); }
 float star( vec2 p, float r ) { float a = atan( p.x, p.y ), n = 6.28318 / 5.; a = mod( a + n * .5, n ) - n * .5; vec2 q = length( p ) * vec2( cos( a ), abs( sin( a ) ) ); return smoothstep( .003, -.003, dot( q - vec2( r, 0. ), normalize( vec2( .588, .95 ) ) ) ); }
 float motif( float k, float x, float y ) {
  if ( k == 1. ) return st( sin( x * 34. ) * .08 ); if ( k == 2. ) return st( .030 - abs( mod( y + abs( mod( x, .3 ) - .15 ), .16 ) - .08 ) ); if ( k == 3. ) { vec2 g = vec2( x, y ) / .24; g.x += .5 * mod( floor( g.y ), 2. ); return star( ( fract( g ) - .5 ) * .24, .062 ); }
  if ( k == 4. ) return st( sin( ( x + y ) * 26. ) * .08 ); if ( k == 5. ) return st( sin( y * 40. ) * .08 ); if ( k == 6. ) return st( sin( x * 30. ) * sin( y * 30. ) * .08 ); if ( k == 7. ) { vec2 g = vec2( x, y ) / .12; g.x += .5 * mod( floor( g.y ), 2. ); return st( .030 - length( fract( g ) - .5 ) * .12 ); }
  if ( k == 9. ) { vec2 g = abs( fract( vec2( x, y ) / .26 ) - .5 ) * .26; return max( st( .014 - g.x ) * st( .06 - g.y ), st( .014 - g.y ) * st( .06 - g.x ) ); } if ( k == 10. || k == 11. ) { vec2 g = abs( fract( vec2( x / .17, y / .24 ) ) - .5 ); return st( ( .36 - g.x - g.y ) * .1 ); } return 0.; }
 varying vec4 vTa, vTb;` + PAT_F;
// Không discard giữa chừng: bước sau còn lấy đạo hàm (dFdx) của độ gồ, điểm bị bỏ sớm sẽ trả số rác trên GPU thật và hoá viền đen. Đánh dấu gKill rồi bỏ ở cuối shader.
export const DECOR_MAIN = `
 vec3 p = vR; float id = floor( vC.g * 255. + .5 ); vec4 uvq = vRg; gAO = vC.r; vec3 col = vec3( .5 ); float rough = .6, metal = 0., hgt = 0., shine = 0.; vec3 emi = vec3( 0. ); vec4 n1 = tri( p, 2.3 ), n2 = tri( p + .2, 9. ), n3 = tri( p, 38. );
 if ( id < .5 ) { // vải: u dọc thân, v từ sống lưng xuống, w cách mép, k: 0 chăn, 1 áo choàng
  float x = uvq.x, y = abs( uvq.y ), e = uvq.z, big = uvq.w; float hem = 0.;
  float m = motif( uKind.x, x + .02, y ); col = mix( uA, uB, m * ( big > .5 ? 1. : .0 ) ); float tr = e - hem; col = mix( col, uB, st( .034 - tr ) ); if ( big > .5 ) { float g = st( .010 - abs( tr - .042 ) ); col = mix( col, vec3( .80, .52, .20 ), g ); metal = g; rough = mix( .7, .35, g ); }
  if ( big < .5 ) { vec2 q = vec2( ( x - .05 ) * sign( uvq.y ) * -1. / .30 + .5, ( y - .22 ) / .24 ); if ( q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ) { float nm = texture2D( uNum, ( q + vec2( mod( uKind.y, 4. ), floor( uKind.y / 4. ) ) ) / vec2( 4., 3. ) ).r; col = mix( col, uB, nm ); } }
  float wv = sf( x * 900. ) * sf( y * 900. ); hgt = n3.g * .0006 + wv * .00015 + ( n1.r - .5 ) * .004 * big; rough = max( rough, .7 - .2 * big ) * ( 1. - metal ) + rough * metal; col *= ( .86 + .24 * n2.r ); shine = .8; if ( ! gl_FrontFacing ) col *= .45; }
 else if ( id == 1. ) { col = vec3( .080, .036, .016 ) * ( .7 + .6 * n2.r ); rough = .34 + .2 * n1.r; hgt = n3.r * .0008; }
 else if ( id == 2. ) { col = mix( vec3( .60, .57, .50 ), uA, .10 ) * ( .7 + .5 * n3.g ); rough = 1.; hgt = n3.g * .004; }
 else if ( id == 3. ) { col = vec3( .62, .61, .60 ); metal = 1.; rough = .24; }
 else if ( id == 4. ) { col = vec3( .80, .53, .22 ) * ( .6 + .5 * n1.r ); metal = 1.; rough = .26 + .22 * n2.r; }
 else if ( id == 5. ) { float e = min( uvq.y, 1. - uvq.y ); col = mix( uCc, uB, step( e, .10 ) * step( .01, e ) ) * ( .85 + .25 * n2.r ); rough = .42; shine = 1.; hgt = ( n1.r - .5 ) * .004; if ( uvq.w > .5 && uvq.x > .93 && fract( uvq.y * 13. ) < .35 ) gKill = 1.; }
 else if ( id == 6. ) { float a = abs( uvq.y - .5 ) * 2.; float wd = sin( 3.1416 * pow( clamp( uvq.x, 0., 1. ), .6 ) ) * .9 + .06, barb = .16 * texture2D( uNoise, vec2( uvq.x * 2.2 - a * .16, uvq.w * .37 ) ).g; if ( a > wd - barb ) gKill = 1.; col = mix( uA, uB, smoothstep( .55, .8, uvq.x + a * .1 ) ) * ( .75 + .35 * sin( ( uvq.x * 60. - a * 7. ) * 3. ) * .4 + .2 ); col = mix( col, vec3( .7, .65, .55 ), smoothstep( .10, .04, a ) * .7 ); rough = .8; shine = 1.2; }
 else if ( id == 7. || id == 11. ) { col = mix( vec3( .82, .78, .74 ), uCc, id == 7. ? .85 : .35 ) * ( .8 + .3 * n2.r ); rough = .6; shine = .6; }
 else if ( id == 8. ) { col = vec3( .055, .13, .035 ) * ( .7 + .6 * n2.r ); rough = .5; }
 else if ( id == 9. ) { float fz = pow( clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. ), 1.6 ), fl = texture2D( uNoise, vec2( atan( p.x, p.z ) * .32, p.y * .3 - uTime * .55 ) ).r; float core = smoothstep( .45, 1.1, fl * .5 + fz * .85 ); emi = mix( vec3( 1., .13, .01 ), vec3( 1., .36, .06 ), core ) * ( .8 + 3.4 * core * core ) * uEmber; col = vec3( .02, .012, .008 ); rough = .08; }
 else if ( id == 10. ) { float e = min( uvq.y, 1. - uvq.y ); col = vec3( .060, .026, .012 ) * ( .7 + .6 * n2.r ); rough = .38; hgt = smoothstep( 0., .12, e ) * .0012 + n3.r * .0003; float sti = step( abs( e - .16 ), .035 ) * step( .5, fract( uvq.x * 90. ) ); col = mix( col, vec3( .42, .33, .22 ), sti * .7 ); }
 else if ( id == 13. || id == 14. ) { // mũ trùm: uvq = ( dọc sống mũi, vòng quanh từ đỉnh, lệch so với mắt theo hai chiều ); x < -.5 là tai
  float s = uvq.x, a = uvq.y, weave = sf( p.x * 1900. ) * sf( p.y * 1900. + p.z * 700. ); bool ear = s < -.5; vec2 e = uvq.zw;
  if ( id == 13. ) { col = vec3( .46, .008, .012 ) * ( .9 + .2 * n2.r );
   vec2 c = vec2( a, s - .10 ); float d = length( c ), an = atan( c.x, c.y ), k = an / .392699, sag = sin( fract( k ) * 3.14159 );
   float spoke = ( fract( k + .5 ) - .5 ) * .392699 * d, q = d + .010 * sag, ring = ( fract( q / .042 ) - .5 ) * .042; float web = max( ln( spoke, .0017 ), ln( abs( ring ) - .021, .0015 ) );
   if ( ear ) web = max( ln( ( fract( a * 8. ) - .5 ) / 8., .006 ), ln( ( fract( p.y / .035 ) - .5 ) * .035, .0016 ) );
   col = mix( col, vec3( .012, .006, .008 ), web * .95 ); hgt = web * .0016 + weave * .0001; rough = .5; shine = .9;
   if ( ! ear ) { // tròng trắng hình giọt nước, viền đen dày, chếch xuống sống mũi
    vec2 r = mat2( .82, .57, -.57, .82 ) * vec2( e.x, e.y ); float sd = length( r / vec2( .066, .040 * ( 1. - .45 * clamp( r.x / .066, -1., 1. ) ) ) ) - 1.;
    float rim = 1. - smoothstep( .36, .40, sd ), lens = 1. - smoothstep( -.02, .02, sd ); col = mix( col, vec3( .006 ), rim ); vec3 lc = vec3( .78, .80, .84 ) * ( .86 + .14 * ( sf( r.x * 1100. ) * sf( r.y * 1100. ) * .5 + .5 ) ); col = mix( col, lc, lens ); rough = mix( rough, .22, lens ); hgt = mix( hgt, .003, rim - lens ); } }
  else { col = vec3( .016, .018, .026 ) * ( .8 + .5 * n2.r ); rough = .42 + .2 * n1.r; hgt = n3.r * .0005 + weave * .0001; shine = 1.3;
   if ( ! ear ) { vec2 r = mat2( .87, -.50, .50, .87 ) * vec2( e.x, e.y ); float sd = length( r / vec2( .036, .021 * ( 1. - .5 * abs( r.x / .036 ) ) + .002 ) ) - 1.; if ( sd < 0. ) gKill = 1.; float rim = 1. - smoothstep( .30, .40, sd ); col = mix( col, vec3( .75, .76, .80 ) * step( sd, .42 ), rim * step( .0, sd ) );
    vec2 b = vec2( a, .045 - s ); float oval = length( b / vec2( .070, .046 ) ) - 1.; float y = 1. - smoothstep( -.03, .03, oval ); col = mix( col, vec3( .93, .66, .02 ), y ); float bat = 1. - smoothstep( -.03, .03, batShape( b / .060 ) ); col = mix( col, vec3( .006 ), bat * y ); col = mix( col, vec3( .006 ), ln( oval, .09 ) ); hgt = mix( hgt, .0022, y ); rough = mix( rough, .35, y ); } }
  float edge = ear ? 0. : max( 1. - smoothstep( 0., .012, s - FIT_S0 ), 1. - smoothstep( 0., .016, FIT_S1 - s ) ); col = mix( col, vec3( .008 ), edge ); hgt += edge * .0015; }
 ${GEAR_F}
 else if ( id > 14.5 ) { float tw = sf( ( p.y + p.z * .6 ) * 1100. ), gr = n2.r; shine = .8;
  if ( id == 15. ) { col = vec3( .006 ); rough = .35; }
  else if ( id == 16. ) { col = mix( vec3( .02, .002, .01 ), vec3( .80, .10, .40 ), clamp( uvq.x * 1.2, 0., 1. ) ); rough = .4; }
  else if ( id == 17. ) { col = vec3( .82, .80, .74 ) * ( .9 + .15 * gr ); rough = .7; hgt = step( .5, fract( p.y * 180. ) ) * .0006; }
  else if ( id == 18. ) { col = vec3( .72, .74, .78 ) * ( .9 + .15 * gr ); float st_ = 1. - smoothstep( .006, .009, abs( p.y - .075 + .03 * sin( p.z * 22. ) ) ); col = mix( col, uA, st_ ); float lace = step( .045, p.y ) * step( .5, fract( p.y * 42. ) ) * step( .75, fract( atan( p.x - sign( p.x ) * .2, p.z ) * 2. ) ); col *= 1. - .25 * lace; rough = .55; hgt = n3.g * .0005; }
  else if ( id == 19. ) { col = vec3( .12, .045, .014 ) * ( .7 + .6 * n1.r ); rough = .38; hgt = n3.r * .0008 + .002 * ( 1. - smoothstep( .002, .006, abs( fract( p.y * 9. ) - .5 ) * .11 ) ); shine = 1.2; }
  else if ( id == 20. ) { col = vec3( .42, .004, .02 ); rough = .09; shine = 1.6; }
  else if ( id == 21. || id == 22. ) { vec3 base = id == 21. ? vec3( .040, .072, .135 ) : vec3( .012, .012, .016 ); float fade = smoothstep( .45, .8, n1.r ) * smoothstep( .2, .75, p.y ); col = base * ( .8 + .45 * gr ) * ( 1. + .12 * tw ); col = mix( col, id == 21. ? vec3( .17, .225, .30 ) : base * 2.6 + .015, fade * .75 ); // đường may ngoài, mép cuộn chỉ đôi, túi sau và chỗ rách gối
   float sd = abs( uvq.x ), run = p.y * 150., ed = uvq.y; vec2 k = vec2( ( p.z + .74 ) + ( p.y - 1.30 ) * .12, p.y - 1.29 ); float side = smoothstep( .45, .6, uvq.w ), pk = max( abs( k.x ) - .080, max( k.y - .085, -k.y - .075 - .030 * ( 1. - abs( k.x ) / .080 ) ) ); if ( side < .01 ) pk = 1.;
   float stc = max( max( ln( sd - .008, .0014 ), ln( sd + .002, .0012 ) * .0 ) * step( .5, fract( run ) ), max( ln( ed - .016, .0013 ), ln( ed - .023, .0013 ) ) * step( .5, fract( ( p.x + p.z ) * 150. ) ) ); stc = max( stc, max( ln( pk + .006, .0013 ), ln( pk + .013, .0013 ) ) * step( .5, fract( ( k.x + k.y ) * 150. ) ) );
   col *= 1. - .35 * ln( sd, .002 ) - .30 * ln( pk, .002 ); col = mix( col, vec3( .62, .34, .07 ), stc * .85 ); hgt = tw * .00022 + stc * .0007 + .0016 * smoothstep( .002, -.002, pk ) + .0012 * smoothstep( .003, -.003, sd - .008 );
   if ( uvq.z > .5 ) { float rp = length( vec2( ( p.y - .72 ) * 1.5, p.z + .86 ) ) - .075 + ( n3.r - .5 ) * .05; float rip = smoothstep( .012, -.012, rp ), th_ = step( .45, fract( p.y * 120. + n2.r ) ); col = mix( col, mix( vec3( .52, .54, .58 ), base * .35, th_ ), rip ); hgt += rip * th_ * .001; }
   rough = .88; shine = .4; }
  else if ( id == 23. ) { col = vec3( .012, .011, .013 ) * ( .8 + .5 * gr ); rough = .34 + .18 * n1.r; hgt = n3.r * .0006; shine = .35; float zp = step( .6, p.z ) * step( uvq.x, 8. ), zx = abs( p.x ); col = mix( col, vec3( .62 ) * step( .4, fract( p.y * 95. ) ), zp * step( zx, .006 ) ); col *= 1. - .35 * ln( abs( uvq.x ), .002 ) - .35 * zp * ln( zx - .012, .0016 ); }
  else if ( id == 24. ) { col = uA * ( .75 + .35 * gr ); rough = .92; hgt = n3.g * .001 + ( n1.r - .5 ) * .004; float st_ = 1. - smoothstep( .016, .02, abs( p.y - 1.30 ) ); col = mix( col, uB, st_ * step( .05, uvq.y ) * step( uvq.x, 8. ) ); col *= 1. - .3 * ln( abs( uvq.x ), .002 ); }
  else if ( id == 29. ) { float rb = sf( ( p.x * 1.0 + p.z ) * 420. ); col = uB * ( .75 + .25 * gr ) * ( .86 + .14 * rb ); rough = .92; hgt = rb * .0007; }
  else if ( id == 25. ) { vec2 g = vec2( p.z + abs( p.x ), p.y ) / .085; g.x += .5 * mod( floor( g.y ), 2. ); vec2 f = fract( g ) - .5; float dia = 1. - smoothstep( .30, .34, abs( f.x ) + abs( f.y ) ), hole = 1. - smoothstep( .14, .18, abs( f.x ) + abs( f.y ) ); vec2 cell = mod( floor( g ), 2. ); float mark = cell.x < .5 ? dia - hole : ( 1. - smoothstep( .05, .07, abs( abs( f.x ) - .5 * ( f.y + .26 ) * .62 ) ) ) * step( abs( f.y ), .26 ); col = vec3( .075, .032, .012 ) * ( .85 + .3 * gr ); col = mix( col, vec3( .62, .40, .11 ), clamp( mark, 0., 1. ) ); rough = .45; hgt = n3.r * .0005; shine = .3; }
  else if ( id == 26. ) { col = vec3( .80, .12, .32 ) * ( .9 + .15 * gr ); rough = .32; hgt = .006 * sin( p.z * 45. ) * sin( p.z * 45. ); shine = .4; }
  else { vec2 g = vec2( p.z + p.y, p.z - p.y ) / .055; vec2 f = abs( fract( g ) - .5 ); float line = smoothstep( .40, .50, max( f.x, f.y ) ); col = ( id == 27. ? vec3( .010, .009, .011 ) : vec3( .72, .18, .34 ) ) * ( 1. - .35 * line ); rough = .28; hgt = -line * .004; shine = .4; } }
 else if ( id == 12. ) { float s1 = texture2D( uNoise, vec2( uvq.x * .06 + uvq.y * .9, uvq.x * .35 - uvq.y * 1.4 ) ).g, s2 = texture2D( uNoise, vec2( uvq.y * .35 + uvq.x * .1, uvq.x * .05 ) ).g; col = mix( uRoot, uTip, clamp( uvq.z + ( s2 - .5 ) * .4, 0., 1. ) ) * ( .45 + .5 * s1 + .4 * s2 ); hgt = s1 * .0012; rough = .6; shine = 1.2; }
 if ( metal < .5 && id != 9. ) { col *= mix( .6, 1., smoothstep( .1, .7, gAO ) ) * ( 1. - .35 * uWet ); rough = mix( rough, rough * .6, uWet * .7 ); }
 gS = vec4( .05 * shine, 24., .30 * shine, 7. ); gRim = id == 0. || id == 5. || id == 6. ? .55 : .12; diffuseColor.rgb = col; float gRough = rough, gHgt = hgt, gMetal = metal; vec3 gEmi = emi;`;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => Math.hypot(...a), nor = (a) => { const l = len(a) || 1; return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** Thứ tự lớp từ da ra ngoài: [món, bề dày đang nằm dưới, cờ]. Lớp ngoài luôn nới thêm đúng bề dày lớp trong nên không chồng lên nhau. */
const row = (k, w) => { const v = w[k] || 0, T = { back: [G.BACK, 1], head: [G.HEAD, 1], neck: [G.NECK, 1], top: [G.TOP, 5], eye: [G.EYE, 1], bridle: [G.BRIDLE, 1], shoes: [G.SHOES, 4] }[k]; return v ? T[0][v - T[1]]?.[2] : null; };
/** áo choàng, chăn phủ kín thân thì không mặc chung với giáp */
const covers = (b) => b && (b.t === 'cape' || b.t === 'blanket' || (b.t === 'old' && (b.n === 2 || b.n === 3)));
/** Sừng và cánh sẵn có của giống: chỉ hiện khi chỗ đó chưa đeo món nào. */
const HORN = Object.fromEntries(G.HEAD.map((r, i) => [r[0], i + 1])), WING = Object.fromEntries(G.BACK.map((r, i) => [r[0], i + 1]));
export function full(w) { const b = breedOf(w); if (!b || (!b.horn && !b.wing)) return w; const o = { ...w }; if (b.horn && !w.head && !(w.armor && row('head', { head: HORN[b.horn] })?.z)) { o.head = HORN[b.horn]; o.hc = b.hc; } if (b.wing && !w.back) o.back = WING[b.wing]; return o; }
export const hidden = (w) => { const h = []; if (w.armor) { if (w.top) h.push('top'); if (w.pants) h.push('pants'); if (covers(row('back', w))) h.push('back'); h.push('mane', ...(w.hair ? ['hair'] : [])); } if (w.shoes && w.hoof) h.push('hoof'); if (w.mask && !w.armor) h.push('hair'); return h; };
export function layers(w0) { const w = full(w0), br = breedOf(w);
  const A = w.armor, back = row('back', w), top = A ? 0 : w.top, pants = A ? 0 : w.pants, tr = row('top', { top }), thick = top === 4 || tr?.puff || tr?.m === 'fur' ? .040 : top ? .027 : 0, body = A ? .042 : thick, hood = w.mask || A ? .013 : 0, L = [], put = (k, o = 0, opt = {}) => { if (w[k]) L.push([k + w[k], o, opt]); };
  if (pants) put('pants'); if (pants && !top) L.push(['belt1', 0, {}]); if (top) put('top'); if (A) put('armor', 0, { noChan: !!w.mask, shin: w.wrap ? 0 : row('shoes', w)?.s === 2 || w.shoes === 2 ? .40 : .235 }); put('mask'); put('shoes', 0, pants || top ? { low: true } : {});
  if (back && !(A && covers(back))) put('back', Math.max(body, covers(back) && pants ? .020 : 0), w.back !== w0.back || w.solo ? { bare: 1 } : {}); put('neck', row('neck', w)?.hi ? (A ? .038 : 0) : A ? .040 : top ? .034 : 0);
  if (w.bridle) put('bridle', hood && .021, A ? { rein: .028 } : {}); put('eye', hood ? .012 : 0); put('lash', hood ? .010 : 0); put('head', hood + (w.bridle ? (hood ? .015 : .008) : 0), { ...(w.hc ? { hc: w.hc } : {}), ...(w.solo ? { solo: 1 } : {}) }); if (br?.feath !== undefined && !w.shoes && !(w.pants && !A)) L.push(['feath1', w.wrap ? .010 : 0, { fc: br.feath }]); put('bag', body, { ...(back ? { rear: true } : {}), ...(w.solo ? { solo: 1 } : {}) });
  if (w.gp && !w.solo) { const hz = w.head ? row('head', w) : null; L.unshift(['goat1', 0, hz && (hz.t === 'horn' && hz.p !== 'bow' && hz.p !== 'halo' || w.head !== w0.head) ? { ...w.gp, h: 0 } : w.gp]); }
  return L.filter(([k]) => k !== 'eye' + w.eye || row('eye', w)?.patch); }
/** Luật cho tóc và bờm: không mọc dưới mũ trùm, không đè lên yên và chăn, ép xuống dưới mũ, chừa chỗ cho sừng, nằm trên cổ áo và vòng cổ. */
export function hairFit(w0) { const w = full(w0), b = row('back', w), h = w.head ? row('head', w) : null, nk = row('neck', w), wall = !b ? 0 : b.t === 'cape' || (b.t === 'old' && b.n === 3) ? .635 : b.t === 'part' ? .24 : .49;
  const f = { hood: w.mask ? 1 : 0, wall, hat: h?.t === 'hat' && h.hat > .05 ? h.hat * 1.28 : 0, gap: !h ? 0 : h.t === 'plume' ? .034 : h.t === 'horn' ? h.gap ?? .030 : h.t === 'goggles' ? .02 : 0, gz: h?.t === 'plume' ? 1.33 : h?.z ?? 1.262, col: w.top ? .036 : nk && !nk.hi ? .026 : 0, hi: nk?.hi ? .022 : 0, noTop: w.mask || w.armor ? 1 : 0, noMane: w.armor ? 1 : 0 }; f.key = Object.values(f).join(); return f; }

export async function createDecor(ctx, { S, skull, bones, ix, sphere, P, I, skin }) {
  const sew = createTailor(skin);
  const glb = await ctx.loadGLB(bytes), parts = {}; glb.scene.traverse((o) => { if (o.isMesh) { const [n, m] = (o.userData.name || o.name).split(':'); (parts[n] ??= []).push({ m: M[m], P: o.geometry.attributes.position.array, N: o.geometry.attributes.normal.array, I: o.geometry.index.array }); } });
  const masks = {}; (await ctx.loadGLB(maskBytes)).scene.traverse((o) => { if (o.isMesh) { const [n, m] = (o.userData.name || o.name).split('__'); (masks[m] ??= []).push({ ear: n.startsWith('ear'), P: o.geometry.attributes.position.array, N: o.geometry.attributes.normal.array, I: o.geometry.index.array }); } });
  const empty = new THREE.BufferGeometry(), items = new Map(), cache = new Map();
  /** Bộ gom đỉnh */
  const Mesh = () => ({ p: [], n: [], c: [], r: [], j: [], w: [], i: [], T: [], V: [], N: [], a: [0, 0, 0, 0], t: [0, 0, 0, 0, 0, 0, 0, 0], o: 0, v(p, n, mat, wt, { ao = 1, flex = 0, ph = 0, uv = [0, 0, 0, 0] } = {}) { this.p.push(...p); this.n.push(...n); this.c.push(ao * 255, mat, cl(flex, 0, 1) * 255, ph * 255); this.r.push(...uv); const t = this.t; this.T.push(t[0], t[1], t[2], t[3]); this.V.push(t[4], t[5], t[6], t[7]); this.N.push(...this.a); this.j.push(...wt.j); this.w.push(...wt.w); return this.p.length / 3 - 1; }, q(a, b, c, d) { this.i.push(a, b, c, a, c, d); } });
  const one = (name) => ({ j: [ix[name], 0, 0, 0], w: [1, 0, 0, 0] });
  /** đặt mảnh cứng: gốc o, trục y -> up, trục z -> fwd; hang > 0: treo, mềm dần theo độ dài */
  const put = (g, name, o, up, wt, { s = 1, fwd = [0, 0, 1], hang = 0, ph = 0, map } = {}) => { const y = nor(up), x = nor(cross(y, fwd)), z = cross(x, y), T = (v) => [0, 1, 2].map((k) => (x[k] * v[0] + y[k] * v[1] + z[k] * v[2])); for (const q of parts[name]) { const b = g.p.length / 3; for (let i = 0; i < q.P.length; i += 3) { const l = [q.P[i] * s, q.P[i + 1] * s, q.P[i + 2] * s], n = T([q.N[i], q.N[i + 1], q.N[i + 2]]); g.v(add(o, T(l)), n, map ?? q.m, wt, { flex: hang ? Math.max(0, -l[1] + hang - 1) * 2 : 0, ph, uv: [.5, .5, 0, 0] }); } for (const i of q.I) g.i.push(i + b); } };
  /** dây đai qua các điểm {p,n,j,w}: mặt cắt hộp dẹt, bo theo da */
  const ribbon = (g, H, width, th, mat, { closed = false, flex, lift = .002, ph = 0, uvw = 0, twist } = {}) => { const n = H.length; let L = 0; const base = g.p.length / 3; for (let i = 0; i < n + (closed ? 1 : 0); i++) { const h = H[i % n], a = H[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = H[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = nor(sub(b.p, a.p)), nn = nor(add(h.n, t, -(h.n[0] * t[0] + h.n[1] * t[1] + h.n[2] * t[2]))), s = nor(cross(t, nn)); if (i) L += len(sub(h.p, H[(i - 1) % n].p)); const f = flex ? flex(i / n) : 0, w = width * (twist ? twist(i / n) : 1), o = add(h.p, nn, lift + th), u = uvw ? i / (n - 1) : L; for (const [e, k, nr] of [[-1, 0, nn], [1, 0, nn], [-1, -th - .004, s.map((x) => -x)], [1, -th - .004, s]]) g.v(add(add(o, s, e * w / 2), nn, k), nor(add(nr, nn, .3)), mat, h, { flex: f, ph, ao: k ? .5 : 1, uv: [u, e < 0 ? .0 : 1., 0, uvw] }); if (i) { const c = base + i * 4, d = c - 4; g.q(d, d + 1, c + 1, c); g.q(d + 2, d, c, c + 2); g.q(d + 1, d + 3, c + 3, c + 1); } } };
  /** vòng quanh thân/cổ/đầu trong mặt phẳng (u, v) tâm c; căng dây qua chỗ lõm */
  const loop = (c, u, v, n = 32, { from = 0, to = 6.28318, smooth = 4, far = false } = {}) => { const full = to - from > 6.2, R = []; for (let i = 0; i < n; i++) { const a = from + (to - from) * i / (full ? n : n - 1), d = add(u.map((x) => x * Math.cos(a)), v, Math.sin(a)), h = S.ray(c, d, far, .6) || { t: .1, n: d, j: [0, 0, 0, 0], w: [1, 0, 0, 0] }; R.push({ d, r: h.t, h }); } for (let k = 0; k < smooth; k++) { const o = R.map((x) => x.r); R.forEach((x, i) => { if (!full && (i === 0 || i === n - 1)) return; x.r = Math.max(x.r, (o[(i + n - 1) % n] + o[(i + 1) % n]) / 2); }); } return R.map((x) => ({ p: add(c, x.d, x.r), n: nor(add(x.d, x.h.n, .35)), j: x.h.j, w: x.h.w, d: x.d })); };
  /** đường dây một bên thân: danh sách (z, y), chiếu lên da từ phía ngoài */
  const side = (sg, L, n = 10) => { const o = []; for (let i = 0; i < n; i++) { const f = i / (n - 1) * (L.length - 1), k = Math.min(L.length - 2, f | 0), z = mix(L[k][0], L[k + 1][0], f - k), y = mix(L[k][1], L[k + 1][1], f - k), h = S.ray([sg * 1.2, y, z], [-sg, 0, 0]); if (h) o.push(h); } return o; };
  /** độ dài cung từ sống lưng xuống tới điểm p trên thân, có dấu trái phải */
  const arcs = new Map(), arc = (p) => { const k = Math.round(p[2] / .06), a = Math.atan2(Math.abs(p[0]), p[1] - 1.36); if (!arcs.has(k)) { const L = [0]; let q = null; for (let i = 0; i <= 24; i++) { const an = i / 24 * 2.6, h = S.ray([0, 1.36, k * .06], [Math.sin(an) + 1e-4, Math.cos(an), 0], true, .7), v = h ? h.p : q; if (i) L.push(L[i - 1] + (v && q ? len(sub(v, q)) : .04)); q = v; } arcs.set(k, L); } const L = arcs.get(k), f = Math.min(23.99, a / 2.6 * 24), i = f | 0; return (p[0] < 0 ? -1 : 1) * mix(L[i], L[i + 1], f - i); };
  const girth = (g, z, w, mat = M.strap, lift = .004) => ribbon(g, loop([0, 1.32, z], [0, 1, 0], [1, 0, 0], 36), w, .005, mat, { closed: true, lift });

  // ---------- từng món
  /** mũ trùm: vỏ đã đo sẵn theo đầu ngựa (models/mask.mjs), ở đây chỉ gán xương và toạ độ để vẽ hoạ tiết */
  const mask = (g, kind, id = M[kind], noEar = false) => { const CA = Math.cos(-.395), SA = Math.sin(-.395), [es, ea] = FIT.eye; for (const q of masks[kind]) { if (q.ear && (noEar || kind !== 'bat')) continue; const b = g.p.length / 3; for (let i = 0; i < q.P.length; i += 3) { const p = [q.P[i], -q.P[i + 2], q.P[i + 1]], dy = p[1] - 2.06, dz = p[2] - 1.30, s = dz * CA + dy * SA, u = -dz * SA + dy * CA, a = Math.abs(Math.atan2(p[0], u - (-.012 - .05 * Math.max(0, (s - .15) / .2)))) * .095; g.v(p, [q.N[i], -q.N[i + 2], q.N[i + 1]], id, S.near(p), { uv: q.ear ? [-1, p[0] * 6, 1, 1] : [s, a, s - es, a - ea] }); } for (const i of q.I) g.i.push(i + b); } };
  const B = {
    mask1(g) { mask(g, 'spider'); }, mask2(g) { mask(g, 'bat'); },
    back1(g, { lift = 0, map } = {}) { const sp = S.ray([0, 2.6, .10], [0, -1, 0]).p[1], dy = sp - 1.615, dz = .13; for (const q of parts.saddle) { const id = map ? map(q.m) : q.m, b = g.p.length / 3; for (let i = 0; i < q.P.length; i += 3) { const p = [q.P[i] - .0105, q.P[i + 1] + dy + lift + (q.m === M.leather ? .008 : 0), q.P[i + 2] + dz]; const s = p[0] < 0 ? -1 : 1, h = Math.abs(p[0]) > .02 ? S.ray([s * 1.2, p[1], p[2]], [-s, 0, 0]) : null, mn = (q.m === M.leather ? .022 : .008) + lift; if (h && Math.abs(h.p[0]) + mn > Math.abs(p[0]) && p[1] < sp - .06) p[0] = s * (Math.abs(h.p[0]) + mn); const wt = S.near(p); g.v(p, [q.N[i], q.N[i + 1], q.N[i + 2]], id, wt, { uv: [.5, .5, 0, 0] }); } for (const i of q.I) g.i.push(i + b); }
      girth(g, .30, .075, M.strap, .004 + lift); for (const s of [-1, 1]) { const a = side(s, [[.20, 1.50], [.22, 1.24]], 6).map((h) => ({ ...h, p: [h.p[0] + s * (.030 + lift), h.p[1], h.p[2]] })); ribbon(g, a, .024, .003, M.strap); const e = a.at(-1); put(g, 'iron', [e.p[0], e.p[1] + .012, e.p[2]], [0, 1, 0], e, { hang: 1.02, ph: .5 + s * .2, fwd: [1, 0, 0] }); } },
    // chăn, áo choàng: cắt theo da như quần áo, uv = (dọc thân, vòng từ sống lưng, cách mép, 0 chăn / 1 áo choàng)
    back2(g, { lift = 0 } = {}) { sew(g, M.cloth, (p) => Math.min(p[2] + .34, .44 - p[2], p[1] - 1.10), .013 + lift, { edge: .034, hem: .008, uv: (p, n, e) => [p[2], arc(p), e + .006, 0] }); girth(g, .22, .06, M.silk, .015 + lift); },
    back3(g, { lift = 0 } = {}) { const f = (p) => Math.min(p[2] + 1.02, .60 - p[2] - (1.6 - p[1]) * .12, p[1] - (1.02 + .05 * sm(.1, .6, p[2])), tailCut(p)), low = (p) => sm(.16, 0, p[1] - 1.02); sew(g, M.cloth, f, (p) => lift + .014 + .016 * low(p), { edge: .036, hem: .010, uv: (p, n, e) => [p[2], arc(p), e + .02, 1], flex: (p) => .10 * low(p), fold: (p) => .012 * low(p) * (.5 + .5 * Math.sin(p[2] * 52)) }); girth(g, .22, .045, M.strap, .018 + lift); },
    back4(g, { lift = 0 } = {}) { B.back1(g, { lift }); for (const s of [-1, 1]) { const h = S.ray([s * 1.2, 1.56, -.28], [-s, 0, 0]) || S.ray([s * 1.2, 1.48, -.28], [-s, 0, 0]); const o = [h.p[0] + s * (.055 + lift), h.p[1] + .02, h.p[2]]; ribbon(g, [{ ...h, p: [h.p[0] * .5, 1.70 + lift, -.24], n: [0, 1, 0] }, { ...h, p: [h.p[0] * .85 + s * lift, 1.665 + lift * .6, -.25], n: [s * .4, .9, 0] }, { ...h, p: [o[0], o[1] + .015, o[2]], n: [s, .3, 0] }], .022, .004, M.strap); put(g, 'lan', o, [0, 1, 0], h, { hang: 1.01, ph: .5 + s * .3, s: 1.15 }); } },
    bit(g, { at, col, tint }) { tint(g, col); put(g, 'bit', at, [0, 1, 0], one('Head'), { map: 42 }); },
    head2(g, { lift = 0 } = {}) { const h = skull.ray([0, 2.6, 1.33], [0, -1, 0]), o = add(h.p, [0, 1, .15], .004 + lift), wt = one('Head'); put(g, 'cup', o, [0, 1, -.05], wt, {}); for (let i = 0; i < 9; i++) { const a = (i - 4) / 4, L = .50 - .12 * Math.abs(a) + .05 * (i % 2), P = []; for (let k = 0; k <= 10; k++) { const t = k / 10; P.push({ p: add(o, [a * .20 * t, .03 + L * (t - .42 * t * t), .02 * t - .62 * L * t * t - Math.abs(a) * .02 * t]), n: nor([a * .9 + (i % 2 ? .5 : -.5), .3 + t * .5, .8 - .3 * t]), ...wt }); } ribbon(g, P, .115, .0008, M.feather, { uvw: 1, flex: (t) => t * t * .5, ph: (i + .5) / 9, lift: 0 }); } },
    head3(g, { lift = 0 } = {}) { const c = [0, 1.98, 1.38], L = loop(c, nor([0, 1, -.10]), [1, 0, 0], 19, { from: -1.45, to: 1.45, far: true }); ribbon(g, L, .016, .005, M.leaf, { lift: .002 + lift }); L.forEach((h, i) => { if (i % 2 === 0) put(g, 'rose', add(h.p, h.n, .010 + lift), h.n, one('Head'), { s: 1.05 + .25 * (i % 4 === 0), fwd: [0, .4, 1], ph: i / 18 }); else for (const s of [-1, 1]) put(g, 'leaf', add(h.p, h.n, .006 + lift), h.n, one('Head'), { s: .8, fwd: [s, .3, .4] }); }); },
    neck1(g, { lift = 0 } = {}) { const L = B.collar(.05, 0).map((h) => ({ ...h, p: add(h.p, h.n, lift) })); ribbon(g, L, .042, .007, M.strap, { closed: true }); const n = L.length, low = L.map((h, i) => [h.p[1], i]).sort((a, b) => a[0] - b[0])[0][1]; for (let k = -3; k <= 3; k++) { const h = L[(low + k * 3 + n) % n]; put(g, 'bell', add(add(h.p, h.n, .022), [0, -.018, 0]), [0, 1, 0], h, { s: k ? 1.15 : 1.6, hang: 1.03, ph: (k + 3.5) / 7 }); } for (let i = 0; i < n; i += 3) put(g, 'stud', add(L[i].p, L[i].n, .011), L[i].n, L[i], {}); },
    neck2(g, { lift = 0 } = {}) { const L = B.collar(.05, .0).map((h) => ({ ...h, p: add(h.p, h.n, lift) })); ribbon(g, L, .085, .006, M.silk, { closed: true }); ribbon(g, L.map((h) => ({ ...h, p: add(h.p, h.n, .006) })), .045, .006, M.silk, { closed: true }); const n = L.length, h = L.map((x, i) => [Math.abs(x.p[1] - 1.72) + (x.p[0] > 0 ? 9 : 0), i]).sort((a, b) => a[0] - b[0])[0][1], k = L[h]; for (const s of [0, 1]) { const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push({ p: add(k.p, [-.025 - .10 * t - s * .02, -.02 - .30 * t * (1 - s * .3) + .05 * Math.sin(t * 5 + s), -.62 * t * (1 - s * .2)]), n: nor([-1, .25 * Math.sin(t * 6 + s * 2), .1]), j: k.j, w: k.w }); } ribbon(g, P, .10, .0008, M.silk, { uvw: 1, flex: (t) => t * .95, ph: .2 + s * .4, lift: 0, twist: (t) => .55 + .6 * t }); } },
    neck3(g, { lift = 0 } = {}) { const L = B.collar(.05, -.08).map((h) => ({ ...h, p: add(h.p, h.n, lift) })); ribbon(g, L, .030, .008, M.leaf, { closed: true }); L.forEach((h, i) => { put(g, 'rose', add(h.p, h.n, .012), h.n, h, { s: 1.5 + .3 * (i % 3), fwd: [0, .3, 1], ph: i / 36 }); for (const s of [-1, 1]) put(g, 'leaf', add(h.p, h.n, .008), h.n, h, { s: 1.5, fwd: nor([.3 * s, .5, s]) }); }); },
    /** vòng cổ: mặt phẳng nghiêng ở gốc cổ */
    collar(a, b) { const c = [0, 1.50, .82], u = nor([0, .86, -.50 + b]), v = [1, 0, 0]; return loop(c, u, v, 36, { smooth: 5 }); },
  };
  const gp = {}; (await ctx.loadGLB(gearBytes)).scene.traverse((o) => { if (!o.isMesh) return; const [n, m] = (o.userData.name || o.name).split(':'), a = o.geometry.attributes, e = o.matrix.elements, P = new Float32Array(a.position.count * 3), N = new Float32Array(P.length); o.updateMatrix(); for (let i = 0; i < a.position.count; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = a.position.getComponent(i, k) * e[0] + e[12 + k]; N[i * 3 + k] = a.normal.getComponent(i, k); } (gp[n] ??= []).push({ m, P, N, I: o.geometry.index.array }); });
  Object.assign(B, wardrobeItems({ S, M, P, I, ribbon, loop, side, sew, arc }));
  const GI = gearItems({ S, skull, M, parts: gp, ribbon, loop, side, sew, one, arc, girth, tailCut, mask, collar: B.collar, old: (n, g, o) => B[n](g, o), wear: B.wear, clothUV: B.clothUV, FIT });
  /** Món k dày thêm o (các lớp đang nằm dưới nó); opt: cờ riêng của từng món. */
  const item = (k, o = 0, opt = {}) => { const key = k + '@' + o.toFixed(3) + JSON.stringify(opt); if (items.has(key)) { const g = items.get(key); items.delete(key); items.set(key, g); return g; } const g = Mesh(); g.o = o; Object.assign(g, opt); (GI[k] || B[k])?.(g); g.raw = null; items.set(key, g); if (items.size > 90) items.delete(items.keys().next().value); return g; };
  /** Gộp các món đang mặc thành một lưới duy nhất (1 lần vẽ cho mỗi con), xếp lớp từ trong ra ngoài. */
  const build = (w) => { const L = layers(w).map(([k, o, opt]) => [k, o, opt]), key = JSON.stringify(L); if (!L.length) return empty; if (cache.has(key)) { const g = cache.get(key); cache.delete(key); cache.set(key, g); return g; } const G = L.map(([k, o, opt]) => item(k, o, opt)), n = G.reduce((a, g) => a + g.p.length / 3, 0), g = new THREE.BufferGeometry(), cat = (k, C, s, nr) => { const a = new C(n * s); let o = 0; for (const q of G) { a.set(q[k], o); o += q[k].length; } g.setAttribute({ p: 'position', n: 'normal', c: 'aC', r: 'aR', j: 'skinIndex', w: 'skinWeight', T: 'aT', V: 'aV', N: 'aN' }[k], new THREE.BufferAttribute(a, s, nr)); };
    cat('p', Float32Array, 3); cat('n', Float32Array, 3); cat('c', Uint8Array, 4, true); cat('r', Float32Array, 4); cat('j', Uint8Array, 4); cat('w', Float32Array, 4); cat('T', Uint8Array, 4, true); cat('V', Uint8Array, 4, true); cat('N', Float32Array, 4); const I = new (n > 65535 ? Uint32Array : Uint16Array)(G.reduce((a, q) => a + q.i.length, 0)); let b = 0, at = 0; for (const q of G) { for (const i of q.i) I[at++] = i + b; b += q.p.length / 3; } g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = sphere; cache.set(key, g); return g; };
  /** bỏ các lưới cũ không còn con nào mặc */
  const trim = (used) => { if (cache.size > 40) for (const [k, g] of cache) { if (used.has(g)) continue; g.dispose(); cache.delete(k); if (cache.size <= 28) break; } };
  return { empty, build, trim, count: () => items.size };
}
