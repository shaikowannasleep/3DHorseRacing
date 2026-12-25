// Địa hình thung lũng + mặt đường đất + vũng nước + vệt gió. Chủ sở hữu: land.
import * as THREE from 'three';
import { S_MIN, S_MAX, BRIDGE, MAP, MAPS, frame, toWorld, height, noise, fbm, dip } from './course.js';

const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ───────────────────────── nướng texture trên GPU (một lần khi tải) ─────────────────────────
const BAKE_LIB = /* glsl */`
precision highp float; precision highp int; varying vec2 vUv; uniform float uTx;
uint hu(ivec2 p,uint k){uint h=uint(p.x)*374761393u^uint(p.y)*668265263u^k*2246822519u;h=(h^(h>>13u))*1274126177u;h^=h>>16u;h*=2654435769u;return h^(h>>15u);}
float h1(ivec2 p,uint k){return float(hu(p,k)&0xffffffu)/16777216.;}
vec2 h2(ivec2 p,uint k){return vec2(h1(p,k),h1(p,k+71u));}
ivec2 wr(ivec2 p,ivec2 n){return ((p%n)+n)%n;}
float vn(vec2 p,ivec2 n,uint k){vec2 i=floor(p),f=p-i;ivec2 c=ivec2(i);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(wr(c,n),k),h1(wr(c+ivec2(1,0),n),k),f.x),mix(h1(wr(c+ivec2(0,1),n),k),h1(wr(c+ivec2(1,1),n),k),f.x),f.y);}
float fb(vec2 u,ivec2 n,int o,uint k){float a=.5,r=0.,t=0.;for(int i=0;i<o;i++){r+=a*vn(u*vec2(n),n,k+uint(i));t+=a;a*=.52;n*=2;}return r/t;}
vec3 wo(vec2 u,ivec2 n,uint k){vec2 p=u*vec2(n),i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=ivec2(i)+ivec2(x,y);ivec2 w=wr(c,n);vec2 q=vec2(x,y)+.12+.76*h2(w,k)-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h1(w,k+5u);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
float bump(vec2 u,ivec2 n,uint k,float dens){vec3 w=wo(u,n,k);float r=.25+.4*fract(w.z*7.3);return step(1.-dens,w.z)*sqrt(max(0.,1.-w.x*w.x/(r*r)))*r*1.6;}
`;
const BAKE = {
  // đất mới bừa: rãnh dọc đường chạy, vụn đất, sỏi nhỏ. 4 m x 4 m, x = ngang, y = dọc
  harrow: `vec2 bake(vec2 u){float w=fb(u,ivec2(3,2),4,11u);float x=u.x*44.+(w-.5)*1.5;float f=.5+.5*cos(6.28318*x);f=pow(f,1.5);
   float br=smoothstep(.25,.7,fb(u,ivec2(9,7),3,21u));float h=.36+f*.11*(.35+.65*br);h+=(fb(u,ivec2(14,10),5,31u)-.5)*.42;
   vec2 uu=u+(vec2(fb(u,ivec2(64),3,65u),fb(u,ivec2(64),3,66u))-.5)*.022;float c=max(bump(uu,ivec2(56),41u,.3)*.26,bump(uu,ivec2(110),43u,.5)*.17);h+=c*(.5+.5*f);h+=(fb(u,ivec2(120),3,45u)-.5)*.2;float st=bump(u+.013,ivec2(38),47u,.03);h=max(h,h+st*.42);
   return vec2(h,.5+.35*(fb(u,ivec2(24),3,51u)-.5)*2.+step(.02,st)*.5-(c>.1?.12:0.));}`,
  // đất bị giẫm nát: dấu móng ngựa hình lưỡi liềm, cục đất hất ngược
  churn: `float hoof(vec2 q,float sz,out float rim){q/=sz;float r=length(q*vec2(1.,.86)),a=atan(q.x,q.y);float open=smoothstep(2.35,1.75,abs(a));
    float wall=exp(-pow((r-.84)/.20,2.))*open,inn=smoothstep(1.,.45,r);rim=exp(-pow((r-1.34)/.2,2.))*smoothstep(-.5,.9,cos(a-.5))*.6+exp(-dot(q-vec2(0.,-1.1),q-vec2(0.,-1.1))*2.2)*.9;
    float frog=exp(-pow(q.x/.24,2.))*smoothstep(.45,-.2,q.y)*inn;return -(wall*.85+inn*.5-frog*.3);}
   vec2 bake(vec2 u){vec2 wv=vec2(fb(u,ivec2(64),3,65u),fb(u,ivec2(64),3,66u))-.5;vec2 uu=u+wv*.022;float gr=fb(u,ivec2(110),3,67u)-.5;
    float h=.5+(fb(u,ivec2(5),7,61u)-.5)*.62+(fb(uu,ivec2(26),5,63u)-.5)*.46;float dig=0.,ri=0.;
    for(int L=0;L<2;L++){ivec2 n=ivec2(9+L*2,6+L*2);uint k=101u+uint(L)*13u;vec2 p=uu*vec2(n)+float(L)*.37;vec2 i=floor(p-.5);
     for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 c=ivec2(i)+ivec2(x,y),w=wr(c,n);if(h1(w,k+3u)<.30)continue;vec2 q=(vec2(c)+.5+(h2(w,k)-.5)*.75-p)/vec2(n)*-4.;
      float a=(h1(w,k+9u)-.5)*.9,cs=cos(a),sn=sin(a);q=mat2(cs,-sn,sn,cs)*q;float rm;float hf=hoof(q,.068+.014*h1(w,k+6u),rm);float str=.45+.55*h1(w,k+8u);
      if(hf<-.02){dig=min(dig*.6,hf*str);}ri=max(ri*(1.-smoothstep(0.,.4,-hf)),rm*str);}}
    float cl=max(bump(uu,ivec2(34),71u,.20)*.42,max(bump(uu,ivec2(66),73u,.36)*.30,bump(uu,ivec2(120),75u,.55)*.17));
    h+=dig*.52+ri*.22*(.3+1.4*fb(u,ivec2(50),3,7u))+cl*.55*(1.+dig*.9)+gr*.13;float st=bump(u+wv*.01+.03,ivec2(38),77u,.03);h=max(h,h+st*.35);
    return vec2(h*.8+.04,.5+(fb(u,ivec2(17),4,81u)-.5)*.7+dig*.22+gr*.3+step(.02,st)*.5);}`,
  // thảm cỏ nhìn từ trên xuống: nhiều lớp sợi, 2.4 m
  turf: `vec2 bake(vec2 u){float h=fb(u,ivec2(7),4,91u)*.35,t=.2+.3*fb(u,ivec2(16),3,93u);for(int L=0;L<5;L++){ivec2 n=ivec2(26+L*7);uint k=131u+uint(L)*17u;vec2 p=u*vec2(n);vec2 i=floor(p-.5);
     for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 c=ivec2(i)+ivec2(x,y),w=wr(c,n);vec2 q=p-(vec2(c)+.5+(h2(w,k)-.5)*.8);float a=h1(w,k+4u)*6.283;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.x+=q.y*q.y*(h1(w,k+6u)-.5)*1.2;
       float l=.62,wd=.075*(1.-abs(q.y)/l);float m=smoothstep(wd,wd*.25,abs(q.x))*step(abs(q.y),l);float hh=.25+.13*float(L)+.18*h1(w,k+7u)+.12*q.y;if(m>.05&&hh*m+.0>h){h=mix(h,hh,m);t=mix(t,.25+.7*h1(w,k+8u),m);}}}
    return vec2(h*.95,t);}`,
  // đá: thớ nghiêng, khe nứt
  rock: `vec2 bake(vec2 u){vec2 w=u+.05*(vec2(fb(u,ivec2(3),4,151u),fb(u,ivec2(3),4,157u))-.5)*2.;float st=0.;float a=.5;ivec2 n=ivec2(3,8);for(int i=0;i<6;i++){float v=vn(w*vec2(n)+vec2(0.,0.),n,161u+uint(i));st+=a*(1.-abs(2.*v-1.));a*=.5;n*=2;}
    vec3 c1=wo(w,ivec2(5,8),171u),c2=wo(w+.03*st,ivec2(13,19),173u);float cr=smoothstep(.0,.13,c1.y-c1.x),cs=smoothstep(.0,.16,c2.y-c2.x);
    float h=.2+st*.55+(c1.z-.5)*.22+(c2.z-.5)*.09;h*=mix(.55,1.,cr)*mix(.82,1.,cs);h+=(fb(u,ivec2(40),4,179u)-.5)*.12;return vec2(h,.5+(c1.z-.5)*.35+(fb(u,ivec2(6),5,181u)-.5)*.9);}`,
  // gợn nước
  ripple: `vec2 bake(vec2 u){float h=0.,a=.5;ivec2 n=ivec2(4,5);for(int i=0;i<6;i++){vec2 q=u+float(i)*.13;float v=vn(q*vec2(n)+1.2*vn(u*vec2(n),n,197u+uint(i)),n,191u+uint(i));h+=a*(1.-pow(abs(2.*v-1.),1.3));a*=.55;n=n*2;}return vec2(h*.5,fb(u,ivec2(8),5,199u));}`,
};
const NOISE_FRAG = `${BAKE_LIB}float st(float v){return clamp((v-.5)*2.1+.5,0.,1.);}void main(){vec2 u=vUv;gl_FragColor=vec4(st(fb(u,ivec2(4),7,5u)),st(fb(u,ivec2(7),6,15u)),st(fb(u,ivec2(16),5,25u)),st(fb(u,ivec2(38),4,35u)));}`;

