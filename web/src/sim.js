// Cầu nối JS <-> lõi C++ (native/race.cpp). Bước cố định 1/120 s, nội suy khi xuất, không cấp phát mỗi khung.
import bytes from '../public/race.wasm';
import { GATE_PASS } from './course.js';
const STEP = 1 / 120, STATE = ['stall', 'race', 'out', 'done'];
const EV = [['BEAT_PERFECT', 'combo', 'err'], ['BEAT_GOOD', 'combo', 'err'], ['BEAT_MISS', 'combo', 'err'], ['JUMP', 'horse'], ['LAND', 'horse'], ['CLEAN_JUMP', 'horse', 'obstacle'],
  ['STUMBLE', 'horse', 'obstacle'], ['SPLASH', 'horse', 'speed'], ['OVERTAKE', 'from', 'to'], ['GATE_SHUT', 'gate', 'last', 'pass'], ['SWALLOWED', 'horse', 'gate', 'place'],
  ['PLAYER_OUT', 'gate', 'place'], ['FINISH', 'horse', 'place', 'time'], ['GUST_IN', 'lane'], ['DRAFT_IN'], ['HOOF', 'foot', 'speed']];
/** Tính cách theo horse.persona (0 = Hạt Dẻ). */
export const PERSONAS = ['player', 'frontrunner', 'closer', 'drafter', 'jumper', 'nervous', 'gusthunter', 'steady', 'hothead', 'veteran', 'plodder', 'aggressive'];
/** Pha sải lúc từng vó (foot 0..3) chạm đất. */
export const HOOF_PHASES = [0, .13, .30, .45];

export async function createSim(seed = 1) {
  const { instance } = await WebAssembly.instantiate(bytes, {}), X = instance.exports;
  X._initialize?.();
  const F = (p, n) => new Float64Array(X.memory.buffer, p, n), cols = X.horse_cols(), H = F(X.horses_ptr(), 12 * cols), G = F(X.head_ptr(), 16), E = F(X.events_ptr(), 256 * 5), S = F(X.setup_ptr(), 160);
  let acc = 0, tap = 0, jump = 0;
  const horses = Array.from({ length: 12 }, (_, i) => ({ i, s: 0, d: 0, h: 0, speed: 0, vd: 0, stride: 0, strides: 0, gait: 0, state: 'stall', ember: 1, combo: 0, draft: false, stumble: 0, rank: i + 1, place: 0, burst: false, gust: false, air: 0, finishTime: 0, persona: 0 }));
  const publish = () => {
    X.publish(acc / STEP);
    for (let i = 0, o = 0; i < 12; i++, o += cols) {
      const h = horses[i]; h.s = H[o]; h.d = H[o + 1]; h.h = H[o + 2]; h.speed = H[o + 3]; h.vd = H[o + 4]; h.stride = H[o + 5]; h.strides = H[o + 6]; h.gait = H[o + 7]; h.state = STATE[H[o + 8]];
      h.ember = H[o + 9]; h.combo = H[o + 10]; h.draft = H[o + 11] > 0; h.stumble = H[o + 12]; h.rank = H[o + 13]; h.place = H[o + 14]; h.burst = H[o + 15] > 0; h.gust = H[o + 16] > 0; h.air = H[o + 17]; h.finishTime = H[o + 18]; h.persona = H[o + 19];
    }
    sim.time = G[0]; sim.beat.phase = G[1]; sim.beat.period = G[2]; sim.beat.active = G[9] > 0; sim.stormS = G[3]; sim.gate = G[4]; sim.alive = G[5]; sim.gatePassed = G[6]; sim.gatePass = GATE_PASS[G[4]] ?? 3;
    sim.finished = G[7] > 0; sim.allDone = G[8] > 0; sim.emberLocked = G[10] > 0;
  };
  const pull = () => {
    const n = X.event_count();
    for (let k = 0; k < n; k++) { const def = EV[E[k * 5]], e = { type: def[0] }; for (let q = 1; q < def.length; q++) e[def[q]] = E[k * 5 + q]; sim.events.push(e); }
    if (n) X.clear_events(); if (sim.events.length > 1024) sim.events.splice(0, sim.events.length - 1024);
  };
  const sim = {
    horses, player: horses[0], beat: { phase: 0, period: 1, active: false }, gusts: [], obstacles: [], events: [], seed,
    time: 0, stormS: 0, gate: 0, gatePassed: 0, gatePass: 9, alive: 12, finished: false, allDone: false, emberLocked: false, running: false,
    reset(sd = sim.seed) {
      sim.seed = sd; acc = tap = jump = 0; sim.running = false; sim.events.length = 0; const n = X.reset(sd >>> 0);
      sim.gusts.length = sim.obstacles.length = 0;
      for (let i = 0; i < 20; i++) sim.gusts.push({ s0: i * 100, s1: i * 100 + 100, d: S[i * 2], w: S[i * 2 + 1], hw: S[i * 2 + 1] });
      for (let i = 0, o = 40; i < n; i++, o += 5) sim.obstacles.push({ i, type: S[o] ? 'puddle' : 'hurdle', s: S[o + 1], d: S[o + 2], w: S[o + 3], hw: S[o + 3] / 2, len: S[o + 4] });
      publish(); return sim;
    },
    go() { X.go(); sim.running = true; },
    step(dt, input) {
      acc += Math.min(.1, Math.max(0, dt || 0));
      if (input?.tap) tap = 1; if (input?.jump) jump = 1;                         // giữ sự kiện tới bước kế nếu khung quá ngắn
      const steer = +input?.steer || 0, burst = input?.burst ? 1 : 0;
      while (acc >= STEP - 1e-9) { X.step(steer, burst, tap, jump); acc = Math.max(0, acc - STEP); tap = jump = 0; pull(); }
      publish(); return sim;
    },
    drain() { return sim.events.splice(0); },
    autopilot(on = true) { X.autopilot(on ? 1 : 0); },
    _tune: (i, v) => X.tune(i, v),
  };
  return sim.reset(seed);
}
