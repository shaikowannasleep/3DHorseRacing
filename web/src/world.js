// Dựng toàn bộ thế giới và nối lõi vật lý với hình ảnh. Dùng chung cho game và phim intro.
import { create as createAtmosphere } from './atmosphere.js';   // phải đứng đầu: vá chunk sương mù
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { create as createLand } from './land.js';
import { create as createVeg } from './veg.js';
import { create as createWater } from './water.js';
import { create as createBuildings } from './buildings.js';
import { create as createHorses, COATS, SILKS } from './horse.js';
import { create as createFx } from './fx.js';
import { createPost } from './post.js';
import { createSim, HOOF_PHASES } from './sim.js';
import { frame, toWorld, onBridge, BRIDGE, GATES } from './course.js';

const css = (h) => '#' + h.toString(16).padStart(6, '0');
/** Danh sách ngựa cho UI, lấy đúng màu áo và số yên đang hiển thị trong cảnh. */
export const ROSTER = COATS.map((c, i) => ({ i, name: c.name, num: i + 1, color: css(SILKS[i].a), color2: css(SILKS[i].b) }));

export async function createWorld(canvas, quality, progress = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: quality === 3 });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 6000), V = () => new THREE.Vector3(), val = (value) => ({ value });
  const ctx = { renderer, scene, camera, quality, U: { uTime: val(0), uWind: val(new THREE.Vector3(1, 0, 4)), uStorm: val(0), uFlash: val(0), uWet: val(0), uSunDir: val(V()), uSunColor: val(V()), uCam: val(V()), uFocusS: val(0) },
    loadGLB: (b) => new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '') };
  const pause = () => new Promise((r) => setTimeout(r, 0));
  const step = async (p, fn) => { const m = await fn(ctx); if (m.group) scene.add(m.group); progress(p); await pause(); return m; };
  const atm = await step(.12, createAtmosphere), fx = await step(.16, createFx), land = await step(.3, createLand), veg = await step(.48, createVeg), water = await step(.52, createWater);
  const buildings = await step(.78, createBuildings), horses = await step(.92, createHorses), post = createPost(renderer, scene, camera, ctx), sim = await createSim(3);
  const piers = []; for (let i = 2; i < 7; i++) for (const d of [-9, -3, 3, 9]) piers.push({ s: BRIDGE.s0 + i * 12, d, r: .3 }); water.setPiers(piers);

  const st = { focusS: 0, stormS: undefined, horses: sim.horses, phase: 'title', flash: 0, wet: 0, storm: 0 };
  const f = {}, w = [], dir = [0, 1], tmp = V(), vel = V(), prevStrides = new Float32Array(12), gateShut = [0, 0, 0], gateTo = [0, 0, 0], gateWait = [0, 0, 0], feet = ['Rear_HoofL', 'Rear_HoofR', 'Front_HoofL', 'Front_HoofR'];
  let t = 0, stalls = 0, stallsTo = 0, tower = 0, towerTo = 0, gustK = -1;

  const W = {
    THREE, renderer, scene, camera, ctx, atm, fx, land, veg, water, buildings, horses, post, sim, st, ROSTER, get time() { return t; },
    setup(seed) {                                                    // đường đua mới: chướng ngại, làn gió, cổng mở lại
      if (seed !== undefined) sim.reset(seed); land.setObstacles(sim.obstacles); buildings.setObstacles(sim.obstacles); gustK = -1; prevStrides.fill(0);
      for (let i = 0; i < 3; i++) { gateShut[i] = gateTo[i] = gateWait[i] = 0; buildings.shutGate(i, 0); }
      stalls = stallsTo = tower = towerTo = 0; buildings.openStalls(0); buildings.lightTower(0); fx.endBeacon(); atm.breakOpen(0); atm.setMood({ storm: null, wet: 0, exposure: 1, sun: 1, now: true });
    },
    go() { sim.go(); stallsTo = 1; },
    snap() { stalls = stallsTo; tower = towerTo; for (let i = 0; i < 3; i++) gateShut[i] = gateTo[i]; buildings.openStalls(stalls); buildings.lightTower(tower); for (let i = 0; i < 3; i++) buildings.shutGate(i, gateShut[i]); prevStrides.set(sim.horses.map((h) => h.strides)); },
    /** Phản ứng hình ảnh với sự kiện của lõi vật lý. quiet = chỉ cập nhật trạng thái (tua nhanh). */
    event(e, quiet) {
      if (e.type === 'GATE_SHUT') { gateWait[e.gate] = 1; if (quiet) gateTo[e.gate] = 1; if (!quiet) for (const d of [-12.6, 12.6]) atm.lightning(tmp.fromArray(toWorld(GATES[e.gate], d, 13, w)), 1); }
      else if (e.type === 'FINISH' && e.place === 1) { towerTo = 1; if (!quiet) W.beaconAt = t + 1.1; }
      else if (!quiet && e.type === 'SPLASH') { const h = sim.horses[e.horse]; toWorld(h.s + .6, h.d, .05, w); fx.splash(w, Math.min(1.4, e.speed / 14)); }
      else if (!quiet && e.type === 'LAND') { const h = sim.horses[e.horse]; toWorld(h.s, h.d, .05, w); fx.landing(w, h.speed); }
    },
    /** Đặt ngựa theo lõi vật lý, bắn bụi đúng nhịp vó. */
    pose(dt, dust = true) {
      for (const h of sim.horses) {
        frame(h.s, f); toWorld(h.s, h.d, h.h, w); h.x = w[0]; h.y = w[1]; h.z = w[2]; h.yaw = f.yaw; h.pitch = f.pitch; horses.setPose(h.i, h);
        const a = prevStrides[h.i], b = h.strides; prevStrides[h.i] = b; if (!dust || b <= a || b - a > 1 || h.h > .12 || h.speed < 3 || onBridge(h.s)) continue;
        dir[0] = Math.sin(f.yaw); dir[1] = Math.cos(f.yaw);
        for (let k = 0; k < 4; k++) if (Math.floor(b - HOOF_PHASES[k]) > Math.floor(a - HOOF_PHASES[k])) { horses.point(h.i, feet[k], tmp); tmp.y = w[1] + .04; fx.emitHoof(tmp, h.speed, st.wet, dir); }
      }
      const p = sim.player; if (p.burst && dt > 0) { horses.point(0, 'Lantern', tmp); frame(p.s, f); vel.set(Math.sin(f.yaw) * p.speed, 0, Math.cos(f.yaw) * p.speed); fx.emitEmber(tmp, vel, 2); }
    },
    /** Cập nhật mọi thứ trừ camera. Gọi sau khi đã đặt camera. */
    update(dt, focus) {
      t += dt; const fs = focus ?? sim.player.s, U = ctx.U; st.focusS = fs; st.stormS = W.storm !== undefined ? W.storm : sim.running ? sim.stormS : undefined; U.uFocusS.value = fs; U.uWind.value.set(1 + .5 * Math.sin(t * .31), 0, 4 + 5 * U.uStorm.value + Math.sin(t * .47));
      const k = Math.max(0, Math.min(19, Math.floor(fs / 100))); if (k !== gustK) { gustK = k; const l = sim.gusts.slice(Math.max(0, k), k + 4); land.setGusts(l); fx.setGusts(l); }
      const go = (v, to, r) => (v < to ? Math.min(to, v + dt * r) : Math.max(to, v - dt * r));
      if (stalls !== stallsTo) buildings.openStalls(stalls = go(stalls, stallsTo, 4)); if (tower !== towerTo) buildings.lightTower(tower = go(tower, towerTo, .7));
      for (let i = 0; i < 3; i++) if (gateWait[i] && !sim.horses.some((h) => h.state === 'out' && h.s > GATES[i] - 24.5 && h.s < GATES[i] + 3 && h.speed > .5)) { gateWait[i] = 0; gateTo[i] = 1; }   // con đã sát cổng kịp lọt qua rồi cổng mới sập
      for (let i = 0; i < 3; i++) if (gateShut[i] !== gateTo[i]) { gateShut[i] = go(gateShut[i], gateTo[i], 2.6); buildings.shutGate(i, gateShut[i] ** 2); }
      if (W.beaconAt && t > W.beaconAt) { W.beaconAt = 0; fx.beacon(buildings.towerTop); }
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(); U.uCam.value.copy(camera.position);
      atm.update(dt, t, st); st.flash = U.uFlash.value; st.wet = U.uWet.value; st.storm = U.uStorm.value;
      land.update(dt, t, st); veg.update(dt, t, st); water.update(dt, t, st); buildings.update(dt, t, st); horses.update(dt, t, st); fx.update(dt, t, st);
    },
    render(dt) { post.render(dt); },
    setQuality(q) { if (q === ctx.quality) return; ctx.quality = q; for (const m of [atm, fx, land, veg, water, buildings, horses, post]) m.setQuality(q); },
    resize(wd, ht, dpr) { camera.aspect = wd / ht; post.setSize(wd, ht, dpr); },
    /** Tua lõi vật lý tới thời điểm T (giây sau khi mở cổng) với kết quả luôn giống nhau. */
    seek(seed, T, until) { W.setup(seed); sim.autopilot(true); W.go(); let n = 0; while (sim.time < T && n++ < 20000) { sim.step(1 / 60, null); for (const e of sim.drain()) W.event(e, true); if (until?.(sim)) break; } W.snap(); W.pose(0, false); return sim.time; },
  };
  return W;
}