let shared = null;
/** Bộ texture dùng chung cho land/veg/water (rg = pháp tuyến, b = độ cao, a = sắc độ). */
export function sharedTextures(ctx) {
  if (shared) return shared;
  const r = ctx.renderer, q = ctx.quality ?? 1, N = q === 0 ? 512 : 1024;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', old = r.getRenderTarget(), ac = r.autoClear, tm = r.toneMapping; r.autoClear = true; r.toneMapping = THREE.NoToneMapping;
  const rt = (n, mip) => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mip ? THREE.LinearFilter : THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace }); t.texture.anisotropy = mip ? Math.min(q >= 2 ? 16 : 8, r.capabilities.getMaxAnisotropy()) : 1; return t; };
  const pass = (frag, target, u = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false }); quad.material = m; r.setRenderTarget(target); r.render(sc, cam); m.dispose(); };
  const T = {}, tmp = {};
  const bake = (k, n, str) => {
    tmp[n] ||= rt(n, false); pass(`${BAKE_LIB}${BAKE[k]}void main(){vec2 v=clamp(bake(vUv),0.,1.);float h=v.x*255.;gl_FragColor=vec4(floor(h)/255.,fract(h),v.y,1.);}`, tmp[n]);
    const o = rt(n, true); pass(`precision highp float;varying vec2 vUv;uniform sampler2D t;uniform float n,k;float H(vec2 o){vec2 v=texture2D(t,vUv+o/n).xy;return v.x+v.y/255.;}
      void main(){float a=H(vec2(-1,-1)),b=H(vec2(0,-1)),c=H(vec2(1,-1)),d=H(vec2(-1,0)),e=H(vec2(1,0)),f=H(vec2(-1,1)),g=H(vec2(0,1)),h=H(vec2(1,1));
      vec2 s=vec2(c+2.*e+h-a-2.*d-f,f+2.*g+h-a-2.*b-c)*.125*n*k;vec3 N=normalize(vec3(-s,1.));gl_FragColor=vec4(N.xy*.5+.5,H(vec2(0)),texture2D(t,vUv).z);}`, o, { t: { value: tmp[n].texture }, n: { value: n }, k: { value: str } });
    T[k] = o.texture;
  };
  bake('harrow', N, .020); bake('churn', N, .020); bake('turf', N, .022); bake('rock', N, .16); bake('ripple', 512, .07);
  { const o = rt(512, true); pass(NOISE_FRAG, o); T.macro = o.texture; }
  for (const k in tmp) tmp[k].dispose(); quad.geometry.dispose();
  r.setRenderTarget(old); r.autoClear = ac; r.toneMapping = tm;
  return (shared = T);
}

