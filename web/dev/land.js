import * as THREE from 'three'; import { frame, toWorld } from '../src/course.js';
import * as land from '../src/land.js'; import * as veg from '../src/veg.js'; import * as water from '../src/water.js';
const Q = +(new URLSearchParams(location.search).get('q') ?? 1);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true }); renderer.setSize(innerWidth, innerHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMappingExposure = .8; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 4000); const sun = new THREE.Vector3(-.25, .28, 1).normalize();
scene.fog = new THREE.FogExp2(0xd9a878, .00085);
const sky = new THREE.Mesh(new THREE.SphereGeometry(3500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: sun } }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 v;uniform vec3 s;void main(){vec3 d=normalize(v);float c=max(0.,dot(d,s));vec3 z=mix(vec3(.75,.42,.22),vec3(.13,.22,.38),pow(max(0.,d.y),.45));z=mix(z,vec3(.12,.13,.17),smoothstep(.2,-.8,d.z)*.7);z+=vec3(1.,.55,.2)*(pow(c,8.)*.5+pow(c,60.)*1.2)+vec3(1.,.8,.5)*smoothstep(.9994,.9998,c)*30.;if(d.y<0.)z*=mix(1.,.25,min(1.,-d.y*6.));gl_FragColor=vec4(z,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
scene.add(sky); { const es = new THREE.Scene(); es.add(sky.clone()); const tm = renderer.toneMapping; renderer.toneMapping = 0; scene.environment = new THREE.PMREMGenerator(renderer).fromScene(es, 0, .1, 4000).texture; renderer.toneMapping = tm; scene.environmentIntensity = .55; }
const dl = new THREE.DirectionalLight(new THREE.Color(1, .74, .46), 4.6); dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); dl.shadow.bias = -.0006; dl.shadow.normalBias = .08; scene.add(dl, dl.target, new THREE.HemisphereLight(0x9db4d6, 0x6b5136, .55));
const v = (x) => ({ value: x }), U = { uTime: v(3), uWind: v(new THREE.Vector3(1.5, 0, 5)), uStorm: v(0), uFlash: v(0), uWet: v(0), uSunDir: v(sun), uSunColor: v(new THREE.Vector3(4.6, 3.4, 2.1)), uCam: v(new THREE.Vector3()), uFocusS: v(0) };
const ctx = { renderer, scene, camera, quality: Q, U };
const mods = {}; for (const [n, m] of Object.entries({ land, veg, water })) { const t0 = performance.now(); mods[n] = await m.create(ctx); scene.add(mods[n].group); console.log(n, 'ms', (performance.now() - t0).toFixed(0)); }
mods.land.setObstacles([{ type: 'puddle', s: 47, d: -3, w: 4, len: 5 }, { type: 'puddle', s: 270, d: 2, w: 5, len: 4 }, { type: 'puddle', s: 880, d: -4, w: 4, len: 4 }]);
mods.land.setGusts([{ s0: 60, s1: 140, d: 3, w: 5 }, { s0: 1210, s1: 1290, d: -4, w: 5 }]);
window.M = mods; window.U = U; window.ctx = ctx;
/** s, d, h: vị trí; o: {yaw,pitch,fov,wet,look:[s,d,h]} */
window.view = (s, d = 0, h = 2.5, o = {}) => {
  const p = toWorld(s, d, h); camera.position.set(...p); camera.fov = o.fov || 58; camera.updateProjectionMatrix(); const l = o.look ? toWorld(...o.look) : toWorld(s + 30, d * .8, h - (o.drop ?? 2)); camera.lookAt(...l); camera.updateMatrixWorld();
  U.uCam.value.copy(camera.position); U.uFocusS.value = s; U.uWet.value = o.wet || 0; sky.position.copy(camera.position); const c = toWorld(s + 45, 0, 0); dl.target.position.set(...c); dl.position.set(c[0] + sun.x * 200, c[1] + sun.y * 200, c[2] + sun.z * 200); dl.target.updateMatrixWorld();
  const t0 = performance.now(); for (const k in mods) mods[k].update(.016, U.uTime.value, { focusS: s }); const t1 = performance.now(); for (const k in mods) if (o.only && !o.only.includes(k)) mods[k].group.visible = false; else mods[k].group.visible = true;
  renderer.info.reset(); renderer.render(scene, camera); renderer.getContext().finish(); return `s=${s} calls=${renderer.info.render.calls} tris=${renderer.info.render.triangles} upd=${(t1 - t0).toFixed(1)}`;
};
view(30); window.READY = true;
window.showAtlas = (k = 'map') => { const m = mods.veg.atlas[k].mipmaps[1], c = document.createElement('canvas'); c.width = c.height = m.width; const x = c.getContext('2d'); x.putImageData(new ImageData(new Uint8ClampedArray(m.data), m.width, m.height), 0, 0); c.style = 'position:fixed;inset:0;z-index:9;background:#789;height:100vh'; document.body.append(c); };
window.eachMat = (f) => { const S = new Set(); scene.traverse((o) => o.material && S.add(o.material)); S.forEach(f); };
window.stat = (s) => { const a = view(s); dl.castShadow = false; const b = view(s); dl.castShadow = true; const by = {}; scene.traverse((o) => { if (o.isMesh && o.visible && o.geometry.index) { const n = (o.isInstancedMesh ? o.count : o.geometry.instanceCount ?? 1); const k = o.name.replace(/\d+$/, ''); by[k] = (by[k] || 0) + (o.geometry.index?.count ?? 0) / 3 * (isFinite(n) ? n : 1) | 0; } }); return a + ' | noshadow ' + b + ' ' + JSON.stringify(by); };
