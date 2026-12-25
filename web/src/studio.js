// Phòng chụp kiểu bản vẽ kỹ thuật (blueprint): lưới ô ly quanh con ngựa, xoay tự do, chụp ảnh và quay video ngắn nhiều góc.
import * as THREE from 'three';
import { fogP } from './atmosphere.js';

const PI = Math.PI, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Góc máy: yaw 0 = nhìn thẳng mặt, r = khoảng cách, y/z = điểm nhìn. */
export const ANGLES = { three: { n: 'Chéo', yaw: -.75, pitch: .10, r: 5.2, y: 1.16, z: .12 }, side: { n: 'Bên hông', yaw: -PI / 2, pitch: .04, r: 5.4, y: 1.16, z: .1 }, front: { n: 'Trước', yaw: 0, pitch: .04, r: 5, y: 1.25, z: .3 }, back: { n: 'Sau', yaw: PI, pitch: .10, r: 5, y: 1.15, z: -.2 }, top: { n: 'Trên', yaw: -1.2, pitch: 1.05, r: 5.8, y: 1, z: .15 }, face: { n: 'Cận mặt', yaw: -.85, pitch: .03, r: 2.3, y: 1.92, z: 1.35 } };
/** Góc phụ cho các thẻ chỉnh sửa, không hiện trong danh sách góc máy. */
export const CLOSE = { legs: { yaw: -1.0, pitch: .10, r: 3.0, y: .48, z: .05 }, mane: { yaw: -1.15, pitch: .16, r: 3.0, y: 1.9, z: .95 } };
export const POSES = { idle: ['Đứng', 0], walk: ['Đi bước', 1.7], trot: ['Chạy kiệu', 4], gallop: ['Phi', 15.5] };
export const RATIOS = { wide: ['Ngang 16:9', 1280, 720], tall: ['Dọc 9:16', 720, 1280], box: ['Vuông', 1080, 1080] };
export const LUX = .88, CLIP = 12;                                             // giây
/** Kịch bản video: [góc đầu, góc cuối, số giây] */
const CUTS = [[{ ...ANGLES.three, yaw: -1.25, r: 6 }, { ...ANGLES.three, yaw: -.45, r: 4.7 }, 2.6], [{ ...ANGLES.face, yaw: -1.15 }, { ...ANGLES.face, yaw: -.45, r: 2 }, 2.2], [{ ...ANGLES.side, z: -.7, r: 4.4 }, { ...ANGLES.side, z: .8, r: 4.4 }, 2.2], [{ ...ANGLES.back, yaw: 2.6 }, { ...ANGLES.back, yaw: 3.5 }, 1.8], [ANGLES.three, { ...ANGLES.three, yaw: 1.1, pitch: .5, r: 6.2 }, 3.2]];

// Tường và sàn nhận đúng cái đèn đang chiếu con ngựa: vũng sáng ấm dưới chân, tường xa chìm dần, nên ngựa và phòng cùng một ánh sáng.
const KEY = new THREE.Vector3(-4.2, 6.4, 4.4), WARM = [1, .955, .89];
const GRID = /* glsl */`varying vec3 vP; varying vec3 vN; uniform vec3 uO, uKey;
 float ln( vec2 p, float w ) { vec2 e = max( fwidth( p ), 1e-5 ), a = abs( fract( p - .5 ) - .5 ), l = 1. - smoothstep( e * w * .5, e * ( w * .5 + 1. ), a ); l *= 1. - smoothstep( .25, .6, e ); return max( l.x, l.y ); }
 void main() { vec3 n = abs( vN ); vec2 q = n.y > .5 ? vP.xz : n.x > .5 ? vP.zy : vP.xy;
  float fine = ln( q * 10., .6 ) * .13, mid = ln( q * 2., 1. ) * .28, big = ln( q * .5, 1.6 ) * .45, l = max( fine, max( mid, big ) );
  vec3 base = mix( vec3( .034, .105, .29 ), vec3( .34, .52, .82 ), l ), P = vP - uO, L = uKey - P; float d2 = dot( L, L ); L /= sqrt( d2 );
  float cone = smoothstep( .80, .985, dot( -L, normalize( vec3( 0., .7, 0. ) - uKey ) ) ), key = max( dot( -vN, L ), 0. ) * cone * 78. / d2, far = 1. - .5 * smoothstep( 3., 13., length( P ) );
  float under = 1. - .38 * smoothstep( 1.5, .2, length( P.xz * vec2( 1.5, .8 ) ) ) * step( .5, n.y ) * step( P.y, .5 );
  gl_FragColor = vec4( base * ( .44 * far * under + key * vec3( 1., .955, .89 ) ), 1. ); }`;