// ───────────────────────── GLSL dùng chung ─────────────────────────
/** Đặt ánh sáng xuyên lá/cỏ vào vòng lặp đèn của three (đèn nào cũng chạy, có bóng đổ). gTrans = màu truyền sáng, gShade = tự che nắng. */
export const LIGHT_HOOK = /* glsl */`
#include <lights_physical_pars_fragment>
vec3 gTrans=vec3(0.);float gShade=1.,gWrap=0.;
void RE_Direct_Leaf(const in IncidentLight L,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){
  IncidentLight l=L;l.color*=gShade;RE_Direct_Physical(l,p,n,v,cn,m,r);float nl=dot(n,L.direction),vl=max(0.,dot(v,-L.direction));
  r.directDiffuse+=L.color*gTrans*(gWrap*max(0.,(nl+.6)/1.6)*(1.-max(0.,nl))+max(0.,-nl)*.30+(.10+.90*pow(vl,5.))*.42)*RECIPROCAL_PI;}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;
const GROUND = /* glsl */`
uniform sampler2D tTurf,tRock,tMacro,tHarrow,tChurn;uniform float uTime,uWet;uniform vec3 uSunDir;uniform vec2 uPlaza;uniform float uWY;uniform vec2 uPv[4];
float h31(vec2 p){return fract(mod(p.x*7.+p.y*13.+p.x*p.y*3.,10.)/10.+.001);}
float gWater=0.;
#if MAP==1
#define RY 2.
#elif MAP==3
#define RY ((vW.y+.8-uWY)*9./-uWY-9.)
#else
#define RY ((vW.y-uWY)*9./-uWY-9.)
#endif
varying vec3 vW,vWN;varying vec3 vC;
float gR;vec3 gN;float gGrass;
vec3 nrm(vec4 t,float k){vec3 n=vec3(t.xy*2.-1.,0.);n.xy*=k;n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));return n;}
vec3 GRASS_A(){return vec3(.056,.073,.019);}vec3 GRASS_B(){return vec3(.170,.142,.048);}
void ground(inout vec3 col){
  vec3 N=normalize(vWN);float ad=abs(vC.y),s=vC.x,dist=length(vViewPosition);
  vec4 m1=texture2D(tMacro,vW.xz/310.),m2=texture2D(tMacro,vW.zx/83.+.3),m3=texture2D(tMacro,vW.xz/19.);
  vec2 u=vW.xz/2.4;vec4 t=texture2D(tTurf,u),t2=texture2D(tTurf,mat2(.8,.6,-.6,.8)*u*.23+.37);
  float near=1.-smoothstep(40.,130.,dist);
  // cỏ: ô liu -> rơm
  float dry=clamp(.42+(m1.r-.5)*.75+(m2.g-.5)*.6+(m3.b-.5)*.35,0.,1.);
  float tone=mix(t2.a,t.a,.55);vec3 g=mix(GRASS_A(),GRASS_B(),clamp(dry*.75+(tone-.45)*.75,0.,1.));
  g*=mix(.62,1.18,smoothstep(.1,.75,mix(t2.b,t.b,.6)));
  float mown=1.-smoothstep(14.,16.5,ad+(m3.r-.5)*1.4);
  float fw=max(.04,fwidth(s)/6.);float tri=abs(fract(s/12.)-.5)*2.;float st=smoothstep(.5-fw,.5+fw,tri);
  g=mix(g,g*mix(vec3(.84,.88,.82),vec3(1.25,1.22,1.08),st),mown*.85);
  g*=mix(1.,.78,near*(1.-smoothstep(38.,60.,ad)));
  // nền rừng: lá mục
  float fo=smoothstep(392.,425.,s+(m2.r-.5)*40.)*(1.-smoothstep(868.,905.,s+(m2.r-.5)*30.))*smoothstep(15.2,18.5,ad+(m3.g-.5)*3.)*(1.-smoothstep(130.,190.,ad));
  vec3 lit=mix(vec3(.060,.036,.017),vec3(.19,.105,.042),smoothstep(.2,.85,t.a*.6+m3.a*.5));lit=mix(lit,vec3(.055,.07,.02),smoothstep(.52,.75,m3.r)*.7);
  g=mix(g,lit,fo*.88);
  // rừng xa trên sườn núi
  float wood=smoothstep(.36,.72,m1.g*.5+m2.r*.32+m3.r*.18+.03)*smoothstep(75.,150.,ad)*(1.-smoothstep(120.,230.,vW.y+(m2.b-.5)*70.));
  g=mix(g,vec3(.036,.045,.016)*(.55+.9*m3.b),wood*.85);
  gGrass=1.-fo*.8-wood*.4;
#if MAP==1
  { // cát: khô ở trên, ướt sẫm sát mép nước, gợn gió; phía trong là cồn cỏ thưa
    float rp=.5+.5*sin((vW.x*.8+vW.z*.35+m3.r*9.+m2.g*20.)*5.);vec3 sa=mix(vec3(.40,.30,.175),vec3(.64,.53,.355),clamp(m3.g*.5+t.b*.35+m2.r*.3,0.,1.))*(.90+.13*rp*near);
    float wetS=smoothstep(uWY+.75,uWY+.12,vW.y+(m3.r-.5)*.35)*step(0.,vC.y);sa*=mix(1.,.45,wetS);gWater=wetS*.75;
    float gr=(1.-step(0.,vC.y))*smoothstep(24.,60.,ad)*smoothstep(.42,.60,m2.g*.5+m3.r*.5);gr=max(gr,(1.-step(0.,vC.y))*smoothstep(150.,300.,ad)*.85);g=mix(sa,g,gr);gGrass*=gr; }
#elif MAP==2
  { float zone=smoothstep(330.,400.,s)*(1.-smoothstep(1560.,1620.,s));vec3 pv=mix(vec3(.235,.22,.20),vec3(.33,.315,.29),m3.g)*(.80+.3*t.b);vec2 tl=abs(fract(vec2(s,vC.y)/.6)-.5);pv*=1.-.30*smoothstep(.46,.49,max(tl.x,tl.y))*near;
    float sw=smoothstep(12.2,12.5,ad)*(1.-smoothstep(16.6,16.9,ad))*zone;float yard=smoothstep(.40,.58,m2.r*.5+m3.g*.5)*smoothstep(16.9,18.,ad)*(1.-smoothstep(60.,120.,ad))*zone;
    g=mix(g*vec3(.95,1.02,.95),mix(vec3(.20,.145,.09),vec3(.30,.26,.21),m3.r)*(.7+.5*t.b),yard*.85);g=mix(g,pv,sw);gGrass*=1.-max(sw,yard*.85); }
#elif MAP==3
  { // ruộng: ô 34 x 22 m, bờ đất cỏ; lúa xanh, lúa chín, ruộng nước
    float z1=smoothstep(17.,18.,ad)*(1.-smoothstep(500.,800.,ad));if(s<340.||s>1600.)z1*=smoothstep(94.,98.,ad);vec2 q=vec2(s/34.,(ad-17.5)/22.),id=floor(q),f=(fract(q)-.5)*vec2(34.,22.);id.y+=vC.y>0.?0.:40.;
    float ed=min(17.-abs(f.x),11.-abs(f.y))+(m3.g-.5)*.5,k=h31(id);float fld=smoothstep(.45,.75,ed)*z1*(1.-smoothstep(.6,2.5,vW.y));float aw=fwidth(vC.y*3.5);float row=mix(.5+.5*sin(vC.y*22.),.5,clamp(aw*2.,0.,1.));
    vec3 gn=mix(vec3(.042,.085,.012),vec3(.118,.180,.030),row*.55+t.b*.35+m2.r*.25),gd=mix(vec3(.24,.155,.022),vec3(.48,.335,.070),row*.5+t.b*.4+m2.r*.2),wa=vec3(.030,.034,.024);
    vec3 fc=k<.55?gn:k<.8?gd:mix(wa,gn*.7,smoothstep(.55,.8,m3.r)*.5);float wt=k<.8?0.:1.;g=mix(g*vec3(.95,1.1,.8),fc,fld);gWater=wt*fld*(1.-smoothstep(.55,.8,m3.r)*.6);gGrass=mix(gGrass,1.-wt,fld); }
#endif
  vec3 n1=nrm(t,.75*near+.1),dn=vec3(n1.x,0.,n1.y);
  // đất trần
  float slope=1.-N.y;float e=smoothstep(.10,.24,slope+(m3.g-.5)*.16+(m2.b-.5)*.08);e=max(e,smoothstep(.66,1.0,m2.b*.45+m3.r*.3+t.b*.25+.06)*.7*(1.-mown));
  float bank=smoothstep(1.2,-2.5,RY+(m3.r-.5)*3.);e=max(e,bank);
  vec4 r1=texture2D(tRock,vW.xz/5.+.2);
  vec3 ea=mix(vec3(.155,.098,.052),vec3(.26,.18,.105),m3.g*.6+t.b*.4)*(.65+.6*r1.b);
  float peb=bank*smoothstep(-5.5,-8.,RY+(m3.b-.5)*3.);ea=mix(ea,vec3(.17,.16,.145)*(.45+1.1*r1.b),peb);
#if MAP==1
  e*=.0;
#elif MAP==3
  e*=1.-smoothstep(17.,18.,ad)*(1.-bank);
#endif
  // đá
  float rk=smoothstep(.20,.40,slope+(m2.b-.5)*.22+smoothstep(90.,260.,vW.y)*.20)*smoothstep(4.,16.,abs(vW.y-2.));
  if(rk>.01||e>.01||vW.y>60.){
    vec3 w=abs(N);w.y*=.45;w=pow(w,vec3(3.));w/=w.x+w.y+w.z;float S=dist>260.?1./95.:1./17.;
    float lf=smoothstep(180.,340.,dist);
    #define TRI(S) (texture2D(tRock,vW.zy*S)*w.x+texture2D(tRock,vW.xz*S)*w.y+texture2D(tRock,vW.xy*S)*w.z)
    vec4 a=TRI((1./17.)),b=TRI((1./83.)),b3=TRI((1./410.));b=mix(b,b3,.5*lf);vec4 q=mix(a,b,mix(.35,.85,lf));
    vec3 rc=mix(vec3(.10,.088,.076),vec3(.29,.25,.205),clamp(q.b*.75+(b.a-.5)*.7+.05,0.,1.));rc*=.5+.75*smoothstep(.15,.6,q.b);
    rc=mix(rc,vec3(.12,.12,.05),smoothstep(.55,.85,m3.r)*.35*(1.-lf));
    vec2 qn=(q.xy*2.-1.)*1.7;vec3 rn=vec3(qn.x*(w.z+w.y)-0.*w.x,qn.y*(w.x+w.z)*.8,qn.x*w.x+qn.y*w.y);
    col=mix(g,ea,e);col=mix(col,rc,rk);dn=mix(mix(dn,vec3(r1.x*2.-1.,0.,r1.y*2.-1.),e*.8),rn,rk);
    float snow=smoothstep(205.,300.,vW.y+(m2.r-.5)*110.+(b.b-.5)*80.-slope*70.)*smoothstep(.78,.42,slope+(q.b-.4)*.4);
    col=mix(col,vec3(.72,.75,.80),snow);dn*=1.-snow*.6;gGrass*=(1.-e)*(1.-rk)*(1.-snow);
  }else col=g;
  float damp=smoothstep(-7.4,-8.9,RY+(m3.a-.5)*.8);
#if MAP==1
  damp=0.;
#endif
 col*=mix(1.,.42,damp);
  gN=normalize(N+dn);gR=mix(mix(.92,.82,gGrass*.5),.6,damp);gR=mix(gR,.6,uWet*.35);col*=1.-.25*uWet;gR=mix(gR,.07,gWater);gN=normalize(mix(gN,vec3(0.,1.,0.),gWater*.95));
}
#ifdef DIRT
varying float vDip;
float pave(float s){float p=0.;for(int i=0;i<4;i++)p=max(p,smoothstep(uPv[i].x-.8,uPv[i].x+.8,s)*(1.-smoothstep(uPv[i].y-.8,uPv[i].y+.8,s)));return p;}
float rutP(float x){return exp(-x*x*38.);}
void dirt(inout vec3 col){
  float s=vC.x,d=vC.y,ad=abs(d);vec2 cr=vec2(cos(vC.z),sin(vC.z));vec3 Td=vec3(-cr.x,0.,cr.y),Ts=vec3(cr.y,0.,cr.x);
  vec4 m1=texture2D(tMacro,vec2(d,s)/47.),m2=texture2D(tMacro,vec2(d*1.6,s)/13.+.4),m3=texture2D(tMacro,vec2(d,s)/3.1);
  float pr=length(vW.xz-uPlaza);float sd=s>2070.?pr-35.:min(ad-11.35,pr-35.);sd=max(sd,-42.-s);
  if(s>911.5&&s<1008.5)sd=9.;
  sd+=(m2.g-.5)*.6+(m3.a-.5)*.7;float k=1.-smoothstep(-.30,.22,sd);if(k<.004)return;
  vec2 u=vec2(d,s)*.25;
  float ch=clamp(.95-smoothstep(3.,9.5,ad+(m1.g-.5)*6.)*.62+(m2.r-.5)*1.1,0.,1.);ch=max(ch,1.-smoothstep(4.,24.,abs(s-2.)));if(pr<37.)ch=max(ch,.55);
  float dist=length(vViewPosition);
#ifdef HQ
  { vec3 V=normalize(cameraPosition-vW);vec2 vo=vec2(dot(V,Td),dot(V,Ts))/max(V.y,.22);float h0=mix(texture2D(tHarrow,u).b,texture2D(tChurn,u).b,ch);u+=vo*(h0-.55)*.011*(1.-smoothstep(8.,30.,dist)); }
#endif
  vec2 uc=u+vec2(.31,.17)*floor(s/64.);uc=u;
  vec4 A=texture2D(tHarrow,u),B=texture2D(tChurn,uc),B2=texture2D(tChurn,vec2(-u.x,u.y)*.61+vec2(.27,.43));
  float sel=smoothstep(.38,.62,m2.b*.7+m3.g*.3);vec4 Bm=mix(B,vec4(1.-B2.x,B2.yzw),sel);
  float hb=clamp((ch-.5)*1.7+.5+(Bm.b-A.b)*.8,0.,1.);hb=smoothstep(.2,.8,hb);vec4 q=mix(A,Bm,hb);float h=q.b;
  vec4 fd=texture2D(tChurn,u.yx*5.3+.21);float nf=1.-smoothstep(3.,11.,dist);vec3 n=nrm(q,1.25*mix(1.,.22,smoothstep(5.,28.,dist)));n=normalize(n+vec3(fd.xy*2.-1.,0.)*.8*nf);
  // vết xe ngựa ở vạch xuất phát
  float rf=(1.-smoothstep(18.,85.,s+m2.r*30.))*smoothstep(-42.,-34.,s);float rut=0.,ox=0.;
  if(rf>.0){for(int i=0;i<2;i++){float c=i==0?3.1+.7*sin(s*.045)+.25*sin(s*.19):-4.6+.9*sin(s*.037+2.)+.2*sin(s*.23);for(int j=0;j<2;j++){float x=d-c+(j==0?.78:-.78);float r=rutP(x);rut=max(rut,r);ox+=r*x*9.;}}rut*=rf;n=normalize(vec3(n.xy*(1.-.6*rut)+vec2(ox*rf*.55,0.),n.z));}
  // tự đổ bóng theo nắng thấp
  vec2 L2=vec2(dot(uSunDir,Td),dot(uSunDir,Ts))/max(.12,uSunDir.y);float sh=1.,fade=1.-smoothstep(14.,46.,dist);
#ifndef LOWQ
  if(fade>.01){float o=0.;for(int i=1;i<=3;i++){float t=float(i)*.010;vec2 uu=u+L2*t*.25*.9;float hh=mix(texture2D(tHarrow,uu).b,mix(texture2D(tChurn,uu).b,texture2D(tChurn,vec2(-uu.x,uu.y)*.61+vec2(.27,.43)).b,sel),hb);o=max(o,(hh-h)-t*3.6);}sh=1.-fade*.62*smoothstep(.0,.13,o);}
#endif
  sh*=mix(1.,.72,(1.-fade)*hb);
  float moist=clamp(smoothstep(.52,.86,m1.b*.5+m2.r*.35+m3.g*.15)*.7+smoothstep(.45,.2,h)*.35*hb+rut*.5+uWet*.65,0.,1.);
  vec3 dry=mix(vec3(.215,.128,.066),vec3(.375,.250,.142),clamp(q.a*.75+(m2.a-.5)*.4+(m1.r-.5)*.5,0.,1.));
  float lane=texture2D(tMacro,vec2(d*.085,s*.0065)).g+texture2D(tMacro,vec2(d*.23+.4,s*.013)).b*.5-.75;dry*=1.+lane*.55;vec3 wet=mix(vec3(.070,.040,.022),vec3(.125,.078,.045),q.a);vec3 c=mix(dry,wet,moist*.88);
  float stone=smoothstep(.86,.98,q.a);c=mix(c,vec3(.27,.245,.215)*mix(1.,.55,moist),stone*.8);
  c*=mix(.55,1.08,smoothstep(.10,.60,h));c*=1.+nf*(fd.b-.5)*.8;c*=mix(1.,.86,rut);
  float ro=mix(.97,.68,moist*moist);
#if MAP==1
  c=mix(c*vec3(1.25,1.22,1.15),mix(vec3(.36,.27,.155),vec3(.58,.46,.29),q.a)*(.55+.6*h)*(1.-.5*moist),.72);
#elif MAP==3
  c*=vec3(1.10,.92,.80);
#endif
  // đường nhựa kiểu cao tốc: cấp phối đá nhỏ, vạch kẻ, vết bánh xe, mép nứt dần vào đất
  float hole=smoothstep(.015,.075,vDip);float pe=(m2.g-.5)*1.6+(m3.b-.5)*1.1;float pvd=pave(s+pe)*(1.-smoothstep(10.55,10.8,ad+(m3.g-.5)*.25));float edgeP=pvd*(1.-smoothstep(.0,.05,vDip-.012+(m3.g-.5)*.03));
  if(pvd>.0){vec4 gx=texture2D(tChurn,u*3.7);float ag=texture2D(tMacro,vec2(d,s)*1.9).a;float wear=texture2D(tMacro,vec2(d*.09,s*.004)).g;vec3 as=mix(vec3(.036,.037,.040),vec3(.085,.084,.082),clamp(ag*.6+wear*.55-.1,0.,1.));
   float lw=max(.075,fwidth(d)*.7),ls=fwidth(s);float dash=mix(step(fract(s/12.),.5),.5,clamp(ls*.35,0.,1.));float mk=0.;mk=max(mk,(1.-smoothstep(lw,lw+max(.02,fwidth(d)),abs(ad-3.5)))*dash);mk=max(mk,1.-smoothstep(lw,lw+max(.02,fwidth(d)),abs(ad-10.1)));float mid2=(1.-smoothstep(lw,lw+max(.02,fwidth(d)),abs(ad-.16)));
   float rub=.72+.45*smoothstep(.25,.6,ag+m3.r*.35);as=mix(as,vec3(.60,.60,.57)*rub,mk*.9);as=mix(as,vec3(.62,.40,.05)*rub,mid2*.85);
   c=mix(c,as*(1.-.45*uWet),edgeP);ro=mix(ro,mix(.78,.30,uWet),edgeP);n=normalize(mix(n,normalize(vec3((gx.xy*2.-1.)*.16*nf,1.)),edgeP));sh=mix(sh,1.,edgeP); }
  // lòng hố: đất ẩm sẫm, đá dăm lộ ra; miệng hố có viền vỡ
  {float rim=smoothstep(.004,.02,vDip)*(1.-smoothstep(.03,.07,vDip));vec3 rub=mix(vec3(.062,.040,.026),vec3(.20,.165,.125),smoothstep(.45,.8,m3.b*.5+q.a*.5));c=mix(c,rub*(.6+.6*h),hole*.92);c*=1.-.35*rim;c*=1.-.45*smoothstep(.05,.55,vDip);ro=mix(ro,.85,hole);}
  // vũng đọng khi mưa
  float lv=(m1.a*.35+m2.g*.65);float pd=smoothstep(.012,-.018,(h-.5)*.10+lv-(-.02+.40*uWet)-rut*.10)*step(.02,uWet)*(1.-smoothstep(9.,11.,ad))*(1.-edgeP*.75);pd=max(pd,smoothstep(.09,.13,vDip+(h-.5)*.05)*smoothstep(.12,.4,uWet)*(1.-smoothstep(.25,.35,vDip)));
  c=mix(c,vec3(.030,.021,.014),pd*.9);ro=mix(max(ro,.8*pd*(1.-pd)*4.),.045,smoothstep(.75,1.,pd));n=normalize(mix(n,vec3(0.,0.,1.),pd*.97));sh=mix(sh,1.,pd);
  vec3 dn=normalize(Td*n.x+Ts*n.y+normalize(vWN)*n.z);
  // mép: cỏ mọc lấn, đất vụn
  float ek=smoothstep(.35-.3,.65,k+(gGrass>0.?(h-.5)*.6:0.));col=mix(col,c,ek);gN=normalize(mix(gN,dn,ek));gR=mix(gR,ro,ek);gGrass*=1.-ek;gShade=mix(1.,sh,ek);
}
#endif
`;
export const PV = { value: [0, 1, 2, 3].map(() => new THREE.Vector2(-9e3, -9e3)) };
function groundMaterial(U, T, defs) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); defs.MAP = MAPS[MAP].idx; m.defines = { ...m.defines, ...defs };
  const plaza = toWorld(2070, 0);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tTurf: { value: T.turf }, tRock: { value: T.rock }, tMacro: { value: T.macro }, tHarrow: { value: T.harrow }, tChurn: { value: T.churn }, uTime: U.uTime, uWet: U.uWet, uSunDir: U.uSunDir, uPlaza: { value: new THREE.Vector2(plaza[0], plaza[2]) }, uWY: { value: BRIDGE.water }, uPv: PV });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 course;varying vec3 vW,vWN;varying vec3 vC;\n#ifdef DIRT\nattribute float aDip;varying float vDip;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vWN=normal;vC=course;\n#ifdef DIRT\nvDip=aDip;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', LIGHT_HOOK + GROUND)
      .replace('#include <map_fragment>', `gShade=1.;ground(diffuseColor.rgb);
