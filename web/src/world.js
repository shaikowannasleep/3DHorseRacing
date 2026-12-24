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
import { createPrints } from './prints.js';
import { createSim } from './sim.js';
import { frame, toWorld, onBridge, BRIDGE, GATES, MAP, MAPS, setMap, dip } from './course.js';

const css = (h) => '#' + h.toString(16).padStart(6, '0');
/** Kiểu thời tiết: phần nhìn (mood của atmosphere, hệ số sương) và phần vật lý (wet, storm = có tường bão đuổi). storm null = tự đậm dần khi bão tới gần. */
export const WEATHERS = {
  sun: { name: 'Nắng', wet: 0, storm: .04, sun: 1, fog: 1, exposure: 1, wall: false },
  rain: { name: 'Mưa', wet: .8, storm: 1, sun: .12, fog: 3, exposure: 1.55, wall: false },
  storm: { name: 'Giông đuổi', wet: .45, storm: null, sun: 1, fog: 1, exposure: 1, wall: true },
  fog: { name: 'Sương mù', wet: .3, storm: .16, sun: .6, fog: 20, exposure: 1, wall: false } };
/** Gió: [tên, dọc đường (+ xuôi), ngang (+ sang phải)] m/s. */
export const WINDS = { calm: ['Lặng', 0, 0], tail: ['Xuôi', 9, 0], head: ['Ngược', -10, 0], left: ['Từ trái', 1, 9], right: ['Từ phải', 1, -9] };
/** Giờ trong ngày = độ cao mặt trời. */
export const HOURS = { noon: ['Xế trưa', 26], dusk: ['Chiều', 11.5], sunset: ['Hoàng hôn', 4.5] };
/** Danh sách ngựa cho UI, lấy đúng màu đội và số đang hiển thị trong cảnh. */
export const ROSTER = COATS.map((c, i) => ({ i, name: c.name, num: i + 1, color: css(SILKS[i].a), color2: css(SILKS[i].b) }));

