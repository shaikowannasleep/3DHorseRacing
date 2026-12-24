// Cầu nối JS <-> lõi C++ (native/race.cpp). Bước cố định 1/120 s, nội suy khi xuất, không cấp phát mỗi khung.
import bytes from '../public/race.wasm';
import { frame } from './course.js';
const STEP = 1 / 120, STATE = ['stall', 'race', 'out', 'done'];
const EV = [['POT', 'horse', 'speed'], ['SINK', 'horse', 'speed'], ['PAVE', 'horse'], ['STUMBLE', 'horse', 'obstacle'], ['SPLASH', 'horse', 'speed'], ['LEAD', 'horse', 'from'], ['GATE_SHUT', 'gate'], ['FINISH', 'horse', 'place', 'time'], ['SLIP', 'horse'], ['BUMP', 'horse', 'other', 'power'], ['SPLIT', 'gate', 'horse', 'time'], ['SPRINT', 'horse']];
/** Nết chạy theo horse.persona. */
export const PERSONAS = ['Lì lợm', 'Thích dẫn đầu', 'Để dành cho cuối', 'Chuyên núp gió', 'Bất chấp ổ gà', 'Nhát nước', 'Săn làn gió', 'Chạy đều', 'Bốc đồng', 'Lão luyện', 'Bền và hợp bùn', 'Hung hăng'];
/** Pha sải lúc từng vó (sau trái, sau phải, trước trái, trước phải) chạm đất trong nước đại; đo từ clip gốc bằng tools/gait.mjs. */
export const HOOF_PHASES = [.53, .68, .87, .03];

export async function createSim(seed = 1) {
  const { instance } = await WebAssembly.instantiate(bytes, {}), X = instance.exports; X._initialize?.();
  const F = (p, n) => new Float64Array(X.memory.buffer, p, n), cols = X.horse_cols(), H = F(X.horses_ptr(), 12 * cols), G = F(X.head_ptr(), 16), E = F(X.events_ptr(), 256 * 5), S = F(X.setup_ptr(), 528), NT = X.terrain_len(), T = F(X.terrain_ptr(), NT * 2);
  const terrain = () => { const a = {}, b = {}; for (let i = 0; i < NT; i++) { const s = -160 + i * 10; T[i] = -frame(s, a).pitch; frame(s - 5, a); T[NT + i] = -(frame(s + 5, b).yaw - a.yaw) / 10; } X.terrain(); }; terrain();   // dốc và cua của đường thật
  let acc = 0;
  const horses = Array.from({ length: 12 }, (_, i) => ({ i, s: 0, d: 0, h: 0, speed: 0, vd: 0, stride: 0, strides: 0, gait: 0, state: 'stall', stamina: 1, effort: 0, draft: false, stumble: 0, rank: i + 1, place: 0, burst: false, gust: false, air: 0, finishTime: 0, persona: 0, mud: 0, slip: 0 }));
  const publish = () => {
    X.publish(acc / STEP);
    for (let i = 0, o = 0; i < 12; i++, o += cols) {
      const h = horses[i]; h.s = H[o]; h.d = H[o + 1]; h.h = H[o + 2]; h.speed = H[o + 3]; h.vd = H[o + 4]; h.stride = H[o + 5]; h.strides = H[o + 6]; h.gait = H[o + 7]; h.state = STATE[H[o + 8]];
      h.stamina = H[o + 9]; h.effort = H[o + 10]; h.draft = H[o + 11] > 0; h.stumble = H[o + 12]; h.rank = H[o + 13]; h.place = H[o + 14]; h.burst = H[o + 15] > 0; h.gust = H[o + 16] > 0; h.air = H[o + 17]; h.finishTime = H[o + 18]; h.persona = H[o + 19]; h.mud = H[o + 20]; h.slip = H[o + 21];
    }
    sim.time = G[0]; sim.stormS = G[1]; sim.finished = G[2]; sim.allDone = G[3] > 0; sim.last = G[4]; sim.leader = horses[G[5]];
  };
  const pull = () => {
    const n = X.event_count();
    for (let k = 0; k < n; k++) { const def = EV[E[k * 5]], e = { type: def[0] }; for (let q = 1; q < def.length; q++) e[def[q]] = E[k * 5 + q]; sim.events.push(e); }
    if (n) X.clear_events(); if (sim.events.length > 1024) sim.events.splice(0, sim.events.length - 1024);
  };
  const sim = {
    horses, player: horses[0], leader: horses[0], gusts: [], obstacles: [], pave: [], share: .35, events: [], seed, time: 0, stormS: 0, finished: 0, allDone: false, running: false, last: 0,
    /** Con đang được theo dõi: camera, âm thanh và giao diện bám theo. */
    follow(i) { sim.player = horses[i]; },
    reset(sd = sim.seed) {
      sim.seed = sd; acc = 0; sim.running = false; sim.events.length = 0; const n = X.reset(sd >>> 0, sim.share); sim.gusts.length = sim.obstacles.length = sim.pave.length = 0;
      for (let i = 0; i < 20; i++) sim.gusts.push({ s0: i * 100, s1: i * 100 + 100, d: S[i * 2], w: S[i * 2 + 1], hw: S[i * 2 + 1] });
      for (let i = 0, o = 40; i < n; i++, o += 6) sim.obstacles.push({ i, type: ['pothole', 'puddle', 'sinkhole'][S[o]], s: S[o + 1], d: S[o + 2], w: S[o + 3], hw: S[o + 3] / 2, len: S[o + 4], depth: S[o + 5] });
      for (let i = 0; i < 4; i++) sim.pave.push([S[520 + i * 2], S[521 + i * 2]]);
      publish(); return sim;
    },
    /** Đọc lại dốc và cua khi đổi bản đồ. */
    terrain,
    /** wet 0..1, wind m/s dọc đường (+ xuôi), cross m/s ngang (+ sang phải), storm: có bức tường bão đuổi hay không. */
    env({ wet = 0, wind = 4, cross = 0, storm = true }) { X.env(wet, wind, cross, storm ? 1 : 0); },
    go() { X.go(); sim.running = true; },
    step(dt) { acc += Math.min(.25, Math.max(0, dt || 0)); while (acc >= STEP - 1e-9) { X.step(); acc = Math.max(0, acc - STEP); pull(); } publish(); return sim; },
    drain() { return sim.events.splice(0); },
    _tune: (i, v) => X.tune(i, v),
  };
  return sim.reset(seed);
}