#ifdef DIRT
 dirt(diffuseColor.rgb);
#endif
 gTrans=diffuseColor.rgb*vec3(1.1,1.03,.6)*gGrass*1.15;gWrap=.5;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <aomap_fragment>', '{float sp=mix(mix(1.,.40,smoothstep(.5,.95,gR)),.12,gGrass);reflectedLight.directSpecular*=sp;reflectedLight.indirectSpecular*=sp;\n vec3 ds=reflectedLight.directSpecular;reflectedLight.directSpecular=ds/(1.+max(ds.r,max(ds.g,ds.b))*1.5);ds=reflectedLight.indirectSpecular;reflectedLight.indirectSpecular=ds/(1.+max(ds.r,max(ds.g,ds.b))*.9);}');
  };
  m.customProgramCacheKey = () => 'land' + JSON.stringify(defs);
  return m;
}

// ───────────────────────── lưới địa hình ─────────────────────────
const EDGE = 13, NEAR = 130, STEP = 4;
const DC = [0, 2.75, 5.5, 8.25, 11, EDGE], DO = [EDGE, 16, 20, 25, 31, 38, 47, 58, 72, 90, 110, NEAR], DP = [EDGE, 18, 24, 30, 36, 41, 47, 58, 72, 90, 110, NEAR];
const isPlaza = (s) => s >= 2020 && s <= 2120;
const COLS = [...DO.slice(1).map((v) => -v).reverse(), -EDGE, -11, -8.25, -5.5, -2.75, 0, 2.75, 5.5, 8.25, 11, EDGE, ...DO.slice(1)];
const NC = COLS.length, NR = Math.round((S_MAX - S_MIN) / STEP) + 1, latY = new Float32Array(NC * NR);
const FAR_E = [0, 12, 28, 48, 72, 100, 132, 168, 208, 250, 296, 346, 400, 460, 525, 600, 690, 800, 940, 1120, 1350];
const wpos = (s, d, o) => { const e = s < S_MIN ? s - S_MIN : s > S_MAX ? s - S_MAX : 0; toWorld(s, d, 0, o); o[2] += e; return o; };
const ridge = (x, z) => { let a = .5, r = 0, w = 1; { const q = 1.1 * fbm(x * .9, z * .9 + 5, 3); z += 1.1 * fbm(x * .9 + 3, z * .9, 3); x += q; } for (let i = 0; i < 5; i++) { const v = 1 - Math.abs(2 * noise(x, z) - 1); r += a * v * v * w; w = v; x = x * 2.1 + 7.3; z = z * 2.1 + 3.1; a *= .5; } return r; };
/** Độ cao nhìn thấy: = height() trong 330 m quanh đường, ngoài đó thêm sống núi và khép hai đầu thung lũng. */
function farHeight(x, z) {
  if (MAP !== 'valley') return farOther(x, z);
  let h = height(x, z); const ax = Math.abs(x), far = sm(330, 620, ax), a = sm(2560, 3250, z), b = sm(-420, -1000, z), e = Math.max(a, b); if (far <= 0 && e <= 0) return h;
  const rv = 1 - (1 - sm(60, 130, Math.abs(z - 960))) * 1; const r = ridge(x * .0062 + 2, z * .0062 + 9);
  h += far * rv * ((r - .32) * 105 + (fbm(x * .017, z * .017, 4) - .45) * 46);
  if (e > 0) { const g = 1 - sm(0, 700, ax) * .85; h += a * g * (55 + 150 * ridge(x * .0031 + 5, z * .0031) + 60 * fbm(x * .008, z * .008, 3)) + b * g * (150 + 330 * ridge(x * .0027 + 1, z * .0027 + 4)); }
  return h;
}
/** Núi xa của các bản đồ khác: biển chỉ có núi phía đất liền, đồng lúa có núi đá vôi lẻ, ngoại ô có đồi thấp. */
function farOther(x, z) {
  let h = height(x, z); const ax = Math.abs(x), e = Math.max(sm(2560, 3250, z), sm(-420, -1000, z)), far = sm(330, 620, ax);
  if (MAP === 'beach') { const land = sm(-60, 200, x); return h + land * (far * 80 * ridge(x * .004 + 2, z * .004 + 9) + e * 90 * ridge(x * .0031 + 5, z * .0031)); }
  if (MAP === 'paddy') { const n = noise(x * .0062 + 4, z * .0062 + 1) * .7 + noise(x * .017, z * .017 + 6) * .3, k = sm(.55, .68, n) * sm(300, 480, Math.max(ax, z - 2100, -z)); return h + k * (95 + 90 * noise(x * .004, z * .004 + 3)) * (.8 + .4 * noise(x * .03, z * .03)); }
  return h + (far * 34 + e * 40) * ridge(x * .004 + 2, z * .004 + 9);
}
const chunkN = (x, z, e, out, f = height) => { const a = f(x - e, z), b = f(x + e, z), c = f(x, z - e), d = f(x, z + e), X = (a - b) / (2 * e), Z = (c - d) / (2 * e), l = 1 / Math.hypot(X, 1, Z); out[0] = X * l; out[1] = l; out[2] = Z * l; };
let PD = 0; const P = [], NN = [], FR = {};

