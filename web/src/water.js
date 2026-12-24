// Sông dưới cầu: nước chảy, phản chiếu trời và bờ, bọt ở mép và chân trụ, đá ven bờ. Chủ sở hữu: land.
import * as THREE from 'three';
import { BRIDGE, MAP, frame, height, noise, toCourse, toWorld } from './course.js';
import { sharedTextures, groundAt, rng } from './land.js';

const F = {}, C = {}, MID = (BRIDGE.s0 + BRIDGE.s1) / 2;
let WY = -9;
const riverZ = (x) => frame(MID + 14 * Math.sin(x * .02), F).z;
const bed = (x, z) => { toCourse(x, z, C); return Math.abs(C.d) < 128 ? groundAt(C.s, C.d) : height(x, z); };
const MAXPIER = 24;

/** Biển phía phải đường: sóng lừng, sóng vỗ thành dải bọt vào bờ, màu theo độ sâu. */
function sea(U, T) {
  const zs = [], ds = [20, 26, 30, 33, 36, 38, 40, 42, 44, 47, 51, 56, 62, 70, 82, 100, 130, 180, 270, 450, 900, 2000, 5200], P = [], A = [], I = [], S = {}; for (let z = -2600; z < 5200; z += z > -300 && z < 2500 ? 8 : 110) zs.push(z);
  zs.forEach((z, i) => { toCourse(0, z, S); const s = Math.min(2240, Math.max(-140, z)), x0 = frame(s, F).x, k = z > 1500 ? 30 * Math.min(1, (z - 1500) / 150) : 0; ds.forEach((d, j) => { const x = x0 - d - (d > 20 ? k : 0), a = i * ds.length + j; P.push(x, WY, z); const h = d < 200 ? bed(x, z) : -12; A.push(Math.max(-2, Math.min(12, WY - h)), d, d > 200 ? 1 : 0); if (i && j) I.push(a, a - 1, a - ds.length, a - 1, a - ds.length - 1, a - ds.length); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), W = 'float swell(vec2 p,float t){return .16*sin(p.x*.10+p.y*.018-t*.9)+.10*sin(p.x*.17-p.y*.05-t*1.25)+.06*sin(p.x*.05+p.y*.13+t*.8);}';
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { tRip: { value: T.ripple }, tMacro: { value: T.macro }, uTime: U.uTime, uWind: U.uWind });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aW;varying vec3 vA,vW;uniform float uTime;${W}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat rise=.10*sin(uTime*.55+position.z*.02);transformed.y+=swell(position.xz,uTime)*smoothstep(.2,2.5,aW.x)+rise;vA=vec3(aW.x+rise,aW.yz);vW=transformed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA,vW;uniform sampler2D tRip,tMacro;uniform float uTime;uniform vec3 uWind;vec3 wN;float wF;')
      .replace('#include <map_fragment>', `
  float dist=length(vViewPosition),t=uTime;vec2 p=vW.xz;vec4 mc=texture2D(tMacro,p*.006+vec2(t*.002,0.)),m2=texture2D(tMacro,p*.031+vec2(t*.012,.3));
  vec4 a=texture2D(tRip,p*.035+vec2(t*.030,t*.008)),b=texture2D(tRip,p.yx*.11+vec2(t*.02,t*.05)),c=texture2D(tRip,p*.43+vec2(t*.13,-t*.04));float nf=1.-smoothstep(15.,90.,dist),mf=1.-smoothstep(120.,900.,dist);
  vec2 n=(a.xy-.5)*.55*mix(.35,1.,mf)+(b.xy-.5)*.55*mf+(c.xy-.5)*.5*nf;n*=.62+.03*length(uWind);n.x+=.05*cos(p.x*.10+p.y*.018-t*.9)*mf;
  float dp=vA.x+(m2.b-.5)*.35;float sh1=dp*2.3+t*.62+m2.g*2.2+mc.r*3.;float ph=fract(sh1/6.283);float band=smoothstep(.0,.12,ph)*(1.-smoothstep(.12,.62,ph));   // dải bọt trôi vào bờ
  float lace=a.b*.35+b.b*.45+c.b*.35;float shal=smoothstep(2.7,.25,dp);wF=band*shal*smoothstep(.34,.62,lace+band*.22);wF=max(wF,smoothstep(.34,.02,dp)*smoothstep(-.12,.03,dp)*smoothstep(.30,.55,lace+.12));
  n.x+=(band-.3)*shal*.35;wF=max(wF,smoothstep(.80,.92,lace*.75+mc.a*.35)*.35*mf*smoothstep(1.,3.,dp));wF=clamp(wF,0.,1.);
  vec3 c0=vec3(.20,.235,.165),c1=vec3(.030,.165,.165),c2=vec3(.006,.052,.080);diffuseColor.rgb=mix(mix(c0,c1,smoothstep(.1,1.7,dp)),c2,smoothstep(1.4,7.,dp+mc.g*2.-1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.82,.80),wF);
  diffuseColor.a=max(smoothstep(-.05,.12,dp)*mix(.30,.97,smoothstep(.0,1.9,dp)),wF*.95)*smoothstep(-.2,.0,dp);wN=normalize(vec3(-n.x,1.,-n.y));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.10,.30,smoothstep(40.,700.,dist)),.85,wF);').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);'); };
  const o = new THREE.Mesh(g, m); o.name = 'sea'; o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; return o;
}

export async function create(ctx) {
  WY = BRIDGE.water;
  const { U } = ctx, T = sharedTextures(ctx), group = new THREE.Group(); group.name = 'water'; let q = ctx.quality ?? 1; const x0 = frame(MID, F).x;
  const xs = [], zs = [-37, -33, -30, -28, -26, -24, -22, -19, -14, -7, 0, 7, 14, 19, 22, 24, 26, 28, 30, 33, 37]; for (let x = -1300; x < 1300;) { xs.push(x + x0); const a = Math.abs(x); x += a < 130 ? 5 : a < 300 ? 12 : 30; }
  const nx = xs.length, nz = zs.length, P = new Float32Array(nx * nz * 3), D = new Float32Array(nx * nz * 3), I = [];
  xs.forEach((x, i) => { const zc = riverZ(x), sl = (riverZ(x + 2) - riverZ(x - 2)) / 4; zs.forEach((z, j) => { const k = (i * nz + j) * 3; P[k] = x; P[k + 1] = WY; P[k + 2] = zc + z; D[k] = Math.min(4, Math.max(-2, WY - bed(x, zc + z))); D[k + 1] = z; D[k + 2] = sl; if (i && j && (MAP !== 'beach' || x > x0 - 24)) { const a = (i - 1) * nz + j - 1, b = a + 1, c = a + nz, d = c + 1; I.push(a, b, c, b, d, c); } }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nx * nz * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aW', new THREE.BufferAttribute(D, 3)); g.setIndex(I);
  const piers = { value: Array.from({ length: MAXPIER }, () => new THREE.Vector3(0, 1e6, 0)) }, nPier = { value: 0 };
  const m = new THREE.MeshStandardMaterial({ roughness: .06, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { tRip: { value: T.ripple }, tMacro: { value: T.macro }, tRock: { value: T.rock }, uTime: U.uTime, uWind: U.uWind, uSunColor: U.uSunColor, uSunDir: U.uSunDir, uPier: piers, uNP: nPier });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aW;varying vec3 vA,vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aW;vW=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vA,vW;uniform sampler2D tRip,tMacro,tRock;uniform float uTime;uniform vec3 uWind,uSunColor,uSunDir;uniform vec3 uPier[${MAXPIER}];uniform int uNP;vec3 wN;float wF,wR;`)
      .replace('#include <map_fragment>', `
  float dist=length(vViewPosition);vec2 fl=normalize(vec2(-1.,-vA.z));vec2 st=vec2(dot(vW.xz,vec2(1.,0.)),vA.y);float sp=mix(.35,1.,smoothstep(26.,8.,abs(vA.y)))*1.7;
  vec4 mc=texture2D(tMacro,vec2(st.x*.021+uTime*.012,st.y*.05));vec2 wb=(mc.rg-.5)*.5;
  vec2 u1=vec2(st.x*.17+uTime*sp*.17,st.y*.23)+wb,u2=vec2(st.x*.41+uTime*sp*.36+.3,st.y*.37+.07*uTime)+wb.yx,u3=st*vec2(1.3,1.1)+vec2(uTime*sp*.9,-uTime*.12);
  vec4 a=texture2D(tRip,u1),b=texture2D(tRip,u2),c=texture2D(tRip,u3);float nf=1.-smoothstep(12.,70.,dist);
  vec2 n=(a.xy-.5)*1.1+(b.xy-.5)*.85+(c.xy-.5)*.55*nf;n*=mix(.24,.50,mc.b)*(.8+.02*length(uWind));
  float dp=vA.x+(texture2D(tRock,vW.xz*.11).b-.5)*.55;float pf=0.;
  for(int i=0;i<uNP;i++){vec2 q=vW.xz-uPier[i].xy;float r=length(q);if(r>14.)continue;float al0=dot(q,fl),al=max(al0,0.),ac=dot(q,vec2(-fl.y,fl.x)),R=uPier[i].z;pf=max(pf,smoothstep(R+.75,R+.05,r)*.95);float wk=step(0.,al0)*exp(-al*.30)*(exp(-pow((abs(ac)-R*.8-al*.22)/(.16+al*.05),2.))+.45*exp(-ac*ac/(R*R*1.4+al*.1)));pf=max(pf,wk*.8);n+=normalize(vec2(ac*fl.y,ac*-fl.x)+1e-4)*wk*.10;}
  float ft=a.b*.35+b.b*.45+c.b*.35;float edge=smoothstep(.42,.02,dp+.10*sin(uTime*.8+vW.x*.35))*smoothstep(-.25,.0,dp);
  wF=clamp(smoothstep(.50,.78,ft+edge*.42-.10)*edge*.85+smoothstep(.42,.72,ft+pf*.35)*pf+smoothstep(.70,.86,ft*.62+mc.a*.42)*.35*smoothstep(1.,.2,dp),0.,1.);
  vec3 deep=mix(vec3(.018,.030,.024),vec3(.034,.046,.030),mc.g),shal=vec3(.105,.080,.044);diffuseColor.rgb=mix(shal,deep,smoothstep(.0,1.3,dp));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.60,.55),wF);
  diffuseColor.a=max(smoothstep(-.10,.10,dp)*mix(.55,.985,smoothstep(.05,1.2,dp)),wF*smoothstep(-.25,.05,dp));wN=normalize(vec3(-n.x,1.,-n.y));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.05,.17,smoothstep(20.,160.,dist)),.8,wF);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  {vec3 V=normalize(cameraPosition-vW);vec3 R=reflect(-V,wN);float bz=max(3.,34.-sign(R.z)*vA.y);float tree=11.+7.*texture2D(tMacro,vec2((vW.x+R.x/max(.05,abs(R.z))*bz)*.011,.3)).b+6.*texture2D(tMacro,vec2((vW.x+R.x/max(.05,abs(R.z))*bz)*.043,.6)).g;
   float occ=smoothstep(1.25,.75,(max(R.y,0.)/max(.03,abs(R.z)))*bz/tree);float fr=.02+.98*pow(1.-max(0.,dot(V,wN)),5.);vec3 bk=mix(vec3(.045,.040,.020),vec3(.13,.095,.045),step(R.z,0.))*(.35+.22*uSunColor)*(.7+.6*b.b);
   reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,bk*fr,occ*.88*(1.-wF));reflectedLight.directSpecular*=1.-occ*.6;}`); };
  const w = new THREE.Mesh(g, m); w.receiveShadow = true; w.name = 'river'; w.renderOrder = 0; w.matrixAutoUpdate = false; group.add(w);

  if (MAP === 'beach') group.add(sea(U, T));

  // đá ven bờ và giữa dòng
  const rockGeo = (det, seed) => { const o = new THREE.IcosahedronGeometry(1, det), p = o.attributes.position, r = rng(seed), cut = Array.from({ length: 9 }, () => { const v = new THREE.Vector3(r() - .5, (r() - .5) * .9, r() - .5).normalize(); return [v, .55 + r() * .3]; }), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const d = v.clone(); let R = 1 + .28 * (noise(d.x * 1.7 + seed, d.y * 1.7 + d.z * 2.3 + 5) - .5); for (const [c, h] of cut) { const k = d.dot(c); if (k * R > h) R = h / k; } R += .10 * (noise(d.x * 5 + d.z * 3 + seed, d.y * 5 - d.z * 4 + 9) - .5); p.setXYZ(i, d.x * R * 1.2, d.y * R * .72, d.z * R); }
    o.deleteAttribute('uv'); const src = o.attributes.position, n = new Float32Array(src.count * 3), map = new Map(); o.computeVertexNormals(); const fn = o.attributes.normal; for (let i = 0; i < src.count; i++) { const k = `${src.getX(i).toFixed(3)},${src.getY(i).toFixed(3)},${src.getZ(i).toFixed(3)}`; const e = map.get(k) || map.set(k, new THREE.Vector3()).get(k); e.x += fn.getX(i); e.y += fn.getY(i); e.z += fn.getZ(i); } for (let i = 0; i < src.count; i++) { const k = `${src.getX(i).toFixed(3)},${src.getY(i).toFixed(3)},${src.getZ(i).toFixed(3)}`; v.copy(map.get(k)).normalize().multiplyScalar(.6).add(new THREE.Vector3(fn.getX(i), fn.getY(i), fn.getZ(i)).multiplyScalar(.4)).normalize(); n.set([v.x, v.y, v.z], i * 3); } o.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return o; };
  const rm = new THREE.MeshStandardMaterial({ roughness: .86 }); rm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { tRock: { value: T.rock }, tMacro: { value: T.macro }, uTime: U.uTime, uWY: { value: WY } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vL,vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 ww=instanceMatrix*vec4(position,1.);vW=ww.xyz;vL=mat3(instanceMatrix)*position+instanceMatrix[3].zxy*.37;vWN=normalize(mat3(instanceMatrix)*normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vL,vWN;uniform float uWY;uniform sampler2D tRock,tMacro;uniform float uTime;vec4 rk;float rW;').replace('#include <map_fragment>', `vec3 w=pow(abs(vWN),vec3(4.));w/=w.x+w.y+w.z;rk=texture2D(tRock,vL.zy*.42)*w.x+texture2D(tRock,vL.xz*.42)*w.y+texture2D(tRock,vL.xy*.42)*w.z;vec4 fine=texture2D(tRock,vL.xz*1.9+vL.y);
      vec3 c=mix(vec3(.085,.078,.068),vec3(.30,.275,.235),clamp(rk.b*.8+(rk.a-.5)*.7+(fine.b-.5)*.35,0.,1.));float mo=smoothstep(.35,.8,vWN.y+(texture2D(tMacro,vL.xz*.13).b-.5)*.9)*smoothstep(.4,1.6,vW.y-uWY);c=mix(c,vec3(.075,.085,.024)*(.6+fine.b),mo*.8);
      rW=smoothstep(.42,.0,vW.y-uWY-.06*sin(uTime*1.3+vW.x));c*=mix(1.,.36,rW);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.28,rW);').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(vWN+vec3(rk.x-.5,0.,rk.y-.5)*1.1+vec3(fine.x-.5,0.,fine.y-.5)*.5,0.)).xyz);'); };
  const r = rng(515), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), sets = [], rocks = new THREE.Group(); group.add(rocks);
  for (const [det, n, a, b, seed] of [[1, 760, .14, .7, 3], [1, 330, .4, 1.3, 14], [2, 90, 1.0, 2.8, 27]]) { const L = [[], []]; for (let i = 0; i < n; i++) { const far = r(), x = x0 + (r() < .5 ? -1 : 1) * Math.pow(far, 1.25) * 230, sg = r() < .5 ? -1 : 1, off = r() < .10 ? r() * 20 : 23 + (r() + r() - 1) * 5.5, z = riverZ(x) + sg * off; let s = a + (b - a) * Math.pow(r(), 2.); if (Math.abs(x - x0) < 15) s = Math.min(s, .7); const y = bed(x, z); if (y > WY + 4.5) continue; E.set((r() - .5) * .7, r() * 6.28, (r() - .5) * .7); M.compose(V.set(x, y + s * .12, z), Q.setFromEuler(E), S.set(s * (.8 + r() * .5), s * (.8 + r() * .5), s)); L[x < x0 ? 0 : 1].push(M.clone()); }
    const geo = rockGeo(det, seed); for (const l of L) { const o = new THREE.InstancedMesh(geo, rm, l.length); l.forEach((k, i) => o.setMatrixAt(i, k)); o.computeBoundingSphere(); o.castShadow = det === 2; o.receiveShadow = true; o.name = 'rocks'; o.matrixAutoUpdate = false; rocks.add(o); sets.push([o, l.length]); } }
  const applyQ = () => sets.forEach(([o, n]) => { o.count = Math.ceil(n * [.4, .75, 1, 1][q]); }); applyQ();
  return {
    group,
    /** Chân trụ cầu để tạo bọt/vệt xoáy: [{x,z,r}] toạ độ thế giới hoặc [{s,d,r}]. */
    setPiers(list) { let n = 0; for (const p of list || []) { if (n >= MAXPIER) break; let { x, z } = p; if (x === undefined) [x, , z] = toWorld(p.s, p.d); piers.value[n++].set(x, z, p.r || .4); } nPier.value = n; },
    update(dt, t, st) { const s = st?.focusS ?? U.uFocusS.value ?? 0; rocks.visible = s > 560 && s < 1330; },
    setQuality(v) { q = v; applyQ(); },
  };
}
