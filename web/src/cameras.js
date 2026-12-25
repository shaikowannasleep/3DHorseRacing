// Máy quay cho người xem: đạo diễn tự động, năm góc cố định và máy tự do. Mọi góc bám theo P = con ngựa đang được theo dõi.
import { frame, toWorld, onBridge, height, GATES, BRIDGE } from './course.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** Góc máy cho giao diện: [khoá, tên]. */
export const VIEWS = [['auto', 'Tự động'], ['chase', 'Theo sau'], ['side', 'Bên hông'], ['drone', 'Trên cao'], ['hoof', 'Móng ngựa'], ['free', 'Tự do']];

export function createCameras(W) {
  const C = W.camera, pp = W.post.params, SH = pp.shutter, a = [], b = [], f = {}, S = { s: 0, d: 0, h: 0, ls: 0, ld: 0, lh: 0, fov: 50, side: 1, roll: 0 };
  const orbit = { yaw: 2.5, pitch: .16, r: 6.5 }; let view = 'auto', shot = '', age = 0, len = 6, fresh = true, last = [], anchor = 0, target = -1, shake = 0, moving = 0;
  const tall = () => C.aspect < 1;
  // người xem lăn chuột / kéo ở góc nào thì lùi, tiến, xoay quanh ngựa ngay trong góc đó; mỗi góc nhớ mức riêng
  const ADJ = {}, now = { k: 1, yaw: 0, pitch: 0 }, FIXED = /post|hole|bridge|gate|finish|arrive|tower|grid/; let lastFov = 50, lastRoll = 0; const adj = () => (ADJ[view] ??= { k: 1, yaw: 0, pitch: 0 });
  const place = (fov, roll = 0) => { lastFov = fov; lastRoll = roll; C.position.fromArray(a); C.up.set(0, 1, 0); C.lookAt(b[0], b[1], b[2]); if (roll) C.rotateZ(roll); C.fov = fov; };
  const free = (P) => {                                               // phía trống hơn để đặt máy chạy ngang
    if (Math.abs(P.d) > 4.6) return P.d > 0 ? -1 : 1; let l = 0, r = 0; for (const h of W.sim.horses) if (h !== P && Math.abs(h.s - P.s) < 5) h.d > P.d ? r++ : l++; return r === l ? (P.d > 0 ? -1 : 1) : r < l ? 1 : -1; };

  const SHOTS = {
    chase(dt, P) {
      const u = clamp(P.speed / 18, 0, 1.15), t = tall(), back = (t ? 8.4 : 6.6) + (1 - u) * 1.2 - (P.burst ? .5 : 0), k = fresh ? 1e3 : 1; S.d = damp(S.d, P.d * .93, 5 * k, dt); S.h = damp(S.h, (t ? 3.4 : 2.75) + P.h * .45, 7 * k, dt); S.ld = damp(S.ld, P.d + P.vd * .5, 5 * k, dt); S.fov = damp(S.fov, (t ? 66 : 48) + 9 * u + (P.burst ? 4 : 0), 3 * k, dt); S.roll = damp(S.roll, -P.vd * .008, 5 * k, dt);
      toWorld(P.s - back, S.d + .7, S.h + .025 * u * Math.sin(P.strides * 6.2832), a); toWorld(P.s + 12, S.ld, 1.45, b); place(S.fov, S.roll); pp.speed = .4 * u;
    },
    side(dt, P) {
      if (fresh) { S.side = free(P); S.s = P.s + 1; S.ld = P.d; } S.s = damp(S.s, P.s + 1.6 * Math.sin(age * .35), fresh ? 1e3 : 9, dt); S.ld = damp(S.ld, P.d, fresh ? 1e3 : 5, dt); const d = clamp(S.ld + S.side * (tall() ? 7.5 : 6.2), -10.6, 10.6), gap = Math.abs(d - S.ld);
      const hid = W.sim.horses.some((h) => h !== P && Math.abs(h.s - S.s) < 2.6 && (h.d - S.ld) * S.side > .4 && Math.abs(h.d - S.ld) < gap + 1); S.h = damp(S.h, hid ? 3.5 : 1.35, fresh ? 1e3 : 3, dt);   // có con khác chắn thì nâng máy nhìn qua lưng nó
      toWorld(S.s + .8, d, S.h, a); toWorld(P.s + .15, S.ld, 1.35 + P.h * .5, b); place((tall() ? 62 : 42) * clamp(6.2 / gap, .9, 1.4)); pp.speed = .3; pp.focus = gap; pp.aperture = .10;
    },
    drone(dt, P) {
      const k = fresh ? 1e3 : 2.4; S.s = damp(S.s, P.s, fresh ? 1e3 : 6, dt); S.d = damp(S.d, 9 * Math.sin(age * .13 + 1), k, dt); S.h = 9.5 + 2.5 * Math.sin(age * .21);
      toWorld(S.s - 15, S.d, S.h, a); toWorld(S.s + 9, S.d * .1, .8, b); place(tall() ? 68 : 50, S.d * .003); pp.speed = .2;
    },
    hoof(dt, P) {
      if (fresh) { S.side = free(P); S.ld = P.d; } S.ld = damp(S.ld, P.d, fresh ? 1e3 : 8, dt); toWorld(P.s - 1.9 + .2 * Math.sin(age * .8), S.ld + S.side * 1.75, .38 + P.h * .7, a); toWorld(P.s + .75, S.ld + S.side * .1, .72 + P.h, b); place(tall() ? 70 : 50); pp.speed = .3; pp.focus = 2.6; pp.aperture = .10;
    },
    head(dt, P) {                                                     // trước mặt đoàn, lùi dần
      if (fresh) { S.side = free(P); S.ld = P.d; S.s = P.s; } S.s = damp(S.s, P.s, fresh ? 1e3 : 8, dt); S.ld = damp(S.ld, P.d, fresh ? 1e3 : 4, dt); toWorld(S.s + 8.2 - age * .25, S.ld + S.side * 2.1, 1.25, a); toWorld(P.s - 1, S.ld, 1.5, b); place(tall() ? 56 : 36); pp.speed = .3; pp.focus = 8; pp.aperture = .14;
    },
    post(dt, P) {                                                     // máy đặt sát đường, đoàn ngựa lao qua
      if (fresh) { anchor = P.s + Math.max(26, P.speed * 2.1); S.side = P.d > 0 ? -1 : 1; } toWorld(anchor, S.side * 9.9, .85, a); toWorld(P.s + .5, P.d * .8, 1.3, b); const D = Math.hypot(P.s - anchor, 9.9 - S.side * P.d); place(clamp(2 * Math.atan((tall() ? 5.4 : 3.1) / D) * 57.3, 13, tall() ? 72 : 56)); pp.speed = .1; pp.focus = D; pp.aperture = .10;
    },
    hole(dt, P) {                                                     // sát hố sụt: ngựa lao xuống rồi bật lên trước máy
      const o = S.o, e = o.s + o.len * .5; toWorld(e + 4.6, clamp(o.d - S.side * (o.w * .5 + 1.2), -9.9, 9.9), .8, a); toWorld(clamp(P.s, o.s - 14, e + 1.5), P.d, 1.1 + P.h * .7, b); place(tall() ? 64 : 42); pp.speed = .12;
    },
    bridge(dt, P) { toWorld((BRIDGE.s0 + BRIDGE.s1) / 2 + 8, 40, 6.6, a); toWorld(P.s, 0, .4, b); place(tall() ? 44 : 25); pp.speed = .1; },
    gate(dt, P) { toWorld(S.g + 19 + age * .8, -6.4 * S.side, 1.5, a); toWorld(Math.min(P.s, S.g + 13), P.d * .5, 2.4, b); place(tall() ? 68 : 44); pp.speed = .1; },
    finish(dt, P) { if (fresh) S.side = P.d > 0 ? -1 : 1; toWorld(2005.5, clamp(P.d + S.side * 5.4, -9.9, 9.9), 1.25, a); toWorld(Math.min(P.s + .4, 2012), P.d, 1.5, b); S.fov = damp(fresh ? (tall() ? 74 : 46) : S.fov, tall() ? 62 : 36, 2, dt); place(S.fov); pp.speed = .15; },
    arrive() { toWorld(2017 - age * .5, 8.6, 2.3 + age * .12, a); toWorld(2004, -1, 1.2, b); place(tall() ? 70 : 48); pp.speed = 0; },
    tower() { toWorld(2016 - age * .9, 7 - age * .4, 2.2 + age * .35, a); toWorld(2064, 0, 13 + 5 * Math.min(1, age / 3), b); place(tall() ? 74 : 52); pp.speed = 0; },
    free(dt, P) {
      if (!moving && P.speed > 3) orbit.yaw += dt * .05; const c = Math.cos(orbit.pitch), r = orbit.r * (tall() ? 1.25 : 1); toWorld(P.s, P.d, 1.25 + P.h * .6, b); frame(P.s, f); const y = f.yaw + orbit.yaw; a[0] = b[0] + Math.sin(y) * c * r; a[1] = b[1] + Math.sin(orbit.pitch) * r; a[2] = b[2] + Math.cos(y) * c * r;
      const g = onBridge(P.s) ? b[1] - 1.1 : height(a[0], a[2]) + .3; if (a[1] < g) a[1] = g; place(tall() ? 62 : 46); pp.speed = .12;
    },
  };
  function apply(P, dt) {
    const g = adj(), q = fresh ? 1e3 : 9; now.k = damp(now.k, g.k, q, dt); now.yaw = damp(now.yaw, g.yaw, q, dt); now.pitch = damp(now.pitch, g.pitch, q, dt); if (Math.abs(now.k - 1) + Math.abs(now.yaw) + Math.abs(now.pitch) < .002) return;
    if (FIXED.test(shot)) { C.fov = clamp(lastFov * now.k, 8, 90); return; }        // máy đặt cố định: chỉ đổi ống kính
    const p = toWorld(P.s, P.d, 1.2 + P.h * .6, []); let x = a[0] - p[0], y = a[1] - p[1], z = a[2] - p[2]; const r0 = Math.hypot(x, y, z), far = Math.min(r0 * now.k, 60) / r0, cs = Math.cos(now.yaw), sn = Math.sin(now.yaw), e0 = Math.asin(clamp(y / r0, -1, 1)), e1 = clamp(e0 + now.pitch, -.15, 1.35), r = r0 * far, h = Math.atan2(x, z) + now.yaw;
    a[0] = p[0] + Math.sin(h) * Math.cos(e1) * r; a[1] = p[1] + Math.sin(e1) * r; a[2] = p[2] + Math.cos(h) * Math.cos(e1) * r; const g0 = onBridge(P.s) ? p[1] - 1.05 : height(a[0], a[2]) + .3; if (a[1] < g0) a[1] = g0;
    // điểm nhìn: xoay cùng máy, kéo dần về con ngựa khi đã xoay lệch nhiều
    const w = Math.min(1, (Math.abs(now.yaw) + Math.abs(now.pitch)) * 1.2); x = b[0] - p[0]; y = b[1] - p[1]; z = b[2] - p[2]; b[0] = p[0] + (x * cs + z * sn) * (1 - w); b[1] = p[1] + y * (1 - w); b[2] = p[2] + (z * cs - x * sn) * (1 - w); place(lastFov, lastRoll); if (pp.aperture) { pp.focus = r; if (now.k > 1.5) pp.aperture = 0; }
  }
  /** Máy bám sát (móng ngựa, trước mặt) mà có con khác chạy vào ngay chỗ đặt máy thì nâng lên quá lưng nó, không chui vào trong đồ của nó. */
  let lift = 0; const q3 = [];
  function dodge(P, dt) {
    let hit = false; for (const h of W.sim.horses) { if (h === P || Math.abs(h.s - P.s) > 12) continue; for (const o of [-1.1, 0, 1.1]) { toWorld(h.s + o, h.d, 1.1, q3); if (Math.hypot(q3[0] - a[0], q3[2] - a[2]) < 1.35) hit = true; } }
    lift = damp(lift, hit ? 1 : 0, fresh ? 1e3 : hit ? 9 : 2, dt); if (lift < .01) return; const y = toWorld(P.s, P.d, 2.95, q3)[1]; if (a[1] < y) { a[1] += (y - a[1]) * lift; place(lastFov, lastRoll); }
  }
  const cut = (n, l = 6) => { shot = n; age = 0; len = l; fresh = true; W.post.cut(); };
  /** Đạo diễn: chọn cảnh theo việc sắp xảy ra trước, hết việc thì xoay vòng. */
  function direct(P) {
    const sim = W.sim; if (P.state === 'stall') { if (shot !== 'grid') cut('grid', 99); return; }
    if (shot === 'grid' && P.s < 12) return; const busy = age < 2.6 && shot !== 'grid';
    if (shot === 'hole' && age < 9 && P.s < S.o.s + S.o.len * .5 + 3) return; if (shot === 'gate' && P.s < S.g + 16 && age < 9) return; if (shot === 'bridge' && P.s < BRIDGE.s1 - 14 && P.s > BRIDGE.s0 - 20) return;
    if (/grid|hole|gate|bridge/.test(shot)) len = 0;
    if (P.s > 1955 && P.state === 'race') { if (shot !== 'head') cut('head', 99); return; }
    if (!busy) {
      const o = sim.obstacles.find((q) => q.type === 'sinkhole' && q.s - P.s > 22 && q.s - P.s < 38 && Math.abs(q.d - P.d) < q.w * .5 + 1); if (o && shot !== 'hole') { S.o = o; S.side = o.d > 0 ? 1 : -1; cut('hole', 9); return; }
      if (P.s > BRIDGE.s0 - 14 && P.s < BRIDGE.s0 + 10 && shot !== 'bridge') { cut('bridge', 9); return; }
      const g = GATES.find((q) => q < 1900 && q - P.s > 24 && q - P.s < 36); if (g && shot !== 'gate') { S.g = g; S.side = P.d > 0 ? 1 : -1; cut('gate', 9); return; }
    }
    if (age < len) return; const pool = ['chase', 'side', 'head', 'post', 'drone', 'hoof', 'side', 'post'].filter((n) => n !== shot && !last.includes(n)), n = pool[Math.random() * pool.length | 0]; last = [shot, n].slice(-2); cut(n, { chase: 7, side: 7, head: 6, post: 5.2, drone: 7, hoof: 4.2 }[n]);
  }
  SHOTS.grid = (dt, P) => { const k = Math.min(1, age / 4); toWorld(P.s + 13 - k * 3 + Math.max(0, P.s) * .7, 5.5 - k * 2, 1.4 + k * .5, a); toWorld(2 + P.s * .8, -.5, 1.5, b); place(tall() ? 66 : 46); pp.speed = 0; };
  return {
    orbit, get view() { return view; }, get shot() { return shot; },
    set(v) { if (v === view) delete ADJ[v]; view = v; age = 0; fresh = true; shot = v === 'auto' ? '' : v; W.post.cut(); if (v === 'auto') len = 0; },
    shake(k) { shake = Math.max(shake, k); }, cut, arrive() { cut('arrive', 99); }, tower() { cut('tower', 99); },
    drag(dx, dy) { if (view !== 'free') { const g = adj(); g.yaw -= dx * .006; g.pitch = clamp(g.pitch + dy * .004, -1, 1.2); return; } orbit.yaw -= dx * .006; orbit.pitch = clamp(orbit.pitch + dy * .004, -.12, 1.35); moving = 1.5; }, zoom(k) { if (view !== 'free') { const g = adj(); g.k = clamp(g.k * k, .4, 6); return; } orbit.r = clamp(orbit.r * k, 2.6, 40); },
    /** end: '' trong lúc đua, 'finish' | 'arrive' | 'tower' khi về đích. dt là thời gian thật. */
    update(dt, P, end) {
      moving = Math.max(0, moving - dt); pp.aperture = 0; pp.shutter = shot === 'hoof' ? SH * .3 : SH; if (P.i !== target) { if (target >= 0 && view !== 'free') { fresh = true; W.post.cut(); if (view === 'auto' && !/hole|gate|bridge/.test(shot)) age = Math.min(age, len * .5); } target = P.i; }
      if (Math.abs(S.s - P.s) > 40 && /side|drone|head/.test(shot)) fresh = true;                 // vừa tua cuộc đua
      if (end && view !== 'free') { if (shot !== end) cut(end, 99); } else if (view === 'auto') direct(P); else if (shot !== view) cut(view, 99);
      (SHOTS[shot] || SHOTS.chase)(dt, P); if (shot !== 'free') apply(P, dt); if (/hoof|head/.test(shot)) dodge(P, dt); fresh = false; age += dt; if (shake > .02) { shake *= Math.exp(-6 * dt); const j = shake * .05, t = age * 60; C.position.y += j * Math.sin(t * 1.2); C.rotateZ(j * .25 * Math.sin(t)); }
      pp.letterbox = damp(pp.letterbox, (end || shot === 'grid') && !tall() ? .7 : 0, 4, dt);
    },
  };
}