export async function createWorld(canvas, quality, progress = () => {}, map = 'valley') {
  setMap(map);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: quality === 3 });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 6000), V = () => new THREE.Vector3(), val = (value) => ({ value });
  const ctx = { renderer, scene, camera, quality, U: { uTime: val(0), uWind: val(new THREE.Vector3(1, 0, 4)), uStorm: val(0), uFlash: val(0), uWet: val(0), uSunDir: val(V()), uSunColor: val(V()), uCam: val(V()), uFocusS: val(0) },
    loadGLB: (b) => new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '') };
  const pause = () => new Promise((r) => setTimeout(r, 0));
  const step = async (p, fn) => { const m = await fn(ctx); if (m.group) scene.add(m.group); progress(p); await pause(); return m; };
  const atm = await step(.12, createAtmosphere), fx = await step(.16, createFx); let land = await step(.3, createLand), veg = await step(.48, createVeg), water = await step(.52, createWater);
  let buildings = await step(.78, createBuildings), horses = await step(.92, createHorses), post = createPost(renderer, scene, camera, ctx), sim = await createSim(3), prints = createPrints(ctx); scene.add(prints.mesh);
  sim.terrain(); sim.share = MAPS[MAP].share;
  const piers = []; for (let i = 2; i < 7; i++) for (const d of [-9, -3, 3, 9]) piers.push({ s: BRIDGE.s0 + i * 12, d, r: .3 }); water.setPiers(piers);

  const st = { focusS: 0, stormS: undefined, horses: sim.horses, phase: 'title', flash: 0, wet: 0, storm: 0 };
  const f = {}, w = [], dir = [0, 1], tmp = V(), gateShut = [0, 0, 0], gateTo = [0, 0, 0], env = { weather: 'storm', wind: 'tail', hour: 'dusk' }, FOG0 = atm.fog.density; let windX = 0, windZ = 4;
  let t = 0, stalls = 0, stallsTo = 0, tower = 0, towerTo = 0, gustK = -1;

  const paved = (s) => sim.pave.some(([a, b]) => s > a && s < b);
  const W = {
    THREE, renderer, scene, camera, ctx, atm, fx, land, veg, water, buildings, horses, post, sim, st, prints, env, shut: gateTo, ROSTER, get time() { return t; },
    setup(seed) {                                                    // đường đua mới: chướng ngại, làn gió, cổng mở lại
      if (seed !== undefined) sim.reset(seed); land.setObstacles(sim.obstacles, sim.pave); gustK = -1; prints.clear(); horses.settle();
      for (let i = 0; i < 3; i++) { gateShut[i] = gateTo[i] = 0; buildings.shutGate(i, 0); }
      stalls = stallsTo = tower = towerTo = 0; buildings.openStalls(0); buildings.lightTower(0); fx.endBeacon(); atm.breakOpen(0); W.setEnv({}, true);
    },
    /** Đổi thời tiết, gió, giờ: vừa đổi cảnh vừa đổi lực trong lõi vật lý. */
    setEnv(o, now) { Object.assign(env, o); const q = WEATHERS[env.weather], [, a, c] = WINDS[env.wind]; sim.env({ wet: q.wet, wind: a, cross: c, storm: q.wall }); atm.setMood({ storm: q.storm, wet: q.wet, exposure: q.exposure, sun: q.sun, sunElevation: HOURS[env.hour][1], time: 3, now }); if (now) atm.fog.density = FOG0 * q.fog; },
    go() { sim.go(); stallsTo = 1; },
    get map() { return MAP; },
    /** Đổi bản đồ: tính lại tim đường rồi dựng lại địa hình, cây, nước, công trình; ngựa, trời, hiệu ứng giữ nguyên. Sau đó gọi setup(). */
    async setMap(id, onStep = () => {}) {
      if (id === MAP || !MAPS[id]) return false; const old = [land, veg, water, buildings]; setMap(id); for (const m of old) scene.remove(m.group);
      const mk = async (p, fn) => { const m = await fn(ctx); scene.add(m.group); onStep(p); await pause(); return m; }; onStep(.08); await pause();
      W.land = land = await mk(.35, createLand); W.veg = veg = await mk(.6, createVeg); W.water = water = await mk(.68, createWater); W.buildings = buildings = await mk(.95, createBuildings); water.setPiers(piers);
      for (const m of old) m.group.traverse((o) => { o.geometry?.dispose(); o.userData.free?.dispose(); if (o.material?.map?.isCanvasTexture) o.material.map.dispose(); o.shadow?.map?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const t of [].concat(o.material || [])) t.dispose(); });
      sim.terrain(); sim.share = MAPS[id].share; return true;
    },
    snap() { stalls = stallsTo; tower = towerTo; for (let i = 0; i < 3; i++) gateShut[i] = gateTo[i]; buildings.openStalls(stalls); buildings.lightTower(tower); for (let i = 0; i < 3; i++) buildings.shutGate(i, gateShut[i]); },
    /** Phản ứng hình ảnh với sự kiện của lõi vật lý. quiet = chỉ cập nhật trạng thái (tua nhanh). */
    event(e, quiet) {
      if (e.type === 'GATE_SHUT') { gateTo[e.gate] = 1; if (!quiet && WEATHERS[env.weather].wall) for (const d of [-12.6, 12.6]) atm.lightning(tmp.fromArray(toWorld(GATES[e.gate], d, 13, w)), 1); }
      else if (e.type === 'FINISH' && e.place === 1) { towerTo = 1; if (!quiet) W.beaconAt = t + 1.1; }
      else if (!quiet && e.type === 'SPLASH') { const h = sim.horses[e.horse]; toWorld(h.s + .6, h.d, .05, w); fx.splash(w, Math.min(1.4, e.speed / 14)); }
      else if (!quiet && (e.type === 'SINK' || e.type === 'POT') && !paved(sim.horses[e.horse].s)) { const h = sim.horses[e.horse]; toWorld(h.s, h.d, .05 + h.h, w); fx.landing(w, h.speed * (e.type === 'POT' ? .5 : 1)); }
    },
    /** Đặt ngựa theo lõi vật lý; W.dust = có bụi và dấu móng. */
    pose(dt, dust = true) { W.dust = dust; for (const h of sim.horses) { frame(h.s, f); toWorld(h.s, h.d, h.h, w); h.x = w[0]; h.y = w[1]; h.z = w[2]; h.yaw = f.yaw; h.pitch = f.pitch; if (h.h < 0) { const g = (dip(sim.obstacles, h.s + .9, h.d, false) - dip(sim.obstacles, h.s - .9, h.d, false)) / 1.8; h.pitch -= Math.atan(g) * .8; } horses.setPose(h.i, h); } },
    /** Mỗi móng chạm đất: tung bụi hoặc bùn đúng chỗ, in dấu lên đường. */
    touch() {
      const wet = ctx.U.uWet.value; for (const c of horses.contacts) { const h = sim.horses[c.i]; if (onBridge(h.s) || c.speed < 2) continue; if (paved(h.s)) { if (wet > .3 && c.speed > 3) { frame(h.s, f); dir[0] = Math.sin(f.yaw); dir[1] = Math.cos(f.yaw); tmp.set(c.x, c.y + .03, c.z); fx.emitHoof(tmp, c.speed * .5, 1, dir); } continue; } frame(h.s, f); dir[0] = Math.sin(f.yaw); dir[1] = Math.cos(f.yaw); tmp.set(c.x, c.y + .03, c.z); if (c.speed > 3) fx.emitHoof(tmp, c.speed, wet, dir); prints.add(c.x, c.y, c.z, f.yaw - (h.vd || 0) / Math.max(6, h.speed), Math.tan(f.pitch), wet, t); }
      prints.flush();
    },
    /** Cập nhật mọi thứ trừ camera. Gọi sau khi đã đặt camera. */
    update(dt, focus) {
      t += dt; const fs = focus ?? sim.player.s, U = ctx.U; st.focusS = fs; st.stormS = W.storm !== undefined ? W.storm : sim.running && WEATHERS[env.weather].wall ? sim.stormS : undefined; U.uFocusS.value = fs; { const [, a, c] = WINDS[env.wind], k = 1 - Math.exp(-dt * .8), g = 1 + .28 * Math.sin(t * .47) + .14 * Math.sin(t * 1.3), q = W.storm !== undefined; frame(fs, f); const A = q ? 4 + 5 * U.uStorm.value : a * g, C = q ? -1 : c * g, sn = Math.sin(f.yaw), cs = Math.cos(f.yaw);
        windX += (A * sn - C * cs - windX) * k; windZ += (A * cs + C * sn - windZ) * k; U.uWind.value.set(windX + .3 * Math.sin(t * .31), 0, windZ + .5); atm.fog.density += (FOG0 * (q ? 1 : WEATHERS[env.weather].fog) - atm.fog.density) * k; }
      const k = Math.max(0, Math.min(19, Math.floor(fs / 100))); if (k !== gustK) { gustK = k; const l = sim.gusts.slice(Math.max(0, k), k + 4); land.setGusts(l); fx.setGusts(l); }
      const go = (v, to, r) => (v < to ? Math.min(to, v + dt * r) : Math.max(to, v - dt * r));
      if (stalls !== stallsTo) buildings.openStalls(stalls = go(stalls, stallsTo, 4)); if (tower !== towerTo) buildings.lightTower(tower = go(tower, towerTo, .7));
      for (let i = 0; i < 3; i++) if (gateShut[i] !== gateTo[i]) { gateShut[i] = go(gateShut[i], gateTo[i], 2.6); buildings.shutGate(i, gateShut[i] ** 2); }
      if (W.beaconAt && t > W.beaconAt) { W.beaconAt = 0; fx.beacon(buildings.towerTop); }
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(); U.uCam.value.copy(camera.position);
      atm.update(dt, t, st); st.flash = U.uFlash.value; st.wet = U.uWet.value; st.storm = U.uStorm.value;
      land.update(dt, t, st); veg.update(dt, t, st); water.update(dt, t, st); buildings.update(dt, t, st); horses.update(dt, t, st); if (W.dust && dt > 0) W.touch(); else horses.contacts.length = 0; fx.update(dt, t, st);
    },
    render(dt) { post.render(dt); },
    setQuality(q) { if (q === ctx.quality) return; ctx.quality = q; for (const m of [atm, fx, land, veg, water, buildings, horses, post, prints]) m.setQuality(q); },
    resize(wd, ht, dpr) { camera.aspect = wd / ht; post.setSize(wd, ht, dpr); },
    /** Tua lõi vật lý tới thời điểm T (giây sau khi mở cổng) với kết quả luôn giống nhau. */
    seek(seed, T, until) { W.setup(seed); W.go(); let n = 0; while (sim.time < T && n++ < 20000) { sim.step(1 / 60); for (const e of sim.drain()) W.event(e, true); if (until?.(sim)) break; } W.snap(); W.pose(0, false); return sim.time; },
  };
  return W;
}
