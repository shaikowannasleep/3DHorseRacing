// VÓ BÃO — dê tự đua, người chơi là khán giả: chọn con để theo, góc máy, thời tiết, tốc độ và đồ trang trí.
import { createWorld, ROSTER, WEATHERS, WINDS, HOURS } from './world.js';
import { createUI, store, RATES } from './ui.js';
import { createCameras, VIEWS } from './cameras.js';
import { createAudio, renderIntroScore } from './audio.js';
import { createDirector, CUES, DURATION } from './director.js';
import { CATALOG, SETS, hidden, wearDefault } from './decor.js';
import { createGacha, draw, idOf, put, ODDS, PITY, PRIZES } from './gacha.js';
import { createBrush, unwrap } from './brush.js';
import { COATS, SILKS } from './horse.js';
import { createPhoto, LENS } from './photo.js';
import { measure, DYE_COLORS } from './hair.js';
import { createStudio, startRecorder, saveFile, ANGLES, POSES, RATIOS, LUX } from './studio.js';
import { PERSONAS } from './sim.js';
import { createPace } from './pace.js';
import { breedOf, breedLook, BREEDS } from './breeds.js';
import { frame, toWorld, height, onBridge, MAPS } from './course.js';

const Q = new URLSearchParams(location.search), MANUAL = Q.has('manual'), FILM = Q.has('film');
const audio = createAudio(), $ = (id) => document.getElementById(id), mobile = matchMedia('(pointer:coarse)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const SKINS = [0, '#f2efe6', '#e3cfa6', '#c98d4b', '#8a4b22', '#4a2a18', '#1a1618', '#8f959c', '#f3a6c0', '#e0353f', '#f08a24', '#e9c832', '#4fae54', '#2a8fd0', '#5b46c9', '#28d3c4'];
const hex = (h) => '#' + h.toString(16).padStart(6, '0'), pairs = (o) => Object.entries(o).map(([k, v]) => [k, v.name ?? v[0]]), parse = (k, d) => { try { return JSON.parse(store.get(k, '')) ?? d; } catch { return d; } };
let studio, photoCam, from = '', slim = false, ratio = innerHeight > innerWidth ? 'tall' : 'wide', shotFile = null, W, cams, mode = 'load', seed = 3 + (Date.now() % 9973), count = 0, auto = true, stopScore = null, introT = 0, lastCount = -1, director, slow = 1, rate = 1, rateWas = 1, fin = '', finT = 0, titleCut = 0, titleShot = -1, titleTo = 8;
let fav = clamp(+store.get('fav', 0) || 0, 0, 11), wins = parse('wins', []), looks = parse('looks', {}); let homeMap = MAPS[store.get('map', '')] ? store.get('map', '') : 'valley'; const env = { weather: 'storm', wind: 'tail', hour: 'dusk', ...parse('env', {}) };

// đồ đã lưu từ bản trước: dây cương tách khỏi nhóm "Trên đầu" thành nhóm riêng
if (store.get('lv', '1') === '1') { for (const o of Object.values(looks)) if (o.head) { if (o.head === 1) o.bridle = 1; o.head--; } store.set('looks', JSON.stringify(looks)); store.set('lv', '2'); }
// bản ngựa đổi thành bản dê: số giống cũ trỏ sang giống khác, nên bỏ giống và kiểu lông đi kèm, giữ nguyên quần áo
if (store.get('lv', '1') !== '3') { for (const o of Object.values(looks)) for (const k of ['breed', 'hair', 'mane', 'dye', 'mdye', 'skin']) delete o[k]; store.set('looks', JSON.stringify(looks)); store.set('bag', JSON.stringify(Object.fromEntries(Object.entries(parse('bag', {})).filter(([k]) => !k.startsWith('breed:'))))); store.set('lv', '3'); }
// rương: mọi món đều mở khoá sẵn, rương chỉ để bấm cho vui và sưu tập
const CHESTS = 999; let chests = clamp(+store.get('chests', CHESTS) || 0, 0, CHESTS), dry = +store.get('dry', 0) || 0, bag = parse('bag', {}), gacha = null, home = 'stable', card = 0, brush = null, nib = null;
const ui = createUI({ sets: SETS, odds: ODDS, oddsNote: `Mở 10 chắc chắn có ít nhất một món Tím trở lên. ${PITY} rương liền không ra Đỏ hoặc Cam thì rương kế tiếp chắc chắn ra. Mọi món đã mở khoá sẵn trong phòng trang trí.`,  roster: ROSTER, maps: pairs(MAPS), weathers: pairs(WEATHERS), winds: pairs(WINDS), hours: pairs(HOURS), views: VIEWS, catalog: CATALOG, angles: [...Object.entries(ANGLES).map(([k, v]) => [k, v.n]), ['spin', 'Tự xoay']], poses: pairs(POSES), ratios: pairs(RATIOS), skins: SKINS, lens: LENS, swatches: SILKS.map((s) => [hex(s.a), hex(s.b)]) }, {
  start: () => { audio.unlock(); race(); }, restart: () => race(), title: () => title(), stable: () => stable(), intro: () => playIntro(), skipIntro: () => endIntro(),
  pause: () => { if (mode === 'race') { mode = 'pause'; audio.pause(true); } }, resume: () => { if (mode === 'pause') { mode = 'race'; audio.pause(false); last = performance.now(); } },
  closeup: (k) => { if (studio?.on) { studio.angle(k); ui.mark('st-view', k); } }, photo: () => shoot(), snap: () => snap(), unsnap: () => unsnap(), unlens: () => { photoCam.reset(); ui.lens(photoCam.values); }, lens: (k, v) => photoCam.set(k, v), key: (c, down) => photoCam?.key(c, down), pan: (x, y) => { if (mode === 'photo') photoCam.pan(x, y); }, panel: (open) => { slim = !open; }, record: () => record(), save: () => shotFile && saveFile(shotFile.blob, shotFile.name).then(() => ui.shot(null, 'Đã lưu.'), () => ui.shot(null, 'Chưa lưu được. Hãy bấm lại và đồng ý tải về.')),
  mute: (b) => audio.mute(b), quality: (q) => setQuality(q), tick: (k) => audio.tick(k), pick, follow, drag: (x, y) => { if (mode === 'photo') photoCam.orbit(x, y); else if (mode === 'stable') studio.drag(x, y); else if (mode === 'gacha') gacha.drag(x); else cams.drag(x, y); },
  zoom: (k) => { if (mode === 'photo') photoCam.zoom(k); else if (mode === 'stable') studio.zoom(k); else if (mode !== 'gacha') cams.zoom(k); },
  gacha: () => chest(), ungacha: () => unchest(), open: (n) => openChest(n), tapChest: () => tapChest(), skipChest: () => gacha?.skip(), wearIt: () => wearIt(), card: (i) => showCard(i), refill: () => { chests = CHESTS; store.set('chests', chests); gacha.reset(); chestUI('idle'); },
  ink: (k, x, y, o) => inkBy(k, x, y, o),
  random: () => dress({ ...surprise(), skin: Math.random() < .6 ? 0 : SKINS[1 + Math.random() * (SKINS.length - 1) | 0], ht: .7 + Math.random() * .8, hm: .7 + Math.random() * .8, tt: .8 + Math.random() * .6, tm: .8 + Math.random() * .6, nt: 1, nm: 1, sw: Math.random() * SILKS.length | 0 }), plain: () => { delete looks[fav]; dress(); }, swatch: (i) => dress({ sw: i }),
});

// ---------- lựa chọn của người xem
function pick(k, v) {
  if (k === 'map') return changeMap(v);
  if (k in env) { env[k] = v; store.set('env', JSON.stringify(env)); ui.mark(k, v); W.setEnv({ [k]: v }); }
  else if (k === 'view') { cams.set(v); ui.mark('view', v); }
  else if (k === 'rate') { const L = RATES.map((r) => +r[0]); setRate(v === 'toggle' ? (rate ? 0 : rateWas || 1) : v === 'up' || v === 'down' ? L[clamp(L.indexOf(rate) + (v === 'up' ? 1 : -1), 0, L.length - 1)] : +v); }
  else if (k === 'st-view') { studio.angle(v); ui.mark(k, v); } else if (k === 'st-pose') { studio.setPose(v); ui.mark(k, v); } else if (k === 'st-ratio') { ratio = v; ui.mark(k, v); ui.ratio(aspect()); }
  else if (k === 'w-breed') dress(breedWear(+v)); else if (k === 'w-set') dress({ ...Object.fromEntries(CATALOG.filter(([q]) => q !== 'breed').map(([q]) => [q, 0])), ...SETS[+v][2], ink: 0 });
  else if (k.startsWith('w-')) dress({ [k.slice(2)]: String(v)[0] === '#' ? v : +v });
}
/** Đổi bản đồ: dựng lại cảnh sau màn hình chờ rồi trở về đúng chỗ đang xem. */
async function changeMap(id, keep) {
  if (!MAPS[id] || mode === 'load' || W.map === id) return; const back = mode; mode = 'load'; stopScore?.(); stopScore = null; ui.loading(.03, `Đang dựng ${MAPS[id].name.toLowerCase()}: ${MAPS[id].note}.`); await new Promise((r) => setTimeout(r, 60));
  await W.setMap(id, (p) => ui.loading(p)); if (!keep) { homeMap = id; store.set('map', id); } ui.mark('map', id); W.setup(seed); W.setEnv(env, true); ui.loading(1); if (keep) mode = 'wait'; else if (back === 'race' || back === 'pause') race(); else title(); last = performance.now();
}
function setRate(r) { if (rate) rateWas = rate; rate = r; ui.mark('rate', r); }
function follow(i) { fav = i; store.set('fav', i); W.sim.follow(i); ui.follow(i, PERSONAS[W.sim.horses[i].persona]); if (mode === 'stable') dress(null); }

// ---------- trang trí: mỗi con nhớ bộ đồ riêng
const wearOf = (i) => { const o = looks[i] || {}, s = SILKS[o.sw ?? i]; return { ...wearDefault(i, SILKS[i]), ...o, a: s.a, b: s.b, c: s.c }; };
const lin = (c) => '#' + c.map((x) => Math.round(255 * Math.min(1, x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055)).toString(16).padStart(2, '0')).join('');
/** Màu đang có trên dê, để ô chọn màu mở ra đúng màu đó. */
const tint = (v, i, w) => { const br = breedOf(w), c = br?.c || COATS[i]; return typeof v === 'string' ? v.split(',') : v && DYE_COLORS[v] ? DYE_COLORS[v].slice(1, 3).map(lin) : br?.md ? br.md.slice(1, 3).map(lin) : [hex(c.m), hex(c.mt)]; };
/** Đổi giống: bờm, tóc theo giống, trả màu lông về nguyên bản, cởi những món che kín bộ lông. 0 = giống gốc của con đó. */
const breedWear = (v) => { const b = BREEDS[v - 1]; return b ? { ...breedLook(v), armor: 0, paint: 0, ...(b.horn ? { head: 0, mask: 0 } : {}), ...(b.wing ? { back: 0 } : {}) } : { breed: 0, dye: 0, mdye: 0, skin: 0 }; };
/** Bộ ngẫu nhiên: vài nhóm có đồ, vài nhóm để trống, không mặc hai lớp che nhau. */
const PICK = { breed: .7, armor: .12, back: .6, head: .55, neck: .55, bridle: .5, top: .35, pants: .35, shoes: .35, bag: .2, hoof: .4, wrap: .3, mask: .15, eye: .3, paint: .45, sticker: .3, lash: .3, shadow: .35, blush: .3, lip: .3, hair: .75, dye: .7, mane: .75, mdye: .7 };
function surprise() { const w = Object.fromEntries(CATALOG.map(([k, , l]) => [k, Math.random() < PICK[k] ? 1 + (Math.random() * (l.length - 1) | 0) : 0])); if (w.armor) w.top = w.pants = w.mask = w.bag = 0; if (w.shoes) w.hoof = w.wrap = 0; if (w.pants) w.wrap = 0; if (w.mask) w.sticker = w.shadow = w.blush = 0; const b = breedOf(w); if (b) { w.paint = 0; if (b.horn) w.head = w.mask = 0; if (b.wing) w.back = 0; if (b.horn || b.wing) w.armor = 0; } return { ...w, ink: 0 }; }
const setOf = (w) => SETS.findIndex(([, , o]) => CATALOG.every(([k]) => k === 'breed' || (w[k] || 0) === (o[k] || 0)));
const looksOf = (i, w) => ({ chests, hidden: hidden(w), set: setOf(w), dims: { hair: measure(true, w.hair), mane: measure(false, w.mane) }, colors: { dye: tint(w.dye, i, w), mdye: tint(w.mdye, i, w), skin: [w.skin || hex((breedOf(w)?.c || COATS[i]).b)] } });
const titleOf = (i, w) => { const b = breedOf(w)?.n; return [b, wins[i] ? `đã thắng ${wins[i]} cuộc` : b ? '' : COATS[i].desc || 'Chưa thắng cuộc nào'].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()); };
function dress(o) { if (o) { looks[fav] = { ...looks[fav], ...o }; } if (o !== null) store.set('looks', JSON.stringify(looks)); const w = wearOf(fav); if (o !== null) W.horses.wear(fav, w); ui.stable(fav, w, titleOf(fav, w), looks[fav]?.sw ?? fav, looksOf(fav, w)); }
function stable() {
  mode = 'stable'; stopScore?.(); stopScore = null; audio.pause(false); audio.music('title'); studio ??= createStudio(W); W.sim.follow(fav); dress(null); studio.enter(fav); ui.mark('st-view', 'three'); ui.mark('st-pose', studio.pose); ui.mark('st-ratio', ratio); last = performance.now();
}
function stableTick(dt) { studio.enter(fav); const tall = innerHeight > innerWidth, plain = studio.busy; const open = !plain && !slim; shift = damp(shift, open ? 1 : 0, 9, dt || 1); studio.tick(dt, plain || tall ? 0 : -.13 * shift, !plain && tall ? -.13 * shift : 0); }
let shift = 1;