export function createStudio(W) {
  const { ctx, camera: C, horses, post, renderer } = W, U = ctx.U, scene = new THREE.Scene(), rig = new THREE.Group(), pp = post.params; scene.fog = new THREE.FogExp2(0, 0); scene.add(rig);
  // cùng số đèn với cảnh đua để dùng lại shader đã biên dịch
  const sun = new THREE.DirectionalLight(new THREE.Color(...WARM), 2.7), hemi = new THREE.HemisphereLight(0xb4c8ee, 0x3a5890, .5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.position.copy(KEY); rig.add(sun, sun.target, hemi);
  const u = { uO: { value: new THREE.Vector3() }, uKey: { value: KEY } }, gm = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: 'varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4( position, 1. ); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: GRID });
  const room = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 26), gm); room.position.y = 6; rig.add(room);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: .55, color: 0x020a20, fog: false })); sh.rotation.x = -PI / 2; sh.position.y = .004; sh.receiveShadow = true; rig.add(sh);
  // vòng chia độ dưới chân và thước đo chiều cao
  const L = [], seg = (...p) => L.push(...p), R = 1.95; for (let i = 0; i < 96; i++) { const a = i / 96 * 2 * PI, b = (i + 1) / 96 * 2 * PI; seg(Math.sin(a) * R, .01, Math.cos(a) * R, Math.sin(b) * R, .01, Math.cos(b) * R); } for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, k = i % 6 ? .05 : .15; seg(Math.sin(a) * R, .01, Math.cos(a) * R, Math.sin(a) * (R + k), .01, Math.cos(a) * (R + k)); }
  const rx = 1.35, rz = -1.35; seg(rx, 0, rz, rx, 2.5, rz); for (let i = 0; i <= 25; i++) { const k = i % 5 ? .05 : .13; seg(rx, i / 10, rz, rx + k * .7, i / 10, rz - k * .7); } seg(0, .01, 2.05, 0, .01, 2.6, 0, .01, 2.6, .09, .01, 2.44, 0, .01, 2.6, -.09, .01, 2.44);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .8, fog: false })); lines.frustumCulled = false; rig.add(lines);
  for (let i = 1; i <= 5; i++) { const c = document.createElement('canvas'); c.width = 192; c.height = 64; const x = c.getContext('2d'); x.font = '500 40px "VB Text",sans-serif'; x.fillStyle = '#dce9ff'; x.textBaseline = 'middle'; x.fillText((i / 2).toFixed(1).replace('.', ',') + ' m', 8, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true, depthWrite: false })); s.scale.set(.42, .14, 1); s.position.set(rx + .34, i / 2, rz - .12); rig.add(s); }
  { // ánh sáng phản chiếu: phòng xanh, sàn hắt xanh, đèn chính ấm và hai hộp đèn hẹp phía sau tạo viền
    const e = new THREE.Scene(), add = (c, k, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); e.add(m); }; add(0x33589c, .42, [20, 12, 20], [0, 4, 0]); add(0x6d95d8, .75, [5, .1, 5], [0, -1.8, 0]); add(0xfff3e2, 9, [3, .1, 3], [-4.2, 7.5, 4.4]); add(0xcfe0ff, 5, [.1, 5, 1.6], [7, 4, -6]); add(0xcfe0ff, 4, [1.6, 5, .1], [-5, 4, -9]);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .03, .1, 40).texture; pm.dispose(); scene.environmentIntensity = .85; }

  const cam = { ...ANGLES.three }, to = { ...ANGLES.three }; let on = false, me = -1, spin = false, idle = 0, pose = 'idle', z = 0, sp = 0, str = 0, t = 0, clip = null, keep = null;
  const lerp = (a, b, k) => { const o = {}; for (const q of ['yaw', 'pitch', 'r', 'y', 'z']) o[q] = a[q] + (b[q] - a[q]) * k; return o; };
  const S = {
    /** Máy ảnh tự do: hàm (dt, z) tự đặt camera thay cho góc xoay. */ free: null, get z() { return z; }, get me() { return me; },
    get on() { return on; }, get pose() { return pose; }, get busy() { return !!clip; },
    enter(i) { if (!on) { on = true; scene.add(horses.group); post.scene = scene; keep = { rays: pp.rays, warm: pp.warm, vignette: pp.vignette, grain: pp.grain, exposure: pp.exposure, bloom: pp.bloom }; z = 0; } if (me !== i) { me = i; horses.horses.forEach((h, k) => { h.root.visible = k === i; }); horses.settle(); } post.cut(); },
    leave() { if (!on) return; on = false; me = -1; clip = null; W.scene.add(horses.group); post.scene = null; Object.assign(pp, keep); horses.horses.forEach((h) => { h.root.visible = true; }); fogP[3] = 1; horses.settle(); post.cut(); },
    angle(k) { if (k === 'spin') { spin = true; idle = 0; return; } spin = false; Object.assign(to, ANGLES[k] || CLOSE[k]); while (to.yaw - cam.yaw > PI) to.yaw -= 2 * PI; while (to.yaw - cam.yaw < -PI) to.yaw += 2 * PI; },
    setPose(k) { pose = k; }, view(a) { Object.assign(cam, a); Object.assign(to, a); post.cut(); }, drag(dx, dy) { to.yaw -= dx * .008; to.pitch = clamp(to.pitch + dy * .005, -.12, 1.4); idle = 2; }, zoom(k) { to.r = clamp(to.r * k, 1.1, 10); },
    /** Quay một đoạn: hàm trả về tiến độ 0..1 qua onTick, xong thì gọi done. */
    record(onTick, done) { clip = { t: 0, k: -1, onTick, done }; },
    tick(dt, shiftX = 0, shiftY = 0) {
      t += dt; U.uTime.value += dt; sp = damp(sp, POSES[pose][1], 2.5, dt); if (sp < .05 && pose === 'idle') sp = 0; const len = Math.min(7.6, 1.3 + .32 * sp); str += sp * dt / len; z += sp * dt;
      horses.setPose(me, { x: 0, y: 0, z, yaw: 0, pitch: 0, speed: sp, vd: 0, h: 0, strides: str, state: 'race', stumble: 0, burst: 0, mud: 0, look: sp ? 0 : .2 * Math.sin(t * .4) });
      let v = cam, tall = C.aspect < 1;
      if (clip) { clip.t += dt; let q = clip.t, i = 0; while (i < CUTS.length - 1 && q > CUTS[i][2]) q -= CUTS[i++][2]; if (i !== clip.k) { clip.k = i; post.cut(); } const k = clamp(q / CUTS[i][2], 0, 1); v = lerp(CUTS[i][0], CUTS[i][1], k * k * (3 - 2 * k) * .7 + k * .3); clip.onTick(Math.min(1, clip.t / CLIP)); if (clip.t >= CLIP) { const d = clip.done; clip = null; d(); } }
      else { idle -= dt; if (spin && idle < 0) to.yaw += dt * .45; for (const q of ['yaw', 'pitch', 'r', 'y', 'z']) cam[q] = damp(cam[q], to[q], 7, dt); }
      if (!S.free || clip) {
        const fit = tall ? (v.r > 3 ? Math.min(2.2, 1.05 / C.aspect) : 1.15) : C.aspect < 1.3 ? 1.2 : 1, r = Math.min(12, v.r * fit * (shiftX ? 1.14 : 1)), c = Math.cos(v.pitch); C.position.set(Math.sin(v.yaw) * c * r, Math.max(.18, v.y + Math.sin(v.pitch) * r), z + v.z + Math.cos(v.yaw) * c * r); C.up.set(0, 1, 0); C.fov = 38; C.lookAt(0, v.y, z + v.z); if (shiftX) C.rotateY(shiftX); if (shiftY) C.rotateX(shiftY); C.updateProjectionMatrix(); C.updateMatrixWorld();
      }
      rig.position.z = z; u.uO.value.set(0, 0, z); sun.target.updateMatrixWorld(); U.uCam.value.copy(C.position); U.uSunDir.value.copy(sun.position).normalize(); U.uSunColor.value.set(2.7, 2.58, 2.4); U.uWet.value = U.uStorm.value = U.uFlash.value = 0; U.uWind.value.set(.4 * Math.sin(t * .7), 0, .3); fogP[3] = 0; ctx.exposure = 1;
      Object.assign(pp, { rays: 0, warm: 0, vignette: .22, grain: 0, exposure: LUX, bloom: .06, letterbox: 0, fade: 0, speed: 0, aperture: 0 }); if (S.free && !clip) { S.free(dt, z); U.uCam.value.copy(C.position); } horses.update(dt, t, W.st); horses.contacts.length = 0; W.render(dt || 1 / 60);
    },
  };
  return S;
}

/** Chọn định dạng video trình duyệt ghi được: MP4 trước, sau đó WebM. */
export function startRecorder(canvas) {
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') return null; const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)); if (!type) return null;
  const stream = canvas.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 }), parts = []; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.start(500);
  return { stop: () => new Promise((r) => { rec.onstop = () => { stream.getTracks().forEach((q) => q.stop()); r(new Blob(parts, { type: type.split(';')[0] })); }; rec.stop(); }) };
}
/** Lưu file: trong bản chơi trên claude.ai phải xin qua nền tảng, ngoài ra dùng liên kết tải thường. */
export async function saveFile(blob, name) {
  let d = null; try { d = await window.claude?.use?.('downloads'); } catch { /* không có */ } if (d) { await d.save({ filename: name, data: blob }); return; }
  const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
