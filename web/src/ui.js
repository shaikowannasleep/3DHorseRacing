// Giao diện + điều khiển VÓ BÃO: DOM/SVG thuần. Xem createUI ở cuối phần đầu để biết API.
import css from './ui.css';
import dl from '../public/fonts/bigsh-700-l.woff2'; import dv from '../public/fonts/bigsh-700-v.woff2';
import t5l from '../public/fonts/barlow-500-l.woff2'; import t5v from '../public/fonts/barlow-500-v.woff2';
import t7l from '../public/fonts/barlow-700-l.woff2'; import t7v from '../public/fonts/barlow-700-v.woff2';
import { GATES, GATE_PASS, LENGTH } from './course.js';

/** 12 ngựa; phần tử 0 là người chơi. color = áo nài, color2 = số/viền. */
export const ROSTER = [
  { name: 'Hạt Dẻ', num: 12, color: '#f26b1d', color2: '#1d0f06' },
  { name: 'Sấm Rền', num: 1, color: '#5d2f91', color2: '#f4dc5a' },
  { name: 'Mây Đen', num: 2, color: '#1b1c21', color2: '#ece7dc' },
  { name: 'Gió Bấc', num: 3, color: '#46a9dc', color2: '#0c2030' },
  { name: 'Lửa Rừng', num: 4, color: '#c3131d', color2: '#ffffff' },
  { name: 'Bạch Vân', num: 5, color: '#f5f2ea', color2: '#1f3f94' },
  { name: 'Đá Núi', num: 6, color: '#7d8389', color2: '#121315' },
  { name: 'Trăng Khuyết', num: 7, color: '#17317d', color2: '#f6c936' },
  { name: 'Sương Muối', num: 8, color: '#95dfca', color2: '#0b3a33' },
  { name: 'Cát Cháy', num: 9, color: '#f3c41c', color2: '#241b05' },
  { name: 'Sóng Ngầm', num: 10, color: '#0f6d3d', color2: '#ecf5df' },
  { name: 'Tia Chớp', num: 11, color: '#de3f8c', color2: '#ffffff' }];

const VN = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';
const face = (f, w, u, v) => `@font-face{font-family:"${f}";font-weight:${w};font-display:block;src:url(${u}) format("woff2")${v ? ';unicode-range:' + VN : ''}}`;
const FONTS = face('VB Display', 700, dl) + face('VB Display', 700, dv, 1) + face('VB Text', 500, t5l) + face('VB Text', 500, t5v, 1) + face('VB Text', 700, t7l) + face('VB Text', 700, t7v, 1);