// ---------- cọ vẽ tay lên da
const inkNew = () => Date.now().toString(36) + (Math.random() * 1e4 | 0);
function inkBy(k, x, y, o) {
  if (k === 'undo' || k === 'clear') { const F = looks[fav]?.free; if (F?.length) dress({ free: k === 'undo' ? F.slice(0, -1) : [], rev: inkNew() }); return; }
  if (k === 'up') { nib = null; store.set('looks', JSON.stringify(looks)); return; } if (mode !== 'stable') return false; if (k === 'move' && !nib) return; brush ??= createBrush(W); const P = brush.pick(fav, x / innerWidth, y / innerHeight); if (!P) { if (nib) nib.L = null; return false; }
  const u = unwrap(P), at = u.p.map((v) => +v.toFixed(4)); if (k === 'down') nib = { o, L: null }; let L = nib.L; const e = L && L.p[L.p.length - 1], d = e ? Math.hypot(e[0] - at[0], e[1] - at[1]) : 0; if (L && d < .002) return true;
  if (L && L.f === u.f && d < .16) { L.p.push(at); W.horses.draw(fav, L, L.p.length - 1); return true; }
  L = nib.L = { p: [at], w: nib.o.w, c: nib.o.c, f: u.f }; const l = looks[fav] ??= {}; if (l.free?.length) { l.free.push(L); W.horses.draw(fav, L, 0); } else { l.free = [L]; l.rev = inkNew(); W.horses.wear(fav, wearOf(fav)); } return true;
}

