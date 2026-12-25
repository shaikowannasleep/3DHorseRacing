// Máy ảnh tự do: xoay, trượt, bay, đổi ống kính, nghiêng máy, bù sáng, xoá phông. Dùng chung cho phòng chụp và lúc dừng hình cuộc đua.
const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const DEF = { mm: 35, roll: 0, ev: 0, blur: 0 }, KEYS = ['x', 'y', 'z', 'yaw', 'pitch', 'r', 'mm', 'roll', 'ev', 'blur'];
/** Thanh chỉnh cho giao diện: [khoá, tên, nhỏ nhất, lớn nhất, bước, đơn vị]. mm quy theo khổ phim 24 mm chiều cao. */
export const LENS = [['mm', 'Ống kính', 14, 200, 1, 'mm'], ['roll', 'Nghiêng máy', -45, 45, 1, '°'], ['ev', 'Độ sáng', -2, 2, .1, 'EV'], ['blur', 'Xoá phông', 0, 100, 5, '%']];
const fovOf = (mm) => 2 * Math.atan(12 / mm) * 180 / PI, SPOTS = [[1.5, 1.98], [.7, 1.45], [0, 1.4], [-.7, 1.4]];

export function createPhoto(W) {
  const C = W.camera, pp = W.post.params, cur = {}, to = {}, held = new Set(); let on = false, first = null, box = null, keep = null;
  const axes = (s) => { const c = Math.cos(s.pitch); return { f: [-Math.sin(s.yaw) * c, -Math.sin(s.pitch), -Math.cos(s.yaw) * c], r: [Math.cos(s.yaw), 0, -Math.sin(s.yaw)] }; };
  const shift = (v, k) => { to.x += v[0] * k; to.y += v[1] * k; to.z += v[2] * k; fence(); };
  /** Giữ điểm nhìn và máy trong vùng cho phép, không chui xuống đất. */
  const fence = () => { const d = Math.hypot(to.x - first.x, to.z - first.z), m = box.roam; if (d > m) { to.x = first.x + (to.x - first.x) * m / d; to.z = first.z + (to.z - first.z) * m / d; } to.y = clamp(to.y, first.y - 3, first.y + m); to.r = clamp(to.r, .35, box.far); };
  return {
    get on() { return on; }, get values() { return { mm: to.mm, roll: to.roll, ev: to.ev, blur: to.blur }; },
    /** subject = {x,y,z,yaw} con ngựa; box = {roam, far, floor(x,z)}; base z = gốc trượt theo ngựa đang chạy trong phòng chụp. */
    open(subject, limits, base = 0) {
      const e = C.matrixWorld.elements, f = [-e[8], -e[9], -e[10]], p = C.position, d = [subject.x - p.x, subject.y + 1.3 - p.y, subject.z - p.z], r = clamp(d[0] * f[0] + d[1] * f[1] + d[2] * f[2], .8, limits.far); box = limits;
      first = { ...DEF, x: p.x + f[0] * r, y: p.y + f[1] * r, z: p.z + f[2] * r - base, yaw: Math.atan2(-f[0], -f[2]), pitch: Math.asin(clamp(-f[1], -1, 1)), r, mm: clamp(Math.round(12 / Math.tan(C.fov * PI / 360)), 14, 200) }; Object.assign(cur, first); Object.assign(to, first); held.clear(); on = true; keep = { aperture: pp.aperture, focus: pp.focus, letterbox: pp.letterbox, speed: pp.speed, exposure: pp.exposure, shutter: pp.shutter };
    },
    close() { if (!on) return; on = false; held.clear(); Object.assign(pp, keep); }, reset() { const y = first.yaw; Object.assign(to, first); while (cur.yaw - y > PI) cur.yaw -= 2 * PI; while (cur.yaw - y < -PI) cur.yaw += 2 * PI; },
    set(k, v) { to[k] = +v; }, key(c, down) { if (down) held.add(c); else held.delete(c); },
    orbit(dx, dy) { const k = Math.min(1, 35 / to.mm) ** .5; to.yaw -= dx * .007 * k; to.pitch = clamp(to.pitch + dy * .006 * k, -1.45, 1.5); },
    pan(dx, dy) { const { f, r } = axes(to), k = to.r * 2 * Math.tan(fovOf(to.mm) * PI / 360) / innerHeight, u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; shift(r, -dx * k); shift(u, dy * k); },
    zoom(k) { to.r *= k; fence(); },
    /** Đặt camera. aspect = tỉ lệ khung xuất, để ảnh chụp ra trùng với khung ngắm trên màn hình. */
    apply(dt, subject, base = 0, aspect = 0) {
      const v = (held.has('ShiftLeft') ? 2.4 : .8) * Math.max(.6, to.r * .5) * dt; if (held.size) { const { f, r } = axes(to), h = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0); shift(f, h('KeyW', 'KeyS') * v); shift(r, h('KeyD', 'KeyA') * v); shift([0, 1, 0], h('KeyE', 'KeyQ') * v); }
      for (const k of KEYS) cur[k] = dt ? damp(cur[k], to[k], 12, dt) : to[k]; const s = cur, { f } = axes(s), z0 = s.z + base, y = Math.max(box.floor(s.x - f[0] * s.r, z0 - f[2] * s.r), s.y - f[1] * s.r);
      C.position.set(s.x - f[0] * s.r, y, z0 - f[2] * s.r); C.up.set(0, 1, 0); C.lookAt(s.x + f[0], s.y + f[1], z0 + f[2]); C.rotateZ(-s.roll * PI / 180);
      const a = C.aspect, half = Math.tan(fovOf(s.mm) * PI / 360); C.fov = 2 * Math.atan(aspect > a ? half * aspect / a : half) * 180 / PI; C.updateProjectionMatrix(); C.updateMatrixWorld();
      // lấy nét vào phần thân ngựa gần giữa khung nhất
      let best = 1e9, near = 4; const sn = Math.sin(subject.yaw || 0), cs = Math.cos(subject.yaw || 0); for (const [l, h] of SPOTS) { const X = subject.x + sn * l - C.position.x, Y = subject.y + h - C.position.y, Z = subject.z + cs * l - C.position.z, D = X * f[0] + Y * f[1] + Z * f[2], off = Math.hypot(X, Y, Z) / Math.max(.1, D); if (D > .1 && off < best) { best = off; near = D; } }
      pp.focus = near; pp.aperture = s.blur / 100 * .5; pp.letterbox = pp.speed = pp.fade = pp.shutter = 0; pp.exposure = (box.exposure ?? keep.exposure) * 2 ** s.ev;
    },
  };
}