/* ---------- hình vẽ tay ---------- */
const S = (vb, inner, x = '') => `<svg viewBox="${vb}" fill="currentColor" aria-hidden="true" ${x}>${inner}</svg>`;
const SHOE = 'M24 98C9 80 3 62 3 45C3 17 21 2 50 2C79 2 97 17 97 45C97 62 91 80 76 98L57 91C68 76 72 61 72 47C72 32 64 24 50 24C36 24 28 32 28 47C28 61 32 76 43 91Z';
const NAILS = 'M11 40L20 41L20 48L11 48ZM15 60L24 57L26 64L18 67ZM22 22L29 28L25 33L17 28ZM89 40L80 41L80 48L89 48ZM85 60L76 57L74 64L82 67ZM78 22L71 28L75 33L83 28Z';
const HOOF = S('0 0 100 100', `<path fill-rule="evenodd" d="${SHOE}${NAILS}"/>`);
const FLAME = 'M20 0C23 13 36 20 36 37C36 50 29 58 20 58C11 58 4 50 4 38C4 29 9 25 11 17C14 20 15 23 15 26C19 20 21 11 20 0Z';
const flame = (c2) => S('0 0 40 58', `<path d="${FLAME}"/>${c2 ? `<path fill="${c2}" d="M21 25C23 33 29 36 29 45C29 52 25 56 20 56C15 56 11 52 11 46C11 40 15 39 16 34C18 36 19 37 19 39C21 35 21 31 21 25Z"/>` : ''}`);
const LANTERN = S('0 0 62 100', `<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 25C12 8 22 3 31 3C40 3 50 8 47 25"/><path d="M12 33L50 33M10 82L52 82"/><path d="M12 33C8 48 8 66 10 82M50 33C54 48 54 66 52 82"/><path d="M19 25L43 25L50 33L12 33Z"/></g><path d="M7 84L55 84L57 95L5 95Z"/>`);
const BOLT = 'M104 -86L56 -52L76 -48L36 -14L54 -55L40 -58Z';
// chữ "VÓ BÃO": Ó là móng sắt, dấu sắc là tia chớp, dấu ngã là luồng gió
export const LOGO = `<svg class="vb-logo" viewBox="0 -88 660 296" fill="currentColor" role="img" aria-label="VÓ BÃO"><path d="M30.5 200 3.5 0H36.9L50.6 103L53.6 171.5H60.5L63.5 103L77.2 0H110.6L83.6 200Z"/>
<g transform="translate(140 0)"><path fill-rule="evenodd" d="M24 206C8 170 0 130 0 88C0 28 20 -3 60 -3C100 -3 120 28 120 88C120 130 112 170 96 206L65 194C79 160 86 126 86 92C86 50 78 27 60 27C42 27 34 50 34 92C34 126 41 160 55 194ZM9 70L22 72L22 81L9 80ZM11 108L24 107L26 116L13 118ZM19 146L31 142L34 151L22 155ZM111 70L98 72L98 81L111 80ZM109 108L96 107L94 116L107 118ZM101 146L89 142L86 151L98 155Z"/><path fill="#ff8a3c" d="${BOLT}"/></g>
<g transform="translate(332 0)"><path d="M0 200V0H42.1Q67.3 0 79 10.4Q90.6 20.8 90.7 44.6Q90.7 60 90.4 64.6Q89.7 77.4 84.9 84.9Q80.1 92.5 69.8 95.9V101.6Q80.4 105 85.3 112.6Q90.2 120.2 90.7 133.5Q91 144 90.7 155.4Q89.7 179.1 78.6 189.6Q67.4 200 42.2 200ZM32.3 171.5H42.2Q58.4 171.5 58.4 155Q58.6 145 58.4 135Q58.4 112.8 42 112.8H32.3ZM32.3 84.2H42.1Q58.3 84.2 58.4 63.8V43Q58.3 28.5 42.1 28.5H32.3Z"/></g>
<g transform="translate(441 0)"><path d="M0 200 26.2 0H78.2L104.3 200H71.2L66.7 154.1H37.7L33.2 200ZM40.7 125.6H63.7L59.3 81.6L55.7 28.5H48.7L45 81.6Z"/><path d="M-4 -20C10 -60 34 -62 54 -46C72 -32 92 -36 116 -64C104 -22 76 -10 48 -26C28 -37 12 -36 -4 -20Z"/></g>
<g transform="translate(562 2)"><path fill-rule="evenodd" d="M48.4 200Q23.4 200 12.2 189.5Q1.1 179 .6 154.5Q-.2 98 .6 41.2Q1.1 16.8 12.2 6.2Q23.4 -4 48.4 -4Q73.5 -4 84.4 6.2Q95.2 16.8 96 41.2Q96.8 98 96 154.5Q95.2 179 84.4 189.5Q73.5 200 48.4 200ZM48.4 174Q63.6 174 63.7 160.4Q65.7 98 63.7 35.4Q63.6 22 48.4 22Q33 22 32.8 35.4Q31 98 32.8 160.4Q33 174 48.4 174Z"/></g></svg>`;
const SPK = S('0 0 24 24', '<path d="M2 9H7L13 4V20L7 15H2Z"/><g class="on1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M16.5 8.5C18.4 10.5 18.4 13.5 16.5 15.5M19.3 5.8C22.8 9.4 22.8 14.6 19.3 18.2"/></g><path class="off" d="M16 8.6L17.3 7.4L23 14.8L21.7 16Z"/>');
const PLAY = S('0 0 16 18', '<path d="M1 0L16 9L1 18Z"/>');
const PAUSE = S('0 0 20 22', '<path d="M2 1H7V21H2ZM13 1H18V21H13Z"/>');
const JUMPI = S('0 0 40 32', '<path d="M20 2L36 18L31 22L20 11L9 22L4 18Z"/><path d="M3 28H37V31H3Z"/>');
const DRAFTI = S('0 0 28 18', '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 5C8 1 13 8 26 3M1 11C8 7 13 14 21 9.500M6 16.500C10 14 13 18 18 16"/></g>');
const GUSTI = S('0 0 28 18', '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 6H16C21 6 21 .8 17.300 1C15.500 1.200 15 2.600 15.500 3.600M1 11H23C28 11 27.500 17 23.500 16.700C21.600 16.500 21 15 21.600 14M1 16H12"/></g>');
const TOWER = S('0 0 24 40', `<g transform="translate(5 0) scale(.35)"><path d="${FLAME}"/></g><path fill="#efe6d6" d="M4 21H20L18 25H17L19 40H5L7 25H6Z"/>`);
const TUSK = 'M16 0C8 5 15 9 7 13C15 16 6 21 12 24L0 24L0 0Z';
const go = (label, cls) => `<button class="vb-go ${cls}">${HOOF}<span>${label}</span></button>`;
const settings = `<button class="vb-snd" data-a="mute">${SPK}<span>Âm thanh</span></button><div class="vb-q"><i>Hình ảnh</i><button data-q="auto">Tự động</button><button data-q="0">Thấp</button><button data-q="1">Vừa</button><button data-q="2">Cao</button></div>`;
const PIC_STEER = `<svg viewBox="0 0 120 84" fill="none" stroke="#efe6d6" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path opacity=".4" d="M30 82L48 4M90 82L72 4"/><path stroke="#ff8a3c" d="M22 46H4M10 39L3 46L10 53M98 46H116M110 39L117 46L110 53"/><path fill="#efe6d6" stroke="none" d="M60 28C66 28 68 34 67 41L70 58C70 66 66 72 60 72C54 72 50 66 50 58L53 41C52 34 54 28 60 28Z"/></svg>`;
const PIC_BEAT = `<svg viewBox="0 0 120 84" fill="none"><circle cx="60" cy="42" r="26" stroke="#efe6d6" stroke-width="2.600"/><circle cx="60" cy="42" r="39" stroke="#ff8a3c" stroke-width="2.600"/><path stroke="#ff8a3c" stroke-width="2.600" stroke-linecap="round" d="M9 42H15M105 42H111"/><g transform="translate(47 28.500) scale(.26)" fill="#efe6d6"><path fill-rule="evenodd" d="${SHOE}"/></g></svg>`;
const PIC_BURST = `<svg viewBox="0 0 120 84"><g transform="translate(31 0) scale(.84)" color="#efe6d6">${LANTERN.replace('<svg', '<svg width="62" height="100"')}</g><g transform="translate(45 34) scale(.57)" fill="#ff8a3c"><path d="${FLAME}"/></g><path stroke="#ff8a3c" stroke-width="2.600" stroke-linecap="round" d="M4 40H20M10 52H22M2 64H18"/></svg>`;

