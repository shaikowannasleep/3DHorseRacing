// Dáng dê: hàm biến hình (warp.glsl) chạy trong vertex shader cho mọi thứ gắn trên thân, từ da, quần áo tới mũ và tóc, nên đồ luôn vừa khít.
import { glsl, warp } from './warp.glsl';
export { warp };
/** [dài cổ, dày cổ, dài đầu, gồ sống mũi, bụng, bề ngang, trán, bật] */
export const SHAPE = [.80, .70, .80, 0, 1, 0, 1, 1];
export const shapeOf = (g = {}) => [g.nl ?? .80, g.nt ?? .70, g.hl ?? .80, g.ro ?? 0, g.be ?? 1, g.w ?? 0, g.dome ?? 1, 1];
/** goat(p): vị trí mới. goatN(p, n): pháp tuyến mới, suy từ đạo hàm số của phép biến hình. */
export const GOAT_V = `
 uniform vec4 uG0, uG1;
 vec3 goat( vec3 p ) { if ( uG1.w < .5 ) return p; float x = p.x, y = p.y, z = p.z; ${glsl} return p + vec3( dx, dy, dz ); }
 vec3 goatN( vec3 p, vec3 n, vec3 g ) { if ( uG1.w < .5 ) return n; const float e = .004; vec3 a = goat( p + vec3( e, 0., 0. ) ) - g, b = goat( p + vec3( 0., e, 0. ) ) - g, c = goat( p + vec3( 0., 0., e ) ) - g; vec3 r = n.x * cross( b, c ) + n.y * cross( c, a ) + n.z * cross( a, b ); return r / max( length( r ), 1e-12 ); }
 /** véc-tơ v đặt tại p, sau khi biến hình */
 vec3 goatD( vec3 p, vec3 v ) { if ( uG1.w < .5 ) return v; return goat( p + v ) - goat( p ); }`;
/** Riêng lưới da: xẹp tai và đuôi ngựa cũ, chẻ đôi móng. */
export const GOAT_SKIN = `
 vec3 goatSkin( vec3 p, float mane ) { if ( uG1.w < .5 ) return p; vec3 r = p; float ax = abs( p.x );
  float ear = smoothstep( 2.115, 2.16, p.y ) * step( 1.12, p.z ) * step( p.z, 1.38 ) * smoothstep( .025, .045, ax ); r.y = mix( r.y, 2.115 + ( p.y - 2.115 ) * .10, ear );
  if ( p.y < .17 ) { float f = step( 0., p.z ), cz = mix( -.905, .690, f ), k = smoothstep( .17, .09, p.y ), d = ax - .2, zz = p.z - cz, fr = smoothstep( -.02, .07, zz ), cl = exp( -d * d / .00016 );
   r.x -= sign( p.x ) * d * .14 * k; r.z -= k * fr * ( .050 * cl + .012 * smoothstep( .02, .06, abs( d ) ) ); r.y += .012 * cl * k * step( p.y, .03 ); r.z -= k * .012 * smoothstep( -.02, -.06, zz ) * cl * -1.; }
  return r; }
 vec3 goatN2( vec3 p, vec3 n, float m ) { if ( uG1.w < .5 ) return n; const float e = .003; vec3 g = goat( goatSkin( p, m ) ), a = goat( goatSkin( p + vec3( e, 0., 0. ), m ) ) - g, b = goat( goatSkin( p + vec3( 0., e, 0. ), m ) ) - g, c = goat( goatSkin( p + vec3( 0., 0., e ), m ) ) - g; vec3 r = n.x * cross( b, c ) + n.y * cross( c, a ) + n.z * cross( a, b ); return r / max( length( r ), 1e-12 ); }`;
