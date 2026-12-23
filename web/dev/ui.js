import { createUI, ROSTER } from '../src/ui.js';
document.getElementById('gl').style.display = 'none';
document.body.style.background = 'radial-gradient(ellipse 40% 34% at 60% 40%,#f3b56a 0,#b8693a 34%,rgba(80,46,34,0) 100%),linear-gradient(180deg,#2c3440 0,#7a5a48 38%,#8a5a38 46%,#4a3222 58%,#241a13 100%)';
localStorage.clear(); const log = (n) => (a) => { window.LOG.push(a === undefined ? n : n + ':' + a); }; window.LOG = [];
const ui = createUI({ start: log('start'), restart: log('restart'), intro: log('intro'), resume: log('resume'), pause: log('pause'), quality: log('quality'), mute: log('mute'), title: log('title') });
const mk = (ps, storm, gate, prank) => { const hs = ROSTER.map((r, i) => ({ i, s: 0, d: (i % 5) * 3 - 6, h: 0, speed: 16.4, state: 'race', ember: .72, combo: 8, draft: 0, place: 0 })); let k = 0; for (let r = 1; r <= 12; r++) { const i = r === prank ? 0 : ++k; hs[i].s = ps + (prank - r) * 7 + (r > prank ? -2 : 0); hs[i].speed = 17 - r * .1; } return { horses: hs, beat: { phase: .55, period: .5 }, stormS: storm, gusts: [], time: 48.3, gate, alive: 12 }; };
window.ui = ui; window.mk = mk;
window.view = (n) => {
  ui.hideAll(); const race = (s, evs = []) => { ui.startRace(ROSTER.map((r, i) => ({ i, ...r }))); for (let i = 0; i < 12; i++) ui.update(s, .1); evs.forEach((e) => ui.event(e)); ui.update(s, .1); window.S = s; };
  if (n === 'load') ui.loading(.62, 'Đang dựng đường đua');
  if (n === 'title') ui.title(); if (n === 'how') { ui.title(); document.querySelector('.js-go').click(); }
  if (n === 'race') { const s = mk(212, 120, 0, 5); s.horses[0].draft = .8; s.gusts = [{ s0: 200, s1: 300, d: s.horses[0].d, w: 4 }]; race(s, Array(12).fill({ type: 'BEAT_PERFECT' })); }
  if (n === 'urgent') { const s = mk(430, 398, 0, 11); s.horses[0].ember = .12; s.horses[0].combo = 0; race(s, [{ type: 'BEAT_MISS' }]); }
  if (n === 'gate') { const s = mk(1030, 985, 2, 4); for (const h of [...s.horses].sort((a, b) => a.s - b.s).slice(0, 6)) h.state = 'out'; race(s); ui.event({ type: 'GATE_SHUT', gate: 1 }); }
  if (n === 'count') { race(mk(0, -80, 0, 6)); ui.countdown(2); }
  if (n === 'hint') { race(mk(40, -30, 0, 6)); ui.hint(document.querySelector('.touch') ? 'Chạm nút móng khi vòng cam khép vào' : 'Nhấn <span class="vb-key">Space</span> khi vòng cam khép vào móng'); }
  if (n === 'pause') { race(mk(212, 120, 0, 5)); document.querySelector('.vb-pb').click(); }
  if (n === 'win' || n === 'lost') { const s = mk(1990, 1800, 3, n === 'win' ? 1 : 8); const o = [...s.horses].sort((a, b) => b.s - a.s); o.forEach((h, i) => { if (i > 2) h.state = 'out'; else { h.state = 'done'; h.place = i + 1; } }); race(s); if (n === 'win') o.slice(0, 3).forEach((h, i) => ui.event({ type: 'FINISH', horse: h.i, place: i + 1, time: 121.37 + i * .8 })); localStorage.setItem('vobao.best', 125); ui.results(n === 'win' ? { place: 1, time: 121.37, ember: .18, bestCombo: 41 } : { time: 63.2, gate: 2, ember: 0, bestCombo: 17 }); }
  if (n === 'intro') ui.intro();
};
document.fonts.ready.then(() => { window.READY = true; });