const HTML = `
<div class="vb-vig" data-r="vig"></div><div class="vb-fls" data-r="fls"></div>
<section class="vb-s vb-hud" data-r="hud">
  <ol class="vb-ord" data-r="ord"></ol>
  <div class="vb-top" data-r="top">
    <div class="vb-strip" data-r="strip"><div class="cl"><div class="sw" data-r="sw">${S('0 0 16 24', `<path d="${TUSK}"/>`, 'preserveAspectRatio="none"')}</div></div><div class="ln"></div>
      ${[0, 1, 2].map((i) => `<div class="g" data-g="${i}" style="left:${GATES[i] / LENGTH * 100}%"><i>${GATES[i]}</i></div>`).join('')}<div class="fin">${TOWER}</div><div data-r="ticks"></div></div>
    <p class="vb-sl"><b class="a" data-r="slots"></b><span class="d vb-n" data-r="dist"></span><span class="w">Bạn đang dưới vạch</span></p>
    <p class="vb-gap vb-n" data-r="gap"></p>
  </div>
  <div class="vb-rk" data-r="rk"><div class="a"><b class="vb-d vb-n" data-r="place">1</b><span data-r="of">/ 12</span></div><div class="tm vb-n" data-r="time">0:00</div></div>
  <button class="vb-pb" data-a="pause" aria-label="Tạm dừng">${PAUSE}</button>
  <div class="vb-chips"><div class="vb-ch" data-r="cg">${GUSTI}<span>Gió đẩy</span></div><div class="vb-ch" data-r="cd">${DRAFTI}<span>Núp gió</span></div></div>
  <div class="vb-lan" data-r="lan"><div class="gw" data-r="gw"></div><div class="gl"><div class="lv" data-r="lv"></div></div><div class="fm" data-r="fm" style="color:#ff8a3c">${flame('#ffd9a0')}</div><div class="bd">${LANTERN}</div></div>
  <div class="vb-ring" data-r="ring"><div class="cr" data-r="cr"></div><div class="bg"></div><div class="hot" data-r="hot"></div><div class="hf" data-r="hf">${HOOF}</div><div class="fl" data-r="rf"></div></div>
  <button class="vb-jmp" data-r="jmp" tabindex="-1" aria-label="Nhảy">${JUMPI}</button>
  <div class="vb-cmb vb-n" data-r="cmb"></div>
  <div class="vb-spd"><b class="vb-d vb-n" data-r="spd">0</b><span>km/h</span></div>
  <div class="vb-fb" data-r="fb"></div><p class="vb-hint" data-r="hint"></p>
  <div class="vb-stk" data-r="stk"><i></i><b data-r="knob"></b></div>
</section>
<div class="vb-cap" data-r="cap"><div class="gt l"></div><div class="gt r"></div><div class="c1 vb-d" data-r="c1"></div><div class="c2" data-r="c2"></div></div>
<div class="vb-count vb-d" data-r="count"></div>
<section class="vb-s vb-title" data-r="title"><div class="main"><h1>${LOGO}</h1><p class="tag">Chiều nay bão về. Hãy mang ngọn lửa tới Đài trước khi mặt trời tắt.</p><div class="row">${go('Vào đường đua', 'js-go')}<button class="vb-alt" data-a="intro">${PLAY}<span>Xem intro</span></button></div></div><div class="vb-set">${settings}</div></section>
<section class="vb-s vb-how" data-r="how"><div class="in"><h2 class="vb-d">Ba điều cần nhớ</h2><ol>
  <li><div class="pic">${PIC_STEER}</div><b>Lái</b><p><span class="kb">Nhấn <span class="vb-key">A</span> <span class="vb-key">D</span> hoặc phím mũi tên.</span><span class="vb-tch">Kéo ngón trái sang hai bên.</span></p></li>
  <li><div class="pic">${PIC_BEAT}</div><b>Giữ nhịp vó</b><p><span class="kb">Nhấn <span class="vb-key">Space</span></span><span class="vb-tch">Chạm nút móng</span> đúng lúc vòng cam khép lại.</p></li>
  <li><div class="pic">${PIC_BURST}</div><b>Bứt tốc</b><p><span class="kb">Giữ <span class="vb-key">Shift</span>.</span><span class="vb-tch">Giữ ngón trên cây đèn.</span> Lửa vơi dần, núp sau ngựa khác để hồi lại.</p></li></ol>
  <div class="foot">${go('Bắt đầu', 'js-how')}</div></div></section>
<section class="vb-s vb-pause" data-r="pause"><div class="in"><h2 class="vb-d">Tạm dừng</h2><div>${go('Chạy tiếp', 'js-res')}<button class="vb-alt" data-a="restart"><span>Chạy lại từ đầu</span></button><button class="vb-alt" data-a="title"><span>Về màn hình chính</span></button></div></div><div class="vb-set">${settings}</div></section>
<section class="vb-s vb-res" data-r="res"><div class="in"><h1 class="vb-d" data-r="rh"></h1><p class="sy" data-r="rs"></p><dl class="vb-n"><div><dt data-r="rtl">Thời gian</dt><dd><em data-r="rec"></em><span data-r="rt"></span></dd></div><div><dt>Kỷ lục của bạn</dt><dd data-r="rb"></dd></div><div><dt>Lửa còn lại</dt><dd data-r="re"></dd></div><div><dt>Chuỗi nhịp dài nhất</dt><dd data-r="rc"></dd></div></dl><div class="row">${go('Chạy lại', 'js-again')}<button class="vb-alt" data-a="title"><span>Về màn hình chính</span></button></div></div><ol class="vb-tbl vb-n" data-r="tbl"></ol></section>
<section class="vb-s vb-intro" data-r="intro"><button class="vb-alt vb-skip" data-a="skip"><span>Bỏ qua intro</span></button></section>
<section class="vb-s vb-load" data-r="load"><div class="in"><div class="mk">${HOOF}</div><div class="bar"><div class="fill" data-r="lf"></div><div class="hd" data-r="lh">${flame()}</div></div><p class="st" data-r="ls"></p><p class="tx" data-r="lt"></p></div></section>`;

const STORY = ['Mỗi năm một lần, cơn Bão Già quay về nuốt thung lũng.', 'Mười hai kỵ sĩ nhận lửa từ chuồng ngựa dưới chân núi.', 'Hai nghìn mét. Chỉ ngọn lửa tới kịp mới giữ được mặt trời.', 'Bạn cưỡi Hạt Dẻ, con ngựa nhỏ không ai đặt cược.'];
const END = {
  1: ['Lửa đã về Đài', 'Con ngựa không ai đặt cược thắp sáng Đài Lửa. Bão tan trên triền núi, và sáng mai mặt trời vẫn mọc.'],
  2: ['Về nhì', 'Đài Lửa đã cháy trước khi bạn tới một nhịp vó. Hạt Dẻ thở dốc, mắt vẫn nhìn lên đỉnh tháp.'],
  3: ['Về ba', 'Bạn ra khỏi cơn bão với đốm lửa còn đỏ. Cả thung lũng bắt đầu hỏi tên con ngựa nâu nhỏ ấy.'],
  g1: ['Dừng ở cổng 1', 'Sét đóng cổng ngay trước mũi Hạt Dẻ. Mưa dập tắt cây đèn, nhưng đường về chuồng vẫn còn đó.'],
  g2: ['Dừng ở cổng 2', 'Bão bắt kịp bạn bên kia cầu gỗ. Sáu ngọn lửa đi tiếp, và bạn dõi theo cho tới khi chúng khuất hẳn.'],
  g3: ['Dừng ở cổng 3', 'Đài Lửa đã ở trong tầm mắt. Chỉ thiếu vài nhịp vó nữa thôi.'],
  out: ['Bão đã bắt kịp', 'Mưa dập tắt cây đèn. Hạt Dẻ chậm lại, lắc bờm, rồi quay đầu tìm đường về.'],
  far: ['Đã tới đích', 'Bạn mang được lửa ra khỏi cơn bão.'] };