// ---------- rương gacha
const owned = () => `${Object.keys(bag).length}/${PRIZES.length}`, chestUI = (s) => ui.gacha(s, chests, owned());
const chestOf = () => createGacha(W, { audio, onStrike: (k, t, up, n) => ui.level(t, n - k), onOpen: () => ui.level(gacha.level, 0), onReveal: (L, best) => { chestUI('show'); if (L.length > 1) ui.ten(L); card = L.indexOf(best); ui.won(best, bag[idOf(best)], L.length > 1 ? card : -1); }, onThumb: (i, cv) => ui.face(i, cv) });
async function chest() {
  if (mode !== 'stable' && mode !== 'title') return; home = mode; mode = 'wait'; audio.unlock(); stopScore?.(); stopScore = null; audio.pause(false); audio.music('title');
  gacha ??= await chestOf();
  studio?.leave(); W.sim.follow(fav); gacha.enter(fav, wearOf(fav)); mode = 'gacha'; chestUI('idle'); last = performance.now();
}
function unchest() { if (mode !== 'gacha') return; gacha.leave(); if (home === 'title') title(); else stable(); }
function openChest(n) {
  if (mode !== 'gacha' || gacha.state === 'charge' || gacha.state === 'open') return; n = Math.min(n, chests); if (!n) return; const r = draw(n, dry); dry = r.dry; chests -= n; for (const p of r.list) bag[idOf(p)] = (bag[idOf(p)] || 0) + 1; store.set('chests', chests); store.set('dry', dry); store.set('bag', JSON.stringify(bag)); chestUI('roll'); gacha.start(r.list);
}
function tapChest() { if (mode !== 'gacha') return; if (gacha.state === 'idle') openChest(1); else gacha.tap(); }
function showCard(i) { const p = gacha.list[i]; if (!p) return; card = i; gacha.show(p); ui.won(p, bag[idOf(p)], i); }
/** Mặc món đang xem cho con dê rồi mở tiếp được ngay. */
function wearIt() { const p = gacha?.list[card]; if (mode !== 'gacha' || !p) return; const w = wearOf(fav); looks[fav] = { ...looks[fav], ...put(w, p) }; store.set('looks', JSON.stringify(looks)); gacha.setBase(wearOf(fav)); unchestTo(); }
function unchestTo() { home = 'stable'; unchest(); }
/** Đổi khung hình của canvas sang tỉ lệ xuất, chạy fn rồi trả lại như cũ. */
function framed(k = 1) { const [, w, h] = RATIOS[ratio], cv = $('gl'); cv.style.objectFit = 'contain'; cv.style.background = '#0a1d45'; W.resize(w, h, k); W.post.cut(); }
function unframe() { $('gl').style.objectFit = $('gl').style.background = ''; resize(); W.post.cut(); }
const stamp = (ext) => `vo-bao-${name(fav).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-')}-${Date.now() % 1e6}.${ext}`;
const aspect = () => { const [, w, h] = RATIOS[ratio]; return w / h; };
// ---------- chụp ảnh tự do: trong phòng chụp dê vẫn cử động, ngoài đường đua thì cả cuộc đua đứng hình
const subject = () => from === 'stable' ? { x: 0, y: 0, z: studio.z, yaw: 0 } : W.sim.horses[fav];
function snap() {
  if (mode !== 'race' && mode !== 'stable' || studio?.busy) return; from = mode; mode = 'photo'; const inS = from === 'stable'; if (!inS) audio.pause(true); photoCam ??= createPhoto(W);
  photoCam.open(subject(), inS ? { roam: 3.5, far: 10, exposure: LUX, floor: () => .08 } : { roam: 60, far: 60, floor: (x, z) => onBridge(W.sim.horses[fav].s) ? W.sim.horses[fav].y - .9 : height(x, z) + .15 }, inS ? studio.z : 0);
  if (inS) studio.free = (dt, z) => photoCam.apply(dt, subject(), z, aspect()); ui.ratio(aspect()); ui.mark('st-ratio', ratio); ui.photo(photoCam.values, inS);
}
function unsnap() { if (mode !== 'photo') return; photoCam.close(); W.post.cut(); if (from === 'stable') { studio.free = null; mode = 'stable'; dress(null); } else { mode = 'race'; audio.pause(false); ui.resume(); last = performance.now(); } }
/** Vẽ một khung của chế độ chụp. */
function photoTick(dt) { if (from === 'stable') { studio.tick(dt); return; } photoCam.apply(dt, subject(), 0, aspect()); W.update(0, W.sim.player.s); W.render(1); }
function shoot() {
  if (mode !== 'photo') return; framed(2); photoTick(0); audio.tick('press'); $('gl').toBlob((b) => { unframe(); if (b) { shotFile = { blob: b, name: stamp('png') }; ui.shot(b, ''); } }, 'image/png');
}
function record() {
  if (studio.busy) return; framed(1); studio.tick(0); const R = startRecorder($('gl')); if (!R) { unframe(); ui.shot(null, 'Trình duyệt này không quay được video. Hãy dùng Chrome, Edge hoặc Safari bản mới.'); return; }
  ui.recording(0); studio.record((p) => ui.recording(p), async () => { const b = await R.stop(); unframe(); ui.recording(-1); shotFile = { blob: b, name: stamp(b.type.includes('mp4') ? 'mp4' : 'webm') }; ui.shot(b, ''); });
}

