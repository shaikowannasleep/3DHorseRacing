import { createUI, ROSTER } from '../src/ui.js'; import { createSim } from '../src/sim.js';
document.body.style.background = 'linear-gradient(#2c3440,#8a5a38 45%,#241a13)';
const sim = await createSim(7), ui = createUI({}); sim.autopilot(new URLSearchParams(location.search).get('idle') === null);
window.run = (T) => { let t = 0; const log = {}; ui.startRace(sim.horses.map((h) => ({ i: h.i, ...ROSTER[h.i] }))); sim.go(); while (t < T && !sim.allDone && !(sim.horses[0].state === 'out' && T > 900)) { sim.step(1 / 60, ui.input); ui.consume(); for (const e of sim.drain()) { log[e.type] = (log[e.type] || 0) + 1; ui.event(e); } ui.update(sim, 1 / 60); t += 1 / 60; } return JSON.stringify([t, sim.horses[0].state, log]); };
window.ui = ui; window.sim = sim; window.READY = true;