/** Độ cao đúng trên lưới tam giác đang vẽ, theo toạ độ đường (|d|<=130). Nhanh hơn height(). */
export function groundAt(s, d) {
  const f = Math.min(NR - 1.001, Math.max(0, (s - S_MIN) / STEP)), i = f | 0, v = f - i; let j = 0; d = Math.min(NEAR - .001, Math.max(-NEAR + .001, d)); while (COLS[j + 1] < d) j++;
  const u = (d - COLS[j]) / (COLS[j + 1] - COLS[j]), a = latY[i * NC + j], b = latY[i * NC + j + 1], c = latY[i * NC + NC + j], e = latY[i * NC + NC + j + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v);
}
// lưới gần sẵn ngay khi import để veg/water dùng được không phụ thuộc thứ tự khởi tạo
let nearPos; const farRows = [];
for (let s = S_MIN; s <= S_MAX; s += 20) { farRows.push(s); if (s >= 900 && s < 1020) farRows.push(s + 8 - (s % 8 ? 0 : 0)); }
function buildNear() {
  nearPos = new Float32Array(NC * NR * 3);
  for (let i = 0; i < NR; i++) { const s = S_MIN + i * STEP, br = s > BRIDGE.s0 && s < BRIDGE.s1, y0 = frame(s, FR).y; for (let j = 0; j < NC; j++) { wpos(s, COLS[j], P); const k = i * NC + j; P[1] = !br && Math.abs(COLS[j]) <= EDGE ? y0 : height(P[0], P[2]); nearPos.set(P, k * 3); latY[k] = P[1]; } }
  // mép ngoài: nắn thẳng giữa các hàng thưa để không hở khe
  for (const j of [0, NC - 1]) for (let r = 0; r + 1 < farRows.length; r++) { const i0 = (farRows[r] - S_MIN) / STEP, i1 = (farRows[r + 1] - S_MIN) / STEP; for (let i = i0 + 1; i < i1; i++) for (let c = 0; c < 3; c++) { const t = (i - i0) / (i1 - i0), k = (i * NC + j) * 3; nearPos[k + c] = nearPos[(i0 * NC + j) * 3 + c] * (1 - t) + nearPos[(i1 * NC + j) * 3 + c] * t; } latY[0] = latY[0]; }
  for (let i = 0; i < NR; i++) for (const j of [0, NC - 1]) latY[i * NC + j] = nearPos[(i * NC + j) * 3 + 1];
}
function geo(pos, nor, crs) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('course', new THREE.BufferAttribute(crs, 3)); return g; }
function part(base, idx) { const g = new THREE.BufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); const b = new THREE.Box3(), v = new THREE.Vector3(), p = base.attributes.position; for (const i of idx) b.expandByPoint(v.fromBufferAttribute(p, i)); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return g; }