// ---------- chất lượng hình
const cores = navigator.hardwareConcurrency || 4, autoQ = () => (mobile ? (cores >= 6 || (devicePixelRatio || 1) >= 2.5 ? 1 : 0) : cores >= 8 ? 2 : 1);   // Safari trên iPhone giấu số nhân thật, nên nhìn thêm màn hình
const pace = createPace({ phone: mobile, dpr: () => devicePixelRatio || 1, onRes: () => resize(), onDrop: () => { if (!W.ctx.quality) return false; W.setQuality(W.ctx.quality - 1); pace.quality(W.ctx.quality); resize(); return true; } });
function setQuality(q) { auto = q === 'auto'; W?.setQuality(auto ? autoQ() : q); if (W) pace.quality(W.ctx.quality); resize(); }
function resize() { if (!W || FILM || studio?.busy || mode === 'photo' && $('gl').style.objectFit) return; W.resize(innerWidth, innerHeight, pace.ratio); }

// ---------- màn hình chính: một cuộc đua đang chạy làm nền
function title() {
  mode = 'title'; studio?.leave(); stopScore?.(); stopScore = null; audio.pause(false); ui.hideAll(); W.seek(seed, 24); W.setEnv(env, true); W.sim.follow(fav); audio.music('title'); titleCut = 9; ui.title(); Object.assign(W.post.params, { letterbox: 0, fade: 0, aperture: 0 }); last = performance.now();
}
function titleTick(dt) {
  const sim = W.sim; sim.step(dt); for (const e of sim.drain()) W.event(e); if (sim.time > 88) { W.seek(seed, 12); W.setEnv(env); W.post.cut(); }
  titleCut += dt; if (titleCut > titleTo) { const L = ['head', 'side', 'drone', 'hoof']; titleShot = (titleShot + 1) % L.length; titleCut = 0; cams.set(L[titleShot]); titleTo = titleShot === 3 ? 5 : 8; }
  W.pose(dt); cams.update(dt, sim.player, ''); const C = W.camera; if (innerWidth > innerHeight) C.rotateY(.13);
}
// ---------- cuộc đua
function race() {
  stopScore?.(); stopScore = null; mode = 'race'; studio?.leave(); slow = 1; fin = ''; finT = 0; count = 3.6; lastCount = -1; W.setup(++seed); W.setEnv(env, true); W.snap(); W.pose(0, false); W.sim.follow(fav); ui.follow(fav, PERSONAS[W.sim.horses[fav].persona]); setRate(1); ui.mark('view', cams.view); ui.race(); audio.pause(false); audio.music('race'); cams.set(cams.view === 'free' ? 'free' : 'auto'); ui.mark('view', cams.view); Object.assign(W.post.params, { fade: 0, speed: 0, aperture: 0 }); last = performance.now();
}
const name = (i) => ROSTER[i].name, F = {};
function raceTick(dt) {
  const sim = W.sim, L = sim.leader;
  if (count > 0 && rate) { count -= dt; const n = Math.max(0, Math.ceil(count / .9)); if (n !== lastCount && n < 4) { lastCount = n; ui.countdown(n); audio.event({ type: n ? 'COUNT' : 'GO' }); if (!n) W.go(); } }
  // quay chậm khi con đầu chạm vạch, giống bản Unity gốc
  const near = !sim.finished && L.s > 1984 && L.state === 'race'; if (near && !fin) fin = 'finish'; if (fin) finT += dt; const hold = near || (sim.finished > 0 && finT < 5.5); slow = damp(slow, hold && rate <= 1 && cams.view !== 'free' ? .2 : 1, near ? 9 : 3, dt);
  if (fin === 'finish' && !hold) { fin = 'arrive'; } if (fin === 'arrive' && sim.allDone) { fin = 'tower'; finT = 0; audio.music('win'); }
  const sdt = dt * rate * slow; if (sdt) sim.step(sdt);
  for (const e of sim.drain()) {
    W.event(e); audio.event(e); if (e.type === 'STUMBLE' && e.horse === fav) cams.shake(1); if (e.type === 'POT' && e.horse === fav) cams.shake(.35); if (e.type === 'SINK' && e.horse === fav) cams.shake(.6); if (e.type === 'BUMP' && (e.horse === fav || e.other === fav)) cams.shake(.7);
    if (e.type === 'GATE_SHUT' && WEATHERS[env.weather].wall) audio.event({ type: 'LIGHTNING', dist: 60 + Math.abs(sim.player.s - (e.gate + 1) * 500) });
    if (e.type === 'SPLIT') ui.caption(name(e.horse) + ' dẫn đầu', `mốc ${(e.gate + 1) * 500} m`, { ms: 2400 }); if (e.type === 'FINISH' && e.place === 1) ui.caption(name(e.horse) + ' về nhất', '', { ms: 3000 });
  }
  const P = fin === 'finish' ? (sim.finished ? sim.horses.find((h) => h.place === 1) : L) : sim.player, f = frame(sim.player.s, F), u = W.ctx.U.uWind.value; W.pose(sdt);
  ui.update(sim, dt, { wind: u.x * Math.sin(f.yaw) + u.z * Math.cos(f.yaw), slope: -Math.tan(f.pitch) * 100, wall: WEATHERS[env.weather].wall, shut: W.shut });
  audio.update(sim, W.st, sdt); cams.update(dt, P, cams.view === 'free' ? '' : fin);
  if (fin === 'tower' && finT > (cams.view === 'free' ? 1.5 : 4.2)) finish();
  return sdt;
}
function finish() {
  mode = 'res'; const l = [...W.sim.horses].sort((a, b) => a.place - b.place), w = l[0], me = W.sim.player; wins[w.i] = (wins[w.i] || 0) + 1; store.set('wins', JSON.stringify(wins)); const g = (l[1].finishTime - w.finishTime).toFixed(2).replace('.', ',');
  ui.results(l, `${name(w.i)} về nhất`, me === w ? `Con bạn chọn thắng, cách ${name(l[1].i)} ${g} giây.` : `Hơn ${name(l[1].i)} ${g} giây. ${name(me.i)}, con bạn theo dõi, về thứ ${me.place}.`);
}
// ---------- phim intro chạy trực tiếp trong game
let score = null;
async function playIntro() {
  audio.unlock(); ui.hideAll(); ui.intro(); mode = 'wait'; W.post.params.fade = 1; W.render(.016);
  try { score ??= await renderIntroScore(DURATION, CUES); } catch { score = null; }
  if (mode !== 'wait') return; audio.music('intro'); director ??= createDirector(W, gacha ??= await chestOf(), undress); director.start(); introT = 0; mode = 'intro'; last = performance.now(); if (score) stopScore = audio.playBuffer(score, 0);
}
const undress = () => { for (let i = 0; i < 12; i++) { W.horses.horses[i].wear = null; W.horses.wear(i, wearOf(i)); } };
function endIntro() { if (mode === 'intro') director.stop(); title(); }

