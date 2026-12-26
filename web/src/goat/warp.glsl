// Biến thân ngựa gốc (toạ độ nghỉ của lưới Unity) thành thân dê. Viết một lần: shader dùng nguyên văn, tools/build.mjs dịch sang JS để dời khớp xương theo.
// g0: dài cổ, dày cổ, dài đầu, gồ sống mũi. g1: bụng, bề ngang, trán, 1 = bật.
float ax = abs( x ), sg = x < 0. ? -1. : 1.; float dx = 0., dy = 0., dz = 0.;
// chân ngắn và mảnh hơn, đứng khép hơn
float lg = smoothstep( .98, .72, y ), fo = smoothstep( -.15, .25, z ), cz = mix( -.90 - .08 * exp( -( y - .32 ) * ( y - .32 ) / .04 ), .565 + .12 * smoothstep( .25, 0., y ), fo );
dy -= .13 * ( .95 - log( 1. + exp( ( .95 - y ) * 12. ) ) / 12. );
dx += sg * clamp( ax - .20, -.12, .12 ) * -.24 * lg - x * .10 * smoothstep( 1.25, .85, y ); dz += clamp( z - cz, -.18, .18 ) * mix( -.40, -.28, fo ) * lg;
// cổ chân ngắn và dựng, móng gọn nằm ngay dưới ống chân
dz -= .050 * smoothstep( .27, .10, y ) + clamp( z - cz, -.1, .1 ) * .16 * smoothstep( .14, .07, y );
// thân: bụng tròn trễ, lưng thẳng, vai hẹp, mông xuôi
float zb = ( z + .08 ) / .42, zs = ( z - .06 ) / .24, bw = exp( -zb * zb );
dy -= g1x * .11 * bw * smoothstep( 1.45, 1.02, y ) * smoothstep( .78, .98, y ); dx += x * ( .10 * g1x + g1y ) * bw * smoothstep( .80, 1.05, y ) * smoothstep( 1.75, 1.45, y );
dy += .055 * exp( -zs * zs ) * smoothstep( 1.30, 1.60, y ) - .085 * smoothstep( -.45, -1.02, z ) * smoothstep( 1.20, 1.62, y );
dx += sg * .022 * exp( -( ( z + .46 ) * ( z + .46 ) + ( y - 1.52 ) * ( y - 1.52 ) ) / .012 ) * smoothstep( .08, .16, ax );
dx -= x * .27 * smoothstep( -.42, -.85, z ) * smoothstep( .75, 1.20, y ); dz += .05 * smoothstep( -.70, -1.05, z ) * smoothstep( .75, 1.10, y );
// cổ: ngắn lại dọc trục gáy, thon hai chiều
float s = ( ( y - 1.60 ) * .5603 + ( z - .62 ) * .8283 ) / .821, q = ( z - .62 ) * .5603 - ( y - 1.60 ) * .8283, u = ( z - 1.30 ) * .92300 - ( y - 2.06 ) * .38481, w = ( z - 1.30 ) * .38481 + ( y - 2.06 ) * .92300;
float hd = smoothstep( -.15, .06, u ) * smoothstep( 1.30, 1.55, y ) * smoothstep( .80, 1.02, z ), a = mix( clamp( s, 0., 1. ), 1., hd ) * .821 * ( g0x - 1. );
dy += a * .5603; dz += a * .8283;
float nk = smoothstep( .02, .42, s ) * ( 1. - hd ), qs = clamp( q - .05, -.6, .6 ) * ( g0y - 1. ) * nk; dy -= qs * .8283; dz += qs * .5603;
float cr = .042 * exp( -( s - .72 ) * ( s - .72 ) / .07 ) * smoothstep( .06, -.10, q ) * ( 1. - hd ); dy -= cr * .8283; dz += cr * .5603;
dx -= x * ( .17 * smoothstep( .28, .70, z ) * smoothstep( .75, 1.05, y ) * ( 1. - hd ) + ( 1. - g0y ) * .25 * nk );
// đầu: hình nêm, ngắn, hàm gọn, trán gồ, mõm nhỏ
float tw = smoothstep( -.17, .06, w ), um = smoothstep( .20, .52, u ), ud = ( u - .05 ) / .10, ur = ( u - .28 ) / .15, ue = ( u - .135 ) / .07, uf = ( u - .36 ) / .13;
float du = max( u, 0. ) * ( g0z - 1. ), dw = -w * mix( .44, .04, tw ) * ( 1. - um ) - ( w + .035 ) * .30 * um + g1z * .034 * exp( -ud * ud ) * smoothstep( .02, .14, w ) + ( g0w * .055 * smoothstep( -.06, .08, w ) + .006 * tw ) * exp( -ur * ur ) + .012 * tw * exp( -uf * uf );
dx += hd * x * ( mix( -.32, -.04, tw ) * ( 1. - um ) - .30 * um + .08 * exp( -ue * ue ) * tw );
dy += hd * ( dw * .92300 - du * .38481 ); dz += hd * ( du * .92300 + dw * .38481 );