const fmt = (t) => { const c = Math.round(t * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return `${m}:${s < 10 ? '0' : ''}${s},${String(c % 100).padStart(2, '0')}`; };
const store = { get(k, d) { try { return localStorage.getItem('vobao.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('vobao.' + k, v); } catch { /* chế độ riêng tư */ } } };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

/**
 * handlers: {start, restart, intro, skipIntro, resume, pause, quality('auto'|0|1|2), mute(bool), title, tick('hover'|'press')} (đều tùy chọn).
 * Trả về {input, consume, settings, loading, title, intro, countdown, startRace, update, event, results, hideAll, caption, hint, mode}.
 */
export function createUI(handlers = {}) {
  const root = document.getElementById('ui') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ui' }));
  const style = document.createElement('style'); style.textContent = FONTS + css; document.head.appendChild(style);
  root.innerHTML = HTML;
  const R = {}; for (const e of root.querySelectorAll('[data-r]')) R[e.dataset.r] = e;
  const gateEls = [...root.querySelectorAll('[data-g]')];
  const call = (k, a) => handlers[k] && handlers[k](a);
  const txt = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
  const cls = (e, c, on) => { const k = '_' + c; if (e[k] !== on) { e[k] = on; e.classList.toggle(c, on); } };
  const op = (e, v) => { v = Math.round(v * 50) / 50; if (e._o !== v) { e._o = v; e.style.opacity = v; } };
  const SCR = ['load', 'title', 'how', 'hud', 'pause', 'res', 'intro'];
  const show = (...on) => { for (const k of SCR) cls(R[k], 'on', on.includes(k)); };
  let mode = 'none', touch = matchMedia('(pointer:coarse)').matches, port = false, short = false, few = false, W = 1, rem = 16;

  /* ---- kích thước ---- */
  const layout = () => {
    const w = innerWidth, h = innerHeight; port = h > w; short = !port && h < 520; few = port || short;
    cls(root, 'port', port); cls(root, 'short', short); cls(root, 'few', few); cls(root, 'touch', touch);
    W = R.strip.clientWidth || 1; rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; for (const t of ticks) t.x = -1; swX = -1; slotDirty = true;
  };
  const setTouch = (b) => { if (touch !== b) { touch = b; layout(); } };

  /* ---- cài đặt ---- */
  const settings = { mute: store.get('mute', '0') === '1', quality: store.get('quality', 'auto') }; if (settings.quality !== 'auto') settings.quality = +settings.quality;
  const paintSet = () => { for (const b of root.querySelectorAll('.vb-snd')) { b.classList.toggle('m', settings.mute); b.setAttribute('aria-pressed', !settings.mute); b.setAttribute('aria-label', settings.mute ? 'Bật âm thanh' : 'Tắt âm thanh'); } for (const b of root.querySelectorAll('[data-q]')) { const a = b.dataset.q === String(settings.quality); b.classList.toggle('a', a); b.setAttribute('aria-pressed', a); } };

  /* ---- hành động ---- */
  const begin = () => { if (mode === 'title' && store.get('how', '0') !== '1') { mode = 'how'; show('how'); return; } if (mode === 'how') { store.set('how', '1'); firstRace = true; } mode = 'wait'; show(); call('start'); };
  const pause = () => { if (mode !== 'race' && mode !== 'count') return; back = mode; mode = 'pause'; release(); show('pause'); call('pause'); };
  const resume = () => { if (mode !== 'pause') return; mode = back; show('hud'); call('resume'); };
  const restart = () => { mode = 'wait'; release(); show(); call('restart'); };
  const toTitle = () => { mode = 'wait'; release(); call('title'); if (mode === 'wait') ui.title(); };
  const skip = () => { if (mode === 'intro') { mode = 'none'; show(); call('skipIntro'); } };
  const primary = () => { if (mode === 'title' || mode === 'how') begin(); else if (mode === 'pause') resume(); else if (mode === 'res' && canAgain) restart(); else if (mode === 'intro') skip(); };
  const ACT = { mute() { settings.mute = !settings.mute; store.set('mute', settings.mute ? 1 : 0); paintSet(); call('mute', settings.mute); }, intro() { call('intro'); }, pause, restart, title: toTitle, skip };
  let back = 'race', firstRace = false, canAgain = true, resAt = 0;
  // chạm: xử lý ngay ở pointerup (Chrome có thể nuốt click ngay sau một cú vuốt), rồi bỏ qua click đi kèm
  let dnB = null, eat = -1e9;
  root.addEventListener('pointerdown', (e) => { dnB = e.pointerType === 'touch' ? e.target.closest('button') : null; });
  root.addEventListener('pointerup', (e) => { const b = dnB; dnB = null; if (!b || b === R.jmp || e.pointerType !== 'touch') return; const q = b.getBoundingClientRect(); if (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) return; eat = e.timeStamp; act(b); });
  root.addEventListener('click', (e) => { if (e.timeStamp - eat < 600) return; const b = e.target.closest('button'); if (b) act(b); });
  const act = ((b) => {
    if (b !== R.jmp) call('tick', 'press');
    if (b.dataset.q) { settings.quality = b.dataset.q === 'auto' ? 'auto' : +b.dataset.q; store.set('quality', settings.quality); paintSet(); call('quality', settings.quality); return; }
    if (b.dataset.a) { ACT[b.dataset.a](); b.blur(); return; } if (b.classList.contains('vb-go')) { primary(); b.blur(); }
  });
  root.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.closest('button') && !e.target.closest('button').contains(e.relatedTarget)) call('tick', 'hover'); });

  /* ---- điều khiển ---- */
  const input = { steer: 0, burst: false, tap: false, jump: false };
  const held = { l: 0, r: 0, b: 0 }; let tSteer = 0, tBurst = false, gSteer = 0, gBurst = false;
  const mix = () => { input.steer = clamp(held.r - held.l + tSteer + gSteer, -1, 1); input.burst = !!held.b || tBurst || gBurst; };
  const release = () => { held.l = held.r = held.b = 0; tSteer = gSteer = 0; tBurst = gBurst = false; for (const p of ptr) p.id = -1; cls(R.stk, 'on', false); cls(R.lan, 'dn', false); input.tap = input.jump = false; mix(); };
  const racing = () => mode === 'race' || mode === 'count';
  const tap = () => { if (racing()) { input.tap = true; pop(R.hf, [{ transform: 'scale(.84)' }, { transform: 'none' }], 160); } };
  const jump = () => { if (racing()) input.jump = true; };
  const K = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'b', ShiftRight: 'b' };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; setTouch(false);
    if (racing() && (K[c] || c === 'Space' || c.startsWith('Arrow'))) e.preventDefault();
    if (K[c]) { held[K[c]] = 1; mix(); return; } if (e.repeat) return;
    if (c === 'Space') { if (racing()) tap(); else if (mode === 'intro') skip(); return; }
    if (c === 'KeyW' || c === 'ArrowUp') return jump();
    if (c === 'Escape' || c === 'KeyP') { if (mode === 'pause') resume(); else if (mode === 'intro') skip(); else if (mode === 'how') { mode = 'title'; show('title'); } else pause(); return; }
    if (c === 'KeyR') { if (racing() || mode === 'pause' || (mode === 'res' && canAgain)) restart(); return; }
    if (c === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) primary();
  });
  addEventListener('keyup', (e) => { if (K[e.code]) { held[K[e.code]] = 0; mix(); } });
  addEventListener('blur', () => { release(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('contextmenu', (e) => { if (touch || racing()) e.preventDefault(); });
  // cảm ứng: tối đa 4 ngón; vai trò: s = lái, b = bứt tốc, u = vuốt lên để nhảy
  const ptr = [0, 1, 2, 3].map(() => ({ id: -1, role: '', x: 0, y: 0, done: false }));
  const inBox = (e, x, y, m) => { const r = e.getBoundingClientRect(); return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') setTouch(true); if (!racing()) return;
    if (e.target.closest && e.target.closest('.vb-pb')) return;
    if (e.pointerType === 'mouse') { if (R.ring.contains(e.target)) tap(); else if (!R.lan.contains(e.target)) return; }
    let p = null; for (const q of ptr) if (q.id < 0) { p = q; break; } if (!p) return;
    const x = e.clientX, y = e.clientY; p.id = e.pointerId; p.x = x; p.y = y; p.done = false; p.role = 'u';
    if (e.pointerType === 'mouse') { if (R.lan.contains(e.target)) p.role = 'b'; }
    else if (inBox(R.jmp, x, y, 4)) { jump(); p.done = true; pop(R.jmp, [{ transform: 'translateY(-.5rem)' }, { transform: 'none' }], 200); }
    else if (inBox(R.lan, x, y, rem * .8)) p.role = 'b';
    else if (inBox(R.ring, x, y, rem * 1.2)) tap();
    else if (x < innerWidth * .5) { p.role = 's'; R.stk.style.transform = `translate(${x}px,${y}px)`; R.knob.style.transform = ''; cls(R.stk, 'on', true); }
    if (p.role === 'b') { tBurst = true; cls(R.lan, 'dn', true); mix(); }
  });
  addEventListener('pointermove', (e) => {
    for (const p of ptr) if (p.id === e.pointerId) {
      if (p.role === 's') { const m = rem * 3.6; let dx = e.clientX - p.x; if (dx > m) { p.x += dx - m; dx = m; } else if (dx < -m) { p.x += dx + m; dx = -m; } const v = dx / m, a = Math.abs(v); tSteer = a < .08 ? 0 : v; mix(); R.knob.style.transform = `translateX(${dx}px)`; R.stk.style.transform = `translate(${p.x}px,${p.y}px)`; }
      else if (p.role === 'u' && !p.done && p.y - e.clientY > rem * 2.2 && Math.abs(e.clientX - p.x) < p.y - e.clientY) { p.done = true; jump(); }
    }
  });
  const up = (e) => { for (const p of ptr) if (p.id === e.pointerId) { p.id = -1; if (p.role === 's') { tSteer = 0; cls(R.stk, 'on', false); } if (p.role === 'b') { tBurst = false; cls(R.lan, 'dn', false); } mix(); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // tay cầm: cần trái/D-pad lái, A nhịp, RT/X bứt tốc, B hoặc lên nhảy, Start tạm dừng
  const gb = new Uint8Array(17); let gpOn = false;
  const poll = () => {
    if (!gpOn) return; const L = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (let i = 0; i < L.length; i++) if (L[i]) { g = L[i]; break; } if (!g) return;
    const dn = (i) => g.buttons[i] && g.buttons[i].value > .4 ? 1 : 0, hit = (i) => { const v = dn(i), r = v && !gb[i]; gb[i] = v; return r; };
    const a = g.axes[0] || 0; gSteer = Math.abs(a) > .16 ? a : dn(15) - dn(14); gBurst = !!(dn(7) || dn(2) || dn(5)); mix();
    const A = hit(0), B = hit(1), U = hit(12), st = hit(9), Y = hit(3);
    if (racing()) { if (A) tap(); if (B || U) jump(); if (st) pause(); } else { if (A || st) primary(); if (Y && (mode === 'pause' || mode === 'res')) restart(); }
  };
  addEventListener('gamepadconnected', () => { if (gpOn) return; gpOn = true; const f = () => { if (!gpOn) return; poll(); requestAnimationFrame(f); }; f(); });
  addEventListener('gamepaddisconnected', () => { gpOn = false; gSteer = 0; gBurst = false; mix(); });

  /* ---- hiệu ứng một lần ---- */
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function pop(el, kf, ms, o) { if (el.animate) { if (el._a) el._a.cancel(); el._a = el.animate(kf, { duration: ms, easing: 'ease-out', ...o }); } }
  const feedback = (s, c) => { txt(R.fb, s); R.fb.className = 'vb-fb ' + c; pop(R.fb, [{ opacity: 1, transform: 'translateY(.5rem)' }, { opacity: 1, transform: 'none', offset: .15 }, { opacity: 1, offset: .6 }, { opacity: 0 }], 780); };
  const ringFlash = (c, k) => { R.rf.style.borderColor = c; pop(R.rf, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `scale(${k})` }], 380); };
  const caption = (text, sub = '', o = {}) => {
    txt(R.c1, text); txt(R.c2, sub); cls(R.cap, 'storm', !!o.storm); const ms = o.ms || 2600;
    pop(R.cap, [{ opacity: 0 }, { opacity: 1, offset: 260 / ms }, { opacity: 1, offset: 1 - 500 / ms }, { opacity: 0 }], ms, { easing: 'linear' });
    if (!calm) pop(R.c1, [{ letterSpacing: '.02em' }, { letterSpacing: '.09em' }], ms, { easing: 'cubic-bezier(.1,.7,.2,1)' });
    if (o.gate) for (const g of R.cap.querySelectorAll('.gt')) pop(g, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'none', opacity: 1, offset: .1 }, { transform: 'none', opacity: 0, offset: .34 }, { opacity: 0 }], ms, { easing: 'cubic-bezier(.6,0,.2,1)' });
  };

  /* ---- đua ---- */
  let H = [], rows = [], ticks = [], order = [], outSeq = 0, slow = 0, tk = 0, swX = -1, slotDirty = true, lastSim = null, me = 0, hintI = 0, hintT = 0, lastRank = 0, lastCount = null, curHint = '', streak = 0, bestStreak = 0;
  let nCap = 1.5;
  const chip = (h) => `<span class="c" style="background:linear-gradient(0deg,${h.color2} 0 .14rem,${h.color} .14rem);color:${h.color2}">${h.num}</span>`;
  const startRace = (horses) => {
    H = horses.map((h, k) => ({ i: h.i ?? k, name: h.name, num: h.num ?? k + 1, color: h.color, color2: h.color2, me: !!h.player, out: 0, gate: 0, place: 0, time: 0 }));
    me = H.findIndex((h) => h.me); if (me < 0) { me = Math.max(0, H.findIndex((h) => h.i === 0)); H[me].me = true; }
    R.ord.innerHTML = H.map((h) => `<li class="vb-r${h.me ? ' me' : ''}"><span class="p vb-n"></span>${chip(h)}<span class="n">${h.name}</span></li>`).join('') + '<li class="vb-cut"><b></b></li>';
    rows = [...R.ord.querySelectorAll('.vb-r')].map((e) => ({ e, p: e.firstChild, y: -1 })); R.cut = R.ord.lastChild; R.cutb = R.cut.firstChild;
    R.ticks.innerHTML = H.map((h) => h.me ? `<div class="t me">${S('0 0 16 18', '<path stroke="#140d08" stroke-width="1" d="M0 0H16L8 17Z"/>')}</div>` : `<div class="t" style="background:${h.color}"></div>`).join('');
    ticks = [...R.ticks.children].map((e) => ({ e, x: -1 })); order = H.map((_, k) => k); outSeq = 0; slow = tk = 0; streak = bestStreak = 0; hintI = 0; hintT = 0; lastRank = 0; lastCount = null; swX = -1;
    for (const g of gateEls) cls(g, 'shut', false); txt(R.of, '/ ' + H.length); cls(R.cmb, 'on', false); cls(R.top, 'urg', false); op(R.vig, 0); setHint(''); slotDirty = true; R.cap._a && R.cap._a.cancel();
    release(); mode = 'race'; show('hud'); layout();
  };
  const setHint = (s) => { if (s === curHint) return; curHint = s; if (s) R.hint.innerHTML = s; cls(R.hint, 'on', !!s); };
  const emb = (h) => { const e = h.ember ?? 1; return clamp(e > 1.5 ? e / 100 : e, 0, 1); };
  const before = (hs, a, b) => { // a đứng trước b?
    const A = hs[a], B = hs[b], oa = A.state === 'out', ob = B.state === 'out'; if (oa !== ob) return ob; if (oa) return H[a].out > H[b].out || (H[a].out === H[b].out && A.s > B.s);
    const pa = A.state === 'done' ? A.place || 1 : 99, pb = B.state === 'done' ? B.place || 1 : 99; return pa !== pb ? pa < pb : A.s > B.s; };
  const HINTS = [
    [8, 95, () => touch ? 'Chạm nút móng khi vòng cam khép vào' : 'Nhấn <span class="vb-key">Space</span> khi vòng cam khép vào móng', () => input.combo >= 4],
    [95, 170, () => touch ? 'Giữ cây đèn để bứt tốc' : 'Giữ <span class="vb-key">Shift</span> để bứt tốc', () => input.used > .8],
    [170, 235, () => 'Núp sau ngựa khác để lửa hồi lại', () => false],
    [235, 300, () => touch ? 'Vuốt lên bên phải để nhảy qua khúc gỗ' : 'Nhấn <span class="vb-key">W</span> để nhảy qua khúc gỗ', () => false]];
  Object.defineProperties(input, { combo: { value: 0, writable: true }, used: { value: 0, writable: true } });

  const update = (sim, dt = .016) => {
    if (!sim || !sim.horses || !H.length) return; lastSim = sim; const hs = sim.horses, P = hs[me]; if (!P) return;
    // vòng nhịp: phase 0→1, đúng nhịp tại lúc quay vòng
    const b = sim.beat; if (b) { const ph = b.phase - Math.floor(b.phase); R.cr.style.transform = `scale(${(1.7 - .7 * ph).toFixed(3)})`; const on = b.active !== false; op(R.cr, on ? clamp(ph * 2 - .1, 0, 1) : 0); op(R.hot, !on || ph > .4 ? 0 : (1 - ph * 2.5) * .35); }
    const e = emb(P), burst = input.burst && e > .01 && !sim.emberLocked; input.used += burst ? dt : 0; input.combo = streak;
    tk += dt; const fl = 1 + .05 * Math.sin(tk * 13) + .035 * Math.sin(tk * 29.3 + 1); R.fm.style.transform = `scale(${((.42 + .58 * e) * (2 - fl)).toFixed(3)},${((.3 + .7 * e) * fl * (burst ? 1.28 : 1)).toFixed(3)})`;
    op(R.gw, (.2 + .5 * e) * fl + (burst ? .35 : 0));
    slow -= dt; if (slow > 0) return; slow = .09;
    // mốc trên dải tiến độ
    for (let k = 0; k < hs.length && k < ticks.length; k++) { const x = Math.round(clamp(hs[k].s / LENGTH, 0, 1) * W * 2) / 2, t = ticks[k]; if (t.x !== x) { t.x = x; t.e.style.transform = `translateX(${x}px)`; } cls(t.e, 'x', hs[k].state === 'out'); }
    const sx = Math.round(clamp((sim.stormS ?? -99) / LENGTH, 0, 1) * W * 2) / 2; if (sx !== swX) { swX = sx; R.sw.style.transform = `translateX(${sx}px)`; }
    R.lv.style.transform = `scaleY(${e.toFixed(2)})`; cls(R.lan, 'low', e < .18 || !!sim.emberLocked);
    txt(R.spd, Math.round((P.speed || 0) * 3.6)); if (!(P.combo > 0)) streak = 0; const c = streak; cls(R.cmb, 'on', c > 1); if (c > 1) txt(R.cmb, '×' + c);
    const T = Math.max(0, sim.time || 0) | 0; if (R.time._s !== T) { R.time._s = T; txt(R.time, `${T / 60 | 0}:${T % 60 < 10 ? '0' : ''}${T % 60}`); }
    // thứ hạng
    for (let k = 0; k < hs.length && k < H.length; k++) if (hs[k].state === 'out' && !H[k].out) H[k].out = ++outSeq;
    for (let i = 1; i < order.length; i++) { const v = order[i]; let j = i - 1; while (j >= 0 && before(hs, v, order[j])) { order[j + 1] = order[j]; j--; } order[j + 1] = v; }
    let rank = 1, alive = 0; for (let i = 0; i < order.length; i++) { const k = order[i], out = hs[k].state === 'out'; if (!out) alive++; if (k === me) rank = i + 1; }
    for (let i = 0; i < order.length; i++) {
      const k = order[i], r = rows[k], out = hs[k].state === 'out'; const hid = few && i > 2 && k !== me, y = few ? Math.min(i, 3) + (i > 2 ? .12 : 0) : i;
      if (r.y !== y) { r.y = y; r.e.style.transform = `translateY(${y * nCap}rem)`; } cls(r.e, 'hid', hid); cls(r.e, 'x', out); if (r.r !== i) { r.r = i; r.p.textContent = i + 1; }
    }
    if (rank !== lastRank) { if (lastRank && rank < lastRank) pop(R.place, [{ transform: 'scale(1.18)', color: '#ff8a3c' }, { transform: 'none' }], 420); lastRank = rank; txt(R.place, rank); }
    // suất và khoảng cách
    const g = clamp(sim.gate ?? 0, 0, 3) | 0, pass = g < 3 ? GATE_PASS[g] : 0, gone = P.state === 'out'; let through = 0; for (let k = 0; k < hs.length; k++) if (hs[k].state !== 'out' && hs[k].s >= GATES[g]) through++;
    const passed = P.s >= GATES[g], left = Math.max(0, pass - through), urg = g < 3 && !gone && !passed && rank > pass && GATES[g] - P.s < 380;
    const key = gone ? -9 : passed ? -1 - g : left + g * 20; if (R.slots._k !== key) { R.slots._k = key; txt(R.slots, gone ? 'Bão đã bắt kịp bạn' : g > 2 ? (passed ? 'Đã tới Đài Lửa' : 'Đài Lửa') : passed ? `Đã qua cổng ${g + 1}` : `Còn ${left} suất`); }
    const dm = gone || passed ? -1 : Math.max(0, Math.round(GATES[g] - P.s)); if (R.dist._d !== dm || slotDirty) { R.dist._d = dm; txt(R.dist, dm < 0 ? '' : g > 2 ? `còn ${dm} m` : `cổng ${g + 1} còn ${dm} m`); }
    cls(R.top, 'urg', urg); cls(R.place, 'urg', urg);
    if (!few && (R.cut._k !== g || slotDirty)) { R.cut._k = g; R.cut.style.transform = `translateY(${pass * nCap}rem)`; op(R.cut, g < 3 ? 1 : 0); txt(R.cutb, g < 3 ? `cổng ${g + 1}` : ''); } slotDirty = false;
    // bão
    const gap = P.s - (sim.stormS ?? -999), near = gone ? 1 : clamp(1 - (gap - 8) / 62, 0, 1); op(R.vig, Math.max(near * near, urg ? .22 : 0)); const gs = !gone && gap < 70 && P.state === 'race'; cls(R.gap, 'on', gs); if (gs) { const gi = Math.max(0, Math.round(gap)); if (R.gap._d !== gi) { R.gap._d = gi; txt(R.gap, port ? `bão cách ${gi} m` : `Bão cách ${gi} m`); } }
    // gió
    let ing = !!P.gust; if (P.gust === undefined && sim.gusts) for (let i = 0; i < sim.gusts.length; i++) { const u = sim.gusts[i]; if (P.s >= u.s0 && P.s <= u.s1 && Math.abs(P.d - u.d) <= (u.w ?? 3) / 2) ing = true; }
    cls(R.cg, 'on', ing); cls(R.cd, 'on', (P.draft || 0) > .15);
    if (firstRace && mode === 'race') { while (hintI < HINTS.length && (P.s > HINTS[hintI][1] || HINTS[hintI][3]())) hintI++; const q = HINTS[hintI]; setHint(q && P.s >= q[0] ? q[2]() : ''); if (!q) firstRace = false; }
  };
  const event = (ev) => {
    const t = ev.type; if (ev.horse != null && typeof ev.horse === 'object') ev = { ...ev, horse: ev.horse.i };
    if (ev.horse != null && ev.horse !== H[me]?.i && /JUMP|STUMBLE|SPLASH/.test(t)) return;
    if (t === 'BEAT_MISS') streak = 0; else if (t === 'BEAT_PERFECT' || t === 'BEAT_GOOD') { if (++streak > bestStreak) bestStreak = streak; }
    if (t === 'BEAT_PERFECT') { feedback('Chuẩn nhịp', 'p'); ringFlash('#ff8a3c', 1.55); } else if (t === 'BEAT_GOOD') { feedback('Khá', ''); ringFlash('#efe6d6', 1.25); } else if (t === 'BEAT_MISS') { feedback('Lệch nhịp', 'm'); ringFlash('#a9bfd2', .9); }
    else if (t === 'CLEAN_JUMP') feedback('Nhảy gọn', 'p'); else if (t === 'STUMBLE') feedback('Vấp', 'm'); else if (t === 'SPLASH') feedback('Vũng lầy', 'm');
    else if (t === 'GUST_IN') pop(R.cg, [{ transform: 'translateX(-1.4rem)' }, { transform: 'none' }], 350); else if (t === 'DRAFT_IN') pop(R.cd, [{ transform: 'translateX(-1rem)' }, { transform: 'none' }], 350);
    else if (t === 'GATE_SHUT') { const g = clamp(ev.gate | 0, 0, 2); if (gateEls[g]) cls(gateEls[g], 'shut', true); pop(R.fls, [{ opacity: .5 }, { opacity: .06, offset: .3 }, { opacity: .26, offset: .42 }, { opacity: 0 }], 520); if (!lastSim || !lastSim.horses[me] || lastSim.horses[me].state !== 'out') caption(`Cổng ${g + 1} đã đóng`, `${GATE_PASS[g]} ngựa còn lại trên đường đua`, { storm: true, gate: true }); }
    else if (t === 'SWALLOWED') { const k = H.findIndex((h) => h.i === ev.horse); if (k >= 0) { if (!H[k].out) H[k].out = ++outSeq; H[k].gate = (ev.gate ?? 0) + 1; } }
    else if (t === 'PLAYER_OUT') { setHint(''); caption('Bão đã bắt kịp', 'Hạt Dẻ chậm lại giữa màn mưa', { storm: true, ms: 3200 }); }
    else if (t === 'FINISH') { const k = H.findIndex((h) => h.i === ev.horse); if (k >= 0) { H[k].place = ev.place; H[k].time = ev.time || (lastSim && lastSim.time) || 0; } if (k === me) caption(ev.place === 1 ? 'Lửa đã về Đài' : ev.place === 2 ? 'Về nhì' : ev.place === 3 ? 'Về ba' : 'Đã tới đích', '', { ms: 3000 }); }
  };
  const countdown = (n) => {
    if (n === lastCount) return; lastCount = n; if (n == null || n < 0) return; if (mode === 'race' && n > 0) mode = 'count'; if (n === 0 && mode === 'count') mode = 'race';
    const g = n === 0; R.count.classList.toggle('w', g); txt(R.count, g ? 'Chạy' : n); pop(R.count, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: .18 }, { opacity: 1, transform: 'scale(.97)', offset: .7 }, { opacity: 0, transform: 'scale(.9)' }], g ? 1100 : 950);
  };
  /** data: {place|placing, time, ember 0..1, bestCombo, gate (1..3 nếu bị loại), order:[{i,place,time,gate}] tùy chọn} */
  const results = (d = {}) => {
    const place = d.place ?? d.placing ?? 0, P = lastSim && lastSim.horses[me], lost = !!(d.gate || d.out || (P && P.state === 'out' && !(place >= 1 && place <= 3)) || !place);
    const gi = d.gate || (H[me] && H[me].gate), s = lost ? END['g' + gi] || END.out : END[place] || END.far; txt(R.rh, s[0]); txt(R.rs, s[1]); cls(R.res, 'lost', lost);
    let best = parseFloat(store.get('best', '')) || 0, rec = false; if (!lost && d.time > 0 && (!best || d.time < best - .004)) { rec = best > 0; best = d.time; store.set('best', best); }
    txt(R.rtl, lost ? 'Bám trụ được' : 'Thời gian'); txt(R.rt, d.time > 0 ? fmt(d.time) : '–'); txt(R.rec, rec ? 'Kỷ lục mới' : ''); txt(R.rb, best ? fmt(best) : 'Chưa về đích lần nào');
    const em = d.ember ?? (P ? emb(P) : 0); txt(R.re, Math.round(clamp(em > 1.5 ? em / 100 : em, 0, 1) * 100) + '%'); txt(R.rc, String(Math.max(d.bestCombo ?? d.combo ?? 0, bestStreak)));
    if (H.length) {
      const L = d.order ? d.order.map((o) => { const h = H.find((q) => q.i === (o.i ?? o)) || H[0]; return { h, time: o.time, gate: o.gate, out: !!(o.gate || o.out) }; })
        : order.map((k) => ({ h: H[k], gate: H[k].gate, time: H[k].time || (lastSim && lastSim.horses[k].state === 'done' && lastSim.horses[k].finishTime) || 0, out: !!H[k].out || (lastSim && lastSim.horses[k].state === 'out') }));
      R.tbl.innerHTML = L.map((o, i) => `<li class="${o.h.me ? 'me ' : ''}${o.out ? 'x' : ''}"><span class="p">${i + 1}</span>${chip(o.h)}<span>${o.h.name}</span><span class="t">${o.out ? (o.gate ? 'cổng ' + o.gate : i >= 9 ? 'cổng 1' : i >= 6 ? 'cổng 2' : 'cổng 3') : o.time > 0 ? fmt(o.time) : ''}</span></li>`).join('');
    }
    release(); setHint(''); op(R.vig, 0); if (R.cap._a) R.cap._a.cancel(); mode = 'res'; show('res'); canAgain = false; clearTimeout(resAt); resAt = setTimeout(() => { canAgain = true; }, 350); // tránh chạm nhầm lúc còn đang gõ nhịp
  };
  const ui = {
    input, settings, get mode() { return mode; }, consume() { input.tap = false; input.jump = false; },
    loading(p, text = '') { p = clamp(p, 0, 1); mode = 'load'; show('load'); R.lf.style.transform = `scaleX(${p})`; R.lh.style.transform = `translateX(${p * 100}%)`; txt(R.ls, STORY[Math.min(3, p * 4 | 0)]); txt(R.lt, text); },
    title() { release(); mode = 'title'; op(R.vig, 0); show('title'); },
    intro() { mode = 'intro'; show('intro'); },
    countdown, startRace, update, event, results, caption, hint: setHint, poll,
    hideAll() { release(); mode = 'none'; show(); op(R.vig, 0); setHint(''); for (const e of [R.cap, R.count, R.fls]) if (e._a) e._a.cancel(); } };
  addEventListener('resize', layout); paintSet(); layout();
  if (document.fonts) for (const f of ['700 20px "VB Display"', '500 20px "VB Text"', '700 20px "VB Text"']) document.fonts.load(f, 'Ađếơ').catch(() => { });
  ui.ready = document.fonts ? document.fonts.ready : Promise.resolve();
  return ui;
}