// ---------- vòng lặp
let last = 0;
function step(dt) {
  if (mode !== 'pause' && mode !== 'load' && mode !== 'wait') pace.on(mode === 'stable' || mode === 'gacha' || (mode === 'photo' && from === 'stable') ? 'still' : 'race');
  if (mode === 'intro') { introT += dt; if (introT >= DURATION) { endIntro(); return; } director.frame(introT, dt); return; }
  if (mode === 'stable') return stableTick(dt); if (mode === 'photo') return photoTick(dt); if (mode === 'gacha') { if (gacha.state === 'show') gacha.stage(ui.stageOf()); return gacha.tick(dt); }
  if (mode === 'pause' || mode === 'load' || mode === 'wait') return;
  let sdt = dt; if (mode === 'title') titleTick(dt); else if (mode === 'res') { W.sim.step(dt); W.sim.drain(); W.pose(dt); cams.update(dt, W.sim.player, cams.view === 'free' ? '' : 'tower'); } else sdt = raceTick(dt);
  if (!sdt) W.post.params.shutter = 0; W.update(sdt, W.sim.player.s); W.render(sdt || 1);                    // dừng hình: coi như phơi sáng dài để không nhoè chuyển động
}
/** Giữ khung hình mượt: xem pace.js. Lúc chụp, quay, hay đang dựng ảnh thẻ thì không chấm. */
function adapt(ms) { if (!auto || mode === 'load' || mode === 'wait' || document.hidden || studio?.busy || mode === 'photo' || (mode === 'gacha' && gacha.busy)) return; pace.tick(ms); }
function loop(now) { requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0) return; if (ms < 250 && mode !== 'pause') adapt(ms); step(Math.min(.05, ms / 1000)); }