export async function create(ctx) {
  buildNear(); const { U } = ctx, T = sharedTextures(ctx), group = new THREE.Group(); group.name = 'land'; let q = ctx.quality ?? 1;
  const defs = () => (q >= 2 ? { HQ: 1 } : q === 0 ? { LOWQ: 1 } : {});
  const mats = { land: groundMaterial(U, T, {}), dirt: groundMaterial(U, T, { DIRT: 1, ...defs() }) };
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.castShadow = false; o.matrixAutoUpdate = false; group.add(o); return o; };
  let base0, chunks = [];
  // gần
  {
    const n = NC * NR, nor = new Float32Array(n * 3), crs = new Float32Array(n * 3);
    for (let i = 0; i < NR; i++) { const s = S_MIN + i * STEP; const yaw = frame(s, FR).yaw, pit = FR.pitch; for (let j = 0; j < NC; j++) { const k = i * NC + j, d = COLS[j]; if (Math.abs(d) < EDGE + 4 && !(s > 900 && s < 1020)) { NN[0] = Math.sin(yaw) * Math.sin(pit); NN[1] = Math.cos(pit); NN[2] = Math.cos(yaw) * Math.sin(pit); } else chunkN(nearPos[k * 3], nearPos[k * 3 + 2], Math.abs(d) > 60 ? 6 : 2.2, NN); nor.set(NN, k * 3); crs[k * 3] = s; crs[k * 3 + 1] = d; crs[k * 3 + 2] = yaw; } }
    const base = base0 = geo(nearPos, nor, crs), CH = 50; base.setAttribute('aDip', new THREE.BufferAttribute(new Float32Array(n), 1)); const jE = COLS.indexOf(-EDGE), jF = COLS.indexOf(EDGE), j41a = COLS.indexOf(-38), j41b = COLS.indexOf(38);
    for (let c = 0; c * CH < NR - 1; c++) {
      const A = [], B = []; for (let i = c * CH; i < Math.min(NR - 1, (c + 1) * CH); i++) { const s = S_MIN + i * STEP, pz = isPlaza(s); for (let j = 0; j < NC - 1; j++) { const a = i * NC + j, b = a + 1, e = a + NC, f = e + 1, dirt = pz ? j >= j41a && j < j41b : j >= jE && j < jF && !(s >= BRIDGE.s0 && s < BRIDGE.s1) && s >= -56; (dirt ? A : B).push(a, b, e, b, f, e); } }
      if (A.length) { const g = part(base, A); add(g, mats.dirt, 'dirt' + c); chunks.push({ g, full: g.index.array.slice(), used: false }); } if (B.length) add(part(base, B), mats.land, 'near' + c);
    }
  }
  // xa: mỗi bên một dải, cộng hai đầu thung lũng
  {
    const strip = (rows, cols, fn, name, split) => {
      const R = rows.length, C = cols.length, pos = new Float32Array(R * C * 3), nor = new Float32Array(R * C * 3), crs = new Float32Array(R * C * 3);
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const k = (i * C + j) * 3; fn(rows[i], cols[j], P, NN); pos.set(P, k); nor.set(NN, k); crs[k] = rows[i]; crs[k + 1] = PD; }
      const base = geo(pos, nor, crs); for (let r0 = 0; r0 < R - 1; r0 += split) { const I = []; for (let i = r0; i < Math.min(R - 1, r0 + split); i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, e = a + C, f = e + 1; if ((i + j) & 1) I.push(a, b, e, b, f, e); else I.push(a, b, f, a, f, e); } add(part(base, I), mats.land, name + r0); }
    };
    const O = [], zc = (s) => { wpos(s, 0, O); return O[2]; };
    for (const sg of [-1, 1]) {
      const cols = sg > 0 ? FAR_E : [...FAR_E].reverse();
      strip(farRows, cols, (s, e, p, n) => { wpos(s, sg * NEAR, p); const t = e / 1350, z1 = zc(s); p[0] -= sg * e; if (e > 0) { p[2] += (z1 - p[2]) * t; p[2] += e > 30 ? (noise(e * .37, s * .05) - .5) * 9 : 0; } p[1] = farHeight(p[0], p[2]); if (e === 0) { const i = (s - S_MIN) / STEP; p[1] = latY[i * NC + (sg > 0 ? NC - 1 : 0)]; } PD = sg * (NEAR + e); chunkN(p[0], p[2], e < 40 ? 6 : 13, n, farHeight); }, sg > 0 ? 'farR' : 'farL', 44);
    }
    const all = [...FAR_E.slice(1).map((e) => -NEAR - e).reverse(), ...COLS.filter((c) => c === 0 || Math.abs(c) >= EDGE), ...FAR_E.slice(1).map((e) => NEAR + e)], all2 = [...FAR_E.slice(1).map((e) => -NEAR - e).reverse(), ...COLS, ...FAR_E.slice(1).map((e) => NEAR + e)];
    const back = [-1500, -1330, -1180, -1050, -935, -835, -745, -665, -590, -520, -455, -395, -340, -290, -245, -205, S_MIN], front = [S_MAX, 2310, 2365, 2425, 2490, 2560, 2630, 2705, 2780, 2860, 2945, 3035, 3135, 3250, 3390, 3560];
    const end = (rows, name) => strip(rows, all2, (s, d, p, n) => { wpos(s, d, p); if (Math.abs(d) > NEAR + 30 && (s === S_MIN || s === S_MAX)) p[2] += (noise((Math.abs(d) - NEAR) * .37, s * .05) - .5) * 9; p[1] = farHeight(p[0], p[2]); if (Math.abs(d) <= NEAR && (s === S_MIN || s === S_MAX)) p[1] = latY[(s === S_MIN ? 0 : NR - 1) * NC + COLS.indexOf(d)]; PD = d; chunkN(p[0], p[2], Math.abs(d) < 60 && s > -200 && s < 2300 ? 3 : 13, n, farHeight); }, name, 40);
    end(back, 'back'); end(front, 'front');
  }

  // cục đất và sỏi thật quanh máy quay
  const L = 28, clodMat = new THREE.MeshStandardMaterial({ roughness: .97 }), cu = { uO: { value: new THREE.Vector3() }, uTs: { value: new THREE.Vector3() }, uTd: { value: new THREE.Vector3() }, uS: { value: 0 } };
  clodMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cu, { uWet: U.uWet, uPv: PV });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aP;attribute vec4 aQ;uniform vec3 uO,uTs,uTd;uniform float uS;uniform vec2 uPv[4];varying float vT;varying float vH;
      mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.)*mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x);}`)
      .replace('#include <beginnormal_vertex>', 'mat3 rm=rot(aQ.xyz);vec3 objectNormal=rm*normal;')
      .replace('#include <begin_vertex>', `float ds=mod(aP.x-uS,${L}.)-${(L * .36).toFixed(1)};float wS=uS+ds;float ok=step(-40.,wS)*step(wS,2060.)*(1.-step(911.,wS)*step(wS,1009.))*smoothstep(${(L * .64).toFixed(1)},${(L * .45).toFixed(1)},ds);
      for(int i=0;i<4;i++)ok*=1.-step(uPv[i].x,wS)*step(wS,uPv[i].y)*.96;vec3 lp=rm*(position*vec3(1.,.72,1.15))*aP.z*ok;vT=aQ.w;vH=position.y;vec3 transformed=uO+uTs*ds+uTd*aP.y+lp+vec3(0.,aP.z*.18-.02*(1.-ok),0.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT,vH;uniform float uWet;').replace('#include <map_fragment>', 'diffuseColor.rgb=vT>.95?vec3(.30,.27,.235):mix(vec3(.17,.10,.052),vec3(.34,.225,.13),vT);diffuseColor.rgb*=(.65+.35*vH)*mix(1.,.5,uWet);' + (MAP === 'beach' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.40,.26),.7);' : '')); };
  let clods = null; const makeClods = () => {
    if (clods) { group.remove(clods); clods.geometry.dispose(); clods = null; } if (q === 0) return; const n = [0, 2200, 6000, 11000][q], r = rng(77);
    const ico = new THREE.OctahedronGeometry(1, 0), p = ico.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .5 * noise(x * 2.1 + 9, y * 2.1 + z * 3.3 + 7); p.setXYZ(i, x * k, y * k, z * k); } ico.computeVertexNormals();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', p); g.setAttribute('normal', ico.attributes.normal); const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const d = (r() + r() + r() - 1.5) / 1.5 * 11.2; a.set([r() * L, d, .005 + .024 * Math.pow(r(), 4), 0], i * 4); b.set([r() * 6.28, r() * 6.28, r() * 6.28, r()], i * 4); }
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n; clods = new THREE.Mesh(g, clodMat); clods.frustumCulled = false; clods.receiveShadow = true; clods.name = 'clods'; group.add(clods);
  }; makeClods();

  // vũng nước (chướng ngại)
  const MAXP = 64, pudG = new THREE.InstancedBufferGeometry(); { const g = new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2); pudG.setIndex(g.index); for (const k of ['position', 'normal', 'uv']) pudG.setAttribute(k, g.attributes[k]); }
  const pM = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4), pS = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4); pudG.setAttribute('aP', pM); pudG.setAttribute('aS', pS); pudG.instanceCount = 0;
  const pudM = new THREE.MeshStandardMaterial({ roughness: .04, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, envMapIntensity: 1.15 });
  pudM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { tMacro: { value: T.macro }, tRip: { value: T.ripple }, tChurn: { value: T.churn }, uTime: U.uTime, uWind: U.uWind, uWet: U.uWet });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP,aS;varying vec2 vL;varying vec4 vS;varying vec3 vW;').replace('#include <begin_vertex>', 'vL=position.xz*(aS.xy+.9);vS=aS;float c=cos(aP.w),s=sin(aP.w);vec3 transformed=aP.xyz+vec3(c*vL.x+s*vL.y,-tan(aS.z)*vL.y,-s*vL.x+c*vL.y);vW=transformed;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;varying vec4 vS;varying vec3 vW;uniform sampler2D tMacro,tRip,tChurn;uniform float uTime,uWet;uniform vec3 uWind;float pW,pR;vec4 pC;')
      .replace('#include <map_fragment>', `vec4 a=texture2D(tMacro,vL/5.3+vS.w),b=texture2D(tMacro,vL/1.7+vS.w*3.);pC=texture2D(tChurn,vL*.25+vS.w);
      float r=length(vL/vS.xy);float sd=(r-1.)*min(vS.x,vS.y)+(a.r-.5)*.75+(b.g-.5)*.34+(pC.b-.5)*.30;pW=smoothstep(.035,-.035,sd+.12);pR=smoothstep(.62,.0,sd);
      diffuseColor.rgb=mix(vec3(.050,.030,.017)*(.5+pC.b),mix(vec3(.050,.034,.021),vec3(.016,.012,.009),smoothstep(0.,-.7,sd)),pW);diffuseColor.a=max(pW*.97,pR*.72);if(diffuseColor.a<.01)discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.05,smoothstep(.5,1.,pW));')
      .replace('#include <normal_fragment_maps>', `vec2 rp=texture2D(tRip,vW.xz*.55+uTime*vec2(.03,.05)).xy+texture2D(tRip,vW.zx*.9-uTime*.04).xy-1.;vec2 n2=mix((pC.xy*2.-1.)*.25,rp*(.05+.05*min(1.,length(uWind)*.1)+.2*uWet),pW);normal=normalize((viewMatrix*vec4(n2.x,1.,n2.y,0.)).xyz);`); };
  const pud = new THREE.Mesh(pudG, pudM); pud.frustumCulled = false; pud.receiveShadow = true; pud.visible = false; pud.renderOrder = 1; pud.name = 'puddles'; group.add(pud);
  // ổ gà và hố sụt là hình khối thật: bỏ các ô lưới thô quanh hố, thay bằng miếng lưới mịn khớp mép rồi ấn lõm xuống
  let holes = null;
  function carve(list) {
    if (holes) { group.remove(holes); holes.geometry.dispose(); holes = null; } for (const c of chunks) if (c.used) { c.g.index.array.set(c.full); c.g.index.needsUpdate = true; c.used = false; }
    const H = (list || []).filter((o) => o.type !== 'puddle'); if (!H.length) return; const jE = COLS.indexOf(-EDGE), jF = COLS.indexOf(EDGE), cells = new Map();
    for (const o of H) { const i0 = Math.floor((o.s - o.len / 2 - S_MIN - .1) / STEP), i1 = Math.floor((o.s + o.len / 2 - S_MIN + .1) / STEP), a = o.d - o.w / 2 - .1, b = o.d + o.w / 2 + .1; for (let i = i0; i <= i1; i++) for (let j = jE; j < jF; j++) if (COLS[j + 1] > a && COLS[j] < b) cells.set(i * NC + j, o.type === 'sinkhole' && !cells.has(i * NC + j) ? 16 : 26); }
    for (const c of chunks) { const I = c.g.index.array; for (let k = 0; k < c.full.length; k += 6) if (cells.has(c.full[k])) { I.fill(c.full[k], k, k + 6); c.used = true; } if (c.used) c.g.index.needsUpdate = true; }
    const pos = [], nor = [], crs = [], dp = [], ix = [], nr = base0.attributes.normal.array, cr = base0.attributes.course.array, A = [];
    for (const [k, n] of cells) { const q = [k, k + 1, k + NC, k + NC + 1], b = pos.length / 3, s0 = cr[k * 3], d0 = cr[k * 3 + 1], ds = STEP, dd = cr[k * 3 + 4] - d0, near = H.filter((o) => Math.abs(o.s - s0 - 2) < o.len / 2 + 3 && Math.abs(o.d - d0 - dd / 2) < o.w / 2 + 2);
      const D = (s, d) => { let h = dip(near, s, d); return h < 0 ? h * (1 + .35 * (noise(s * 3.1, d * 3.1) - .5)) : 0; };
      for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) { const U1 = u / n, V1 = v / n, tri = U1 + V1 <= 1, w = tri ? [1 - U1 - V1, U1, V1, 0] : [0, 1 - V1, 1 - U1, U1 + V1 - 1]; A.fill(0); for (let e = 0; e < 3; e++) { A[e] = A[e + 3] = A[e + 6] = 0; for (let c = 0; c < 4; c++) { A[e] += nearPos[q[c] * 3 + e] * w[c]; A[e + 3] += nr[q[c] * 3 + e] * w[c]; A[e + 6] += cr[q[c] * 3 + e] * w[c]; } }
        const s = s0 + V1 * ds, d = d0 + U1 * dd, h = D(s, d), E = .08, gs = (D(s + E, d) - D(s - E, d)) / (2 * E), gd = (D(s, d + E) - D(s, d - E)) / (2 * E), cy = Math.cos(A[8]), sy = Math.sin(A[8]);
        pos.push(A[0], A[1] + h, A[2]); const nx = A[3] - gs * sy + gd * cy, nz = A[5] - gs * cy - gd * sy, l = Math.hypot(nx, A[4], nz); nor.push(nx / l, A[4] / l, nz / l); crs.push(s, d, A[8]); dp.push(-h); }
      const W1 = n + 1; for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const a = b + v * W1 + u; ix.push(a, a + 1, a + W1, a + 1, a + W1 + 1, a + W1); } }
    const g = geo(new Float32Array(pos), new Float32Array(nor), new Float32Array(crs)); g.setAttribute('aDip', new THREE.BufferAttribute(new Float32Array(dp), 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); holes = new THREE.Mesh(g, mats.dirt); holes.name = 'holes'; holes.frustumCulled = false; holes.receiveShadow = true; holes.matrixAutoUpdate = false; group.add(holes);
  }
  function setObstacles(list, pave) {
    PV.value.forEach((v, i) => v.set(pave?.[i]?.[0] ?? -9e3, pave?.[i]?.[1] ?? -9e3)); carve(list);
    let n = 0; for (const o of list || []) { if (o.type !== 'puddle' || n >= MAXP) continue; const f = frame(o.s, FR); toWorld(o.s, o.d, .012, P); pM.setXYZW(n, P[0], P[1], P[2], f.yaw); pS.setXYZW(n, Math.max(.5, (o.w || 3) / 2), Math.max(.6, (o.len || 3) / 2), f.pitch, (o.s * .137 + o.d * .311) % 1); n++; }
    pudG.instanceCount = n; pud.visible = n > 0; pM.needsUpdate = pS.needsUpdate = true;
  }

  // vệt gió thổi xuôi trên mặt đất
  const MG = 8, SEG = 40, gP = new Float32Array(MG * (SEG + 1) * 6), gU = new Float32Array(MG * (SEG + 1) * 8), gI = []; for (let g = 0; g < MG; g++) for (let i = 0; i < SEG; i++) { const a = (g * (SEG + 1) + i) * 2; gI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const gG = new THREE.BufferGeometry(); gG.setAttribute('position', new THREE.BufferAttribute(gP, 3)); gG.setAttribute('aG', new THREE.BufferAttribute(gU, 4)); gG.setIndex(gI); gG.setDrawRange(0, 0);
  const gM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  gM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { tMacro: { value: T.macro }, uTime: U.uTime, uSunColor: U.uSunColor, uPv: PV });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aG;varying vec4 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG;uniform sampler2D tMacro;uniform float uTime;uniform vec3 uSunColor;uniform vec2 uPv[4];').replace('#include <map_fragment>', `
      float s=vG.x,d=vG.y,w=vG.z,e=vG.w;float sway=.16*sin(s*.11-uTime*1.3)+.06*sin(s*.31-uTime*2.2);float x=d+sway*(1.-abs(d));
      float a=texture2D(tMacro,vec2(x*w*.15,s*.0085-uTime*.17)).b,b=texture2D(tMacro,vec2(x*w*.36+.3,s*.021-uTime*.38)).g,c=texture2D(tMacro,vec2(x*w*.05+.6,s*.006-uTime*.10)).r;
      float k=smoothstep(.46,.86,a*.62+b*.45)*(.45+.8*c)+smoothstep(.66,.95,b*.8+a*.25)*.5;k*=smoothstep(1.,.55,abs(d))*smoothstep(0.,.10,e)*smoothstep(1.,.88,e);
      float ed=exp(-pow((abs(d)-.80)/.06,2.))*smoothstep(.45,.75,a)*smoothstep(0.,.1,e)*smoothstep(1.,.88,e);
      diffuseColor.rgb=vec3(.62,.50,.34)*(.25+.16*uSunColor);diffuseColor.a=clamp(k*.36+ed*.22+.035*smoothstep(1.,.6,abs(d))*smoothstep(0.,.1,e)*smoothstep(1.,.88,e),0.,.5);for(int i=0;i<4;i++)diffuseColor.a*=1.-.72*step(uPv[i].x,s)*step(s,uPv[i].y);`); };
  const gust = new THREE.Mesh(gG, gM); gust.frustumCulled = false; gust.visible = false; gust.renderOrder = 2; gust.name = 'gusts'; group.add(gust);
  function setGusts(list) {
    let n = 0; for (const o of list || []) { if (n >= MG) break; const w = o.w || 4; for (let i = 0; i <= SEG; i++) { const t = i / SEG, s = o.s0 + (o.s1 - o.s0) * t; for (let k = 0; k < 2; k++) { const v = (n * (SEG + 1) + i) * 2 + k; toWorld(s, o.d + (k - .5) * w, .03, P); gP.set(P, v * 3); gU[v * 4] = s; gU[v * 4 + 1] = k * 2 - 1; gU[v * 4 + 2] = w * .5; gU[v * 4 + 3] = t; } } n++; }
    gG.setDrawRange(0, n * SEG * 6); gust.visible = n > 0; gG.attributes.position.needsUpdate = gG.attributes.aG.needsUpdate = true;
  }

  const C2 = {};
  return {
    group, setObstacles, setGusts, textures: T,
    update(dt, t, st) {
      const c = U.uCam.value; // cục đất bám theo máy quay
      if (clods) { toCourseCached(c.x, c.z, C2, st?.focusS ?? U.uFocusS.value); const s = Math.min(2070, Math.max(-60, C2.s)); frame(s, FR); cu.uS.value = s; cu.uO.value.set(FR.x, FR.y, FR.z); const cp = Math.cos(FR.pitch); cu.uTs.value.set(Math.sin(FR.yaw) * cp, -Math.sin(FR.pitch), Math.cos(FR.yaw) * cp); cu.uTd.value.set(-Math.cos(FR.yaw), 0, Math.sin(FR.yaw)); clods.visible = Math.abs(C2.d) < 40 && c.y - FR.y < 14; }
    },
    setQuality(v) { if (v === q) return; q = v; const m = groundMaterial(U, T, { DIRT: 1, ...defs() }); group.traverse((o) => { if (o.material === mats.dirt) o.material = m; }); mats.dirt.dispose(); mats.dirt = m; makeClods(); },
  };
}
// (x,z) -> (s,d) rẻ: lặp từ s gần đúng, không cấp phát
const F2 = {};
export function toCourseCached(x, z, o, s0 = 0) { let s = Math.min(S_MAX, Math.max(S_MIN, s0)); for (let k = 0; k < 6; k++) { frame(s, F2); s += (x - F2.x) * Math.sin(F2.yaw) + (z - F2.z) * Math.cos(F2.yaw); } frame(s, F2); o.s = s; o.d = -(x - F2.x) * Math.cos(F2.yaw) + (z - F2.z) * Math.sin(F2.yaw); return o; }