(async () => {
  try {
    if (!FILM) await Promise.race([ui.ready, new Promise((r) => setTimeout(r, 1500))]);
    if (!FILM) ui.loading(.02, 'Đang thả dê ra đồng cỏ.');
    const sq = ui.settings.quality; auto = sq === 'auto' || sq === undefined; const q = FILM ? +(Q.get('q') ?? 3) : Q.has('q') ? +Q.get('q') : auto ? autoQ() : +sq; if (Q.has('q')) auto = false;
    W = await createWorld($('gl'), q, (p) => FILM || ui.loading(p), FILM ? Q.get('map') ?? 'valley' : Q.get('map') ?? homeMap); cams = createCameras(W); pace.quality(q);
    if (FILM) { W.ctx.film = true; ui.hideAll(); $('ui').style.display = 'none'; director = createDirector(W, gacha = await createGacha(W, {})); window.film = director; window.W = W; window.G = gacha; window.score = async () => renderIntroScore(DURATION, CUES); window.READY = true; return; }
    for (const i in looks) W.horses.wear(+i, wearOf(+i)); for (const k in env) ui.mark(k, env[k]); ui.mark('map', W.map); ui.mark('view', 'auto'); ui.mark('rate', 1); ui.follow(fav);
    audio.mute(!!ui.settings.mute); resize(); addEventListener('resize', resize);
    title(); ui.loading(.96); titleTick(.016); W.update(.016); W.render(.016); await audio.prepare(); ui.loading(1);
    window.toWorld = toWorld; window.game = { W, ui, cams, chest, openChest, tapChest, showCard, wearIt, unchest, inkBy, get gacha() { return gacha; }, get studio() { return studio; }, get photo() { return photoCam; }, snap, shoot, unsnap, step, race, title, stable, playIntro, pick, follow, get mode() { return mode; } }; title(); window.READY = true;
    if (!MANUAL) requestAnimationFrame((n) => { last = n; loop(n); });
  } catch (e) { console.error(e.stack || e); ui.loading(1, 'Trình duyệt này không chạy được WebGL 2. Hãy thử Chrome hoặc Safari bản mới.'); }
})();
