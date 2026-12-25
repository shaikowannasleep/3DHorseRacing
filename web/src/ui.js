// Giao diện VÓ BÃO: DOM/SVG thuần. Người chơi là khán giả: chọn ngựa để theo, góc máy, thời tiết, tốc độ, đồ trang trí.
import css from './ui.css';
import dl from '../public/fonts/bigsh-700-l.woff2'; import dv from '../public/fonts/bigsh-700-v.woff2';
import t5l from '../public/fonts/barlow-500-l.woff2'; import t5v from '../public/fonts/barlow-500-v.woff2';
import t7l from '../public/fonts/barlow-700-l.woff2'; import t7v from '../public/fonts/barlow-700-v.woff2';
import { GATES, LENGTH } from './course.js';
import { TIERS } from './gear/data.js';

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
const DRAFTI = S('0 0 28 18', '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 5C8 1 13 8 26 3M1 11C8 7 13 14 21 9.500M6 16.500C10 14 13 18 18 16"/></g>');
const GUSTI = S('0 0 28 18', '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 6H16C21 6 21 .8 17.300 1C15.500 1.200 15 2.600 15.500 3.600M1 11H23C28 11 27.500 17 23.500 16.700C21.600 16.500 21 15 21.600 14M1 16H12"/></g>');
const TOWER = S('0 0 24 40', `<g transform="translate(5 0) scale(.35)"><path d="${FLAME}"/></g><path fill="#efe6d6" d="M4 21H20L18 25H17L19 40H5L7 25H6Z"/>`);
const TUSK = 'M16 0C8 5 15 9 7 13C15 16 6 21 12 24L0 24L0 0Z';
const SKYI = S('0 0 24 24', '<circle cx="8" cy="8" r="3.6"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M8 1.200V2.200M1.200 8H2.200M3.200 3.200L3.900 3.900M12.800 3.200L12.100 3.900M3.200 12.800L3.900 12.100"/><path d="M9 20C5.500 20 5 15.500 8.500 15.200C9 11.500 14.500 11 15.800 14.400C20.500 13.600 21.500 20 17.500 20Z"/>');
const go = (label, cls) => `<button class="vb-go ${cls}">${HOOF}<span>${label}</span></button>`;
const settings = `<button class="vb-snd" data-a="mute">${SPK}<span>Âm thanh</span></button><div class="vb-q"><i>Hình ảnh</i><button data-q="auto">Tự động</button><button data-q="0">Thấp</button><button data-q="1">Vừa</button><button data-q="2">Cao</button></div>`;
const seg = (key, name, list) => `<div class="vb-seg"><i>${name}</i><div>${list.map(([v, n]) => `<button data-k="${key}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
export const RATES = [['0', 'Dừng'], ['0.25', '¼×'], ['1', '1×'], ['2', '2×'], ['4', '4×']];

// thẻ trong phòng trang trí: [khoá, tên, các nhóm của CATALOG]
const TABS = [['breed', 'Giống', ['breed']], ['set', 'Bộ sẵn', []], ['hair', 'Tóc', ['hair', 'dye']], ['mane', 'Bờm', ['mane', 'mdye']], ['head', 'Đầu', ['head', 'mask', 'eye', 'bridle']], ['body', 'Lưng, cổ', ['armor', 'back', 'neck', 'bag']], ['fashion', 'Quần áo', ['top', 'pants', 'shoes']], ['feet', 'Chân', ['hoof', 'wrap']], ['makeup', 'Trang điểm', ['lash', 'shadow', 'blush', 'lip']], ['ink', 'Xăm', ['paint', 'sticker']], ['skin', 'Màu', []]];
/** Thẻ nào nhìn ngựa từ góc nào. */
const LOOK = { hair: 'face', mane: 'mane', head: 'face', makeup: 'face', feet: 'legs', body: 'side', fashion: 'side', ink: 'side', set: 'three', skin: 'three', breed: 'three' };
// hàng chỉnh bằng số: [khoá trong bộ đồ, tên, đơn vị, số đo gốc của kiểu tóc, bước]; giá trị lưu là hệ số so với số đo gốc
const NUMS = { hair: [['ht', 'Độ cao', 'cm', 'len', .5], ['tt', 'Độ dày lọn', 'mm', 'w', 1], ['nt', 'Số lọn', 'lọn', 'n', 1]], mane: [['hm', 'Độ dài', 'cm', 'len', .5], ['tm', 'Độ dày lọn', 'mm', 'w', 1], ['nm', 'Số lọn', 'lọn', 'n', 1]] }, SPAN = { len: [.3, 3], w: [.35, 3], n: [.35, 2.5] };
const nums = (k) => `<div class="vb-nums" data-r="nums_${k}">${NUMS[k].map(([id, n, u]) => `<div><label for="vb-${id}">${n}</label><input type="range" data-f="${id}" aria-label="${n}"><span><input id="vb-${id}" type="number" inputmode="decimal" data-f="${id}"><i>${u}</i></span></div>`).join('')}</div>`;
const duo = (k) => `<div class="vb-duo"><label>Gốc<input type="color" data-i="${k}" data-n="0"></label><label>Ngọn<input type="color" data-i="${k}" data-n="1"></label></div>`;
/** Một dòng gập được: tên bên trái, giá trị đang chọn bên phải, bấm mới xổ ra. */
const fold = (key, name, body) => `<div class="vb-fold"><button data-fold="${key}" aria-expanded="false"><i>${name}</i><b data-lab="${key}"></b></button><div class="bd">${body}</div></div>`;
const chips = (key, list) => `<div class="cs">${list.map(([v, n, t]) => `<button data-k="${key}" data-v="${v}"${t === undefined ? '' : ` data-tr="${t}"`}>${n}</button>`).join('')}</div>`;
const EXTRA = {
  hair: () => nums('hair'), mane: () => nums('mane'),
  set: (o) => `<p class="vb-hint">Bấm một bộ để mặc cả cây, rồi chỉnh từng món ở các thẻ bên.</p>${chips('w-set', o.sets.map(([n, t], i) => [i, n, t]))}`,
  ink: () => `<div class="vb-brush"><div class="hd"><b>Tự vẽ lên da</b><button class="vb-shot" data-a="brush" data-r="bbtn" aria-pressed="false">Cầm cọ</button></div><p class="vb-hint" data-r="bhint">Cầm cọ rồi kéo thẳng trên mình hoặc mặt ngựa. Hai bên thân tự soi gương.</p><div data-r="btools" hidden><div class="vb-nums"><div><label for="vb-bw">Cỡ cọ</label><input type="range" data-b="w" min="3" max="90" step="1" value="18" aria-label="Cỡ cọ"><span><input id="vb-bw" type="number" data-b="w" min="3" max="90" step="1" value="18"><i>mm</i></span></div></div><div class="vb-duo"><label>Màu cọ<input type="color" data-b="c" value="#a3121b"></label><button data-a="erase" data-r="ber" aria-pressed="false">Tẩy</button><button data-a="undoInk">Lùi một nét</button><button data-a="clearInk">Xoá hết</button></div></div></div><div class="vb-duo"><label>Đổi màu mực hình xăm<input type="color" data-i="ink" value="#0b0d14"></label><button data-k="w-ink" data-v="0">Màu gốc</button></div>`,
  skin: (o) => `<div class="sws sk">${o.skins.map((c) => `<button data-k="w-skin" data-v="${c}" aria-label="${c || 'Màu gốc'}"${c ? ` style="background:${c}"` : ''}>${c ? '' : 'Gốc'}</button>`).join('')}</div><div class="vb-duo"><label>Tự chọn màu da<input type="color" data-i="skin"></label></div><div class="vb-team"><i>Màu đội</i><div class="sws" data-r="sws"></div></div>` };
/** Nút nhỏ xổ lên một nhóm lựa chọn. */
const drop = (key, name, list) => `<div class="vb-dd"><button data-dd="${key}" aria-expanded="false"><i>${name}</i><b data-lab="${key}"></b></button><div class="pop">${chips(key, list)}</div></div>`;
const CAM = S('0 0 24 20', '<path fill-rule="evenodd" d="M8 1H16L18 4H22C23 4 23.500 4.600 23.500 5.500V17.500C23.500 18.500 23 19 22 19H2C1 19 .5 18.500 .5 17.500V5.500C.5 4.600 1 4 2 4H6ZM12 6A5 5 0 1 0 12 16A5 5 0 1 0 12 6ZM12 8A3 3 0 1 1 12 14A3 3 0 1 1 12 8Z"/>');

const page = (o) => `
<div class="vb-fls" data-r="fls"></div>
<section class="vb-s vb-hud" data-r="hud">
  <div class="vb-ord" data-r="ord"></div>
  <div class="vb-top"><div class="vb-strip" data-r="strip"><div class="cl"><div class="sw" data-r="sw">${S('0 0 16 24', `<path d="${TUSK}"/>`, 'preserveAspectRatio="none"')}</div></div><div class="ln"></div>
    ${[0, 1, 2].map((i) => `<div class="g" data-g="${i}" style="left:${GATES[i] / LENGTH * 100}%"><i>${GATES[i]} m</i></div>`).join('')}<div class="fin">${TOWER}</div><div data-r="ticks"></div></div></div>
  <div class="vb-rk"><div class="a"><b class="vb-d vb-n" data-r="time">0:00</b></div><div class="tm vb-n" data-r="dist"></div></div>
  <button class="vb-pb cam" data-a="snap" aria-label="Chụp ảnh tự do">${CAM}</button><button class="vb-pb" data-a="menu" aria-label="Mở menu">${PAUSE}</button>
  <div class="vb-card" data-r="card">
    <div class="hd"><button data-a="prev" aria-label="Con phía trước">‹</button><span class="c" data-r="cc"></span><span><b data-r="cn"></b><i data-r="cp"></i></span><button data-a="next" aria-label="Con phía sau">›</button></div>
    <div class="sp"><b class="vb-d vb-n" data-r="spd">0</b><span>km/h</span><em class="vb-n" data-r="rank"></em></div>
    <dl class="vb-n"><div><dt>Sức bền</dt><dd><u><s data-r="bs"></s></u></dd></div><div><dt>Gắng sức</dt><dd><u><s data-r="be"></s></u></dd></div><div><dt>Bùn bám</dt><dd><u class="m"><s data-r="bm"></s></u></dd></div>
      <div><dt>Gió</dt><dd data-r="wi"></dd></div><div><dt>Dốc</dt><dd data-r="sl"></dd></div></dl>
    <div class="chips"><span data-r="xd">${DRAFTI}Núp gió</span><span data-r="xg">${GUSTI}Gió đẩy</span><span data-r="xb">Nước rút</span><span data-r="xs">Trượt chân</span></div>
  </div>
  <div class="vb-env" data-r="env">${seg('map', 'Bản đồ', o.maps)}${seg('weather', 'Thời tiết', o.weathers)}${seg('wind', 'Gió', o.winds)}${seg('hour', 'Giờ', o.hours)}</div>
  <div class="vb-ctl"><button class="vb-sky" data-a="env">${SKYI}<span>Thời tiết</span></button>${seg('view', 'Góc máy', o.views)}${seg('rate', 'Tốc độ', RATES)}</div>
</section>
<div class="vb-cap" data-r="cap"><div class="gt l"></div><div class="gt r"></div><div class="c1 vb-d" data-r="c1"></div><div class="c2" data-r="c2"></div></div>
<div class="vb-count vb-d" data-r="count"></div>
<section class="vb-s vb-title" data-r="title"><div class="main"><h1>${LOGO}</h1><p class="tag">Mười hai con ngựa tự do, hai nghìn mét, ổ gà, hố sụt và một cơn giông sau lưng.</p><div class="vb-pre">${seg('map', 'Bản đồ', o.maps)}${seg('weather', 'Thời tiết', o.weathers)}${seg('wind', 'Gió', o.winds)}${seg('hour', 'Giờ', o.hours)}</div><div class="row">${go('Xem đua', 'js-go')}<button class="vb-alt" data-a="stable"><span>Trang trí ngựa</span></button><button class="vb-alt" data-a="gacha"><span>Mở rương</span></button><button class="vb-alt" data-a="intro">${PLAY}<span>Xem intro</span></button></div></div><div class="vb-set">${settings}</div></section>
<section class="vb-s vb-stb" data-r="stb"><div class="vb-pick" data-r="pick"></div><div class="vb-name"><h2 class="vb-d" data-r="sn"></h2><p data-r="sd"></p></div>
  <button class="vb-open" data-a="slim">Chỉnh sửa</button>
  <div class="vb-wear" data-r="panel"><div class="vb-tabs">${TABS.map(([k, n], q) => `<button data-a="tab" data-t="${k}"${q ? '' : ' class="a"'}>${n}</button>`).join('')}<button class="x" data-a="slim">Thu gọn</button></div><div class="vb-tier" role="group" aria-label="Lọc theo bậc"><button class="a" data-tf="">Mọi bậc</button>${TIERS.map(([n, c], i) => `<button data-tf="${i}" style="--t:${c}">${n}</button>`).join('')}</div><div class="gs" data-r="wear">${TABS.map(([k, , rows], q) => `<div data-g2="${k}"${q ? ' hidden' : ''}>${rows.map((id) => { const c = o.catalog.find((x) => x[0] === id), dye = id === 'dye' || id === 'mdye'; return fold('w-' + id, c[1], chips('w-' + id, c[2].map((x, i) => [i, x, i ? c[3][i] : -1])) + (dye ? duo(id) : '')); }).join('')}${EXTRA[k]?.(o) || ''}</div>`).join('')}</div></div>
  <div class="vb-end">${go('Vào đua', 'js-stb')}<button class="vb-shot chest" data-a="gacha">Mở rương <b class="vb-n" data-r="gn0"></b></button><button class="vb-alt" data-a="random"><span>Ngẫu nhiên</span></button><button class="vb-alt" data-a="plain"><span>Bộ gốc</span></button><button class="vb-alt" data-a="title"><span>Quay lại</span></button></div>
  <div class="vb-std">${drop('st-view', 'Góc máy', o.angles)}${drop('st-pose', 'Dáng', o.poses)}${drop('st-ratio', 'Khung', o.ratios)}<button class="vb-shot" data-a="snap">${CAM}<span>Chụp ảnh tự do</span></button><button class="vb-shot" data-a="record">Quay 12 giây</button></div>
  <div class="vb-rec vb-n" data-r="rec"></div></section>
<section class="vb-s vb-ph" data-r="ph"><div class="fr" data-r="fr"></div><p class="tip" data-r="tip"></p>
  <button class="vb-alt quit" data-a="unsnap"><span>Xong</span></button>
  <div class="lens" data-r="lens">${o.lens.map(([k, n, a, b, st, u]) => `<div><label for="vb-l-${k}">${n}</label><input type="range" data-l="${k}" min="${a}" max="${b}" step="${st}" aria-label="${n}"><span><input id="vb-l-${k}" type="number" inputmode="decimal" data-l="${k}" min="${a}" max="${b}" step="${st}"><i>${u}</i></span></div>`).join('')}<button class="vb-alt" data-a="unlens"><span>Về ban đầu</span></button></div>
  <div class="bar"><button data-a="lens" data-r="lb" aria-expanded="false">Ống kính</button><span class="in-st">${drop('st-pose', 'Dáng', o.poses)}</span><button class="go" data-a="photo" aria-label="Chụp">${CAM}</button>${drop('st-ratio', 'Khung', o.ratios)}<button data-a="hide">Ẩn nút</button></div></section>
<div class="vb-out" data-r="out"><div class="in"><div class="md" data-r="md"></div><p data-r="mt"></p><div class="row"><button class="vb-shot" data-a="save" data-r="msave">Tải về</button><button class="vb-alt" data-a="closeShot"><span>Đóng</span></button></div></div></div>
<section class="vb-s vb-pause" data-r="pause"><div class="in"><h2 class="vb-d">Tạm dừng</h2><div>${go('Xem tiếp', 'js-res')}<button class="vb-alt" data-a="restart"><span>Đua lại từ đầu</span></button><button class="vb-alt" data-a="stable"><span>Trang trí ngựa</span></button><button class="vb-alt" data-a="title"><span>Về màn hình chính</span></button></div></div><div class="vb-set">${settings}</div></section>
<section class="vb-s vb-res" data-r="res"><div class="in"><h1 class="vb-d" data-r="rh"></h1><p class="sy" data-r="rs"></p><div class="row">${go('Cuộc đua mới', 'js-again')}<button class="vb-alt" data-a="stable"><span>Trang trí ngựa</span></button><button class="vb-alt" data-a="title"><span>Về màn hình chính</span></button></div></div><ol class="vb-tbl vb-n" data-r="tbl"></ol></section>
<section class="vb-s vb-intro" data-r="intro"><button class="vb-alt vb-skip" data-a="skip"><span>Bỏ qua intro</span></button></section>
<section class="vb-s vb-gc" data-r="gc"><div class="hd"><h2 class="vb-d">Rương Bão</h2><p>Còn <b class="vb-n" data-r="gn"></b> rương, đã có <b class="vb-n" data-r="gh"></b> món</p></div><button class="vb-alt quit" data-a="ungacha"><span>Quay lại</span></button>
  <div class="tap"><div class="shoes" data-r="gs" aria-hidden="true">${TIERS.map(([, c]) => `<i style="--t:${c}">${HOOF}</i>`).join('')}</div><p class="lv vb-d" data-r="gt"></p><p class="tip" data-r="gp"></p></div>
  <div class="won" data-r="gw"><div class="one" data-r="g1"></div><div class="ten" data-r="g10"></div></div>
  <div class="row"><button class="vb-shot on1" data-a="wearIt">Mặc luôn</button><button class="vb-shot" data-a="open1">Mở 1 rương</button><button class="vb-shot" data-a="open10">Mở 10 rương</button><button class="vb-alt sk" data-a="skipIt"><span>Bỏ qua hiệu ứng</span></button><button class="vb-alt re" data-a="refill"><span>Nạp lại 999 rương</span></button></div>
  <details class="odds"><summary>Tỉ lệ ra đồ</summary><p>${TIERS.map(([n, c], i) => `<span style="--t:${c}">${n} <b class="vb-n">${o.odds[i]}%</b></span>`).join('')}</p><p>${o.oddsNote}</p></details></section>
<section class="vb-s vb-load" data-r="load"><div class="in"><div class="mk">${HOOF}</div><div class="bar"><div class="fill" data-r="lf"></div><div class="hd" data-r="lh">${flame()}</div></div><p class="st" data-r="ls"></p><p class="tx" data-r="lt"></p></div></section>`;

const STORY = ['Mỗi năm một chiều, cơn giông già trở về thung lũng.', 'Mười hai con ngựa được thả khỏi chuồng, không yên cương, không người cưỡi.', 'Chúng tự tìm đường, tự giữ sức, tự chọn lúc bứt lên.', 'Bạn chỉ việc chọn chỗ đứng xem.'];
const fmt = (t, d = 2) => { const c = Math.round(t * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return `${m}:${s < 10 ? '0' : ''}${s}${d ? ',' + String(c % 100).padStart(2, '0') : ''}`; };
const num = (x, n = 1) => x.toFixed(n).replace('.', ',');
export const store = { get(k, d) { try { return localStorage.getItem('vobao.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('vobao.' + k, v); } catch { /* chế độ riêng tư */ } } };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

/**
 * opts: {roster, maps, weathers, winds, hours, views, catalog, swatches} — danh sách [giá trị, tên] cho các nút chọn.
 * on: {start, restart, title, stable, intro, skipIntro, pause, resume, mute(b), quality(q), tick(kind), pick(key, value), follow(i), drag(dx, dy), zoom(k), random, plain, swatch(i)}
 */
export function createUI(opts, on = {}) {
  const root = document.getElementById('ui') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ui' }));
  const style = document.createElement('style'); style.textContent = FONTS + css; document.head.appendChild(style); root.innerHTML = page(opts);
  const R = {}; for (const e of root.querySelectorAll('[data-r]')) R[e.dataset.r] = e; const gates = [...root.querySelectorAll('[data-g]')], H = opts.roster;
  const call = (k, ...a) => on[k] && on[k](...a), txt = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } }, cls = (e, c, b) => { b = !!b; const k = '_' + c; if (e[k] !== b) { e[k] = b; e.classList.toggle(c, b); } }, bar = (e, v) => { v = Math.round(clamp(v, 0, 1) * 100) / 100; if (e._b !== v) { e._b = v; e.style.transform = `scaleX(${v})`; } };
  const SCR = ['load', 'title', 'hud', 'stb', 'pause', 'res', 'intro', 'ph', 'gc'], show = (k) => { for (const s of SCR) cls(R[s], 'on', s === k); };
  const ink = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 120 ? '#140d08' : '#fff'; };
  const chip = (h) => `<span class="c" style="background:linear-gradient(0deg,${h.color2} 0 .14rem,${h.color} .14rem);color:${ink(h.color)}">${h.num}</span>`;
  let mode = 'none', few = false, rem = 16, W = 1, swX = -1, slow = 0, order = H.map((_, i) => i), cur = 0, envOpen = false, lock = 0;

  R.ord.innerHTML = H.map((h, i) => `<button class="vb-r" data-h="${i}"><span class="p vb-n"></span>${chip(h)}<span class="n">${h.name}</span><span class="g vb-n"></span></button>`).join('');
  const rows = [...R.ord.children].map((e) => ({ e, p: e.children[0], g: e.children[3], y: -1 }));
  R.ticks.innerHTML = H.map((h) => `<div class="t" style="background:${h.color}"></div>`).join(''); const ticks = [...R.ticks.children].map((e) => ({ e, x: -1 }));
  R.pick.innerHTML = H.map((h, i) => `<button data-h="${i}" aria-label="${h.name}" title="${h.name}">${chip(h)}</button>`).join(''); const picks = [...R.pick.children];
  R.sws.innerHTML = opts.swatches.map((c, i) => `<button data-w="${i}" aria-label="Màu ${i + 1}" style="background:linear-gradient(135deg,${c[0]} 50%,${c[1]} 50%)"></button>`).join(''); const sws = [...R.sws.children];

  const layout = () => { const w = innerWidth, h = innerHeight, port = h > w, short = !port && h < 520; few = port || short; cls(root, 'port', port); cls(root, 'short', short); cls(root, 'few', few); W = R.strip.clientWidth || 1; rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; for (const t of ticks) t.x = -1; for (const r of rows) r.y = -1; swX = -1; slow = 0; };
  const set = { mute: store.get('mute', '0') === '1', quality: store.get('quality', 'auto') }; if (set.quality !== 'auto') set.quality = +set.quality;
  const paint = () => { for (const b of root.querySelectorAll('.vb-snd')) { b.classList.toggle('m', set.mute); b.setAttribute('aria-pressed', !set.mute); } for (const b of root.querySelectorAll('[data-q]')) { const a = b.dataset.q === String(set.quality); b.classList.toggle('a', a); b.setAttribute('aria-pressed', a); } };
  /** Tô nút đang chọn của một nhóm. */
  const mark = (key, v) => { for (const b of root.querySelectorAll(`[data-k="${key}"]`)) { const a = b.dataset.v === String(v); b.classList.toggle('a', a); b.setAttribute('aria-pressed', a); if (a) for (const l of root.querySelectorAll(`[data-lab="${key}"]`)) txt(l, b.textContent); } };
  const env = (b) => { envOpen = b; cls(R.env, 'on', b); };

  const menu = () => { if (mode !== 'race') return; mode = 'pause'; show('pause'); call('pause'); }, resume = () => { if (mode !== 'pause') return; mode = 'race'; show('hud'); call('resume'); };
  const drops = (b) => { for (const e of root.querySelectorAll('.vb-dd')) { const k = e.contains(b) && !e.classList.contains('on'); e.classList.toggle('on', k); e.firstChild.setAttribute('aria-expanded', k); } };
  const unfold = (b, k = !b.parentNode.classList.contains('on')) => { for (const e of b.parentNode.parentNode.querySelectorAll('.vb-fold')) { const q = k && e === b.parentNode; e.classList.toggle('on', q); e.firstChild.setAttribute('aria-expanded', q); } };
  const tab = (t) => { R.wear.scrollTop = 0; for (const g of R.wear.children) g.hidden = g.dataset.g2 !== t; for (const b of root.querySelectorAll('.vb-tabs button')) b.classList.toggle('a', b.dataset.t === t); if (t !== 'ink') brush(false); call('closeup', LOOK[t] || 'three'); };
  const tier = (v) => { R.wear.dataset.tf = v; for (const b of root.querySelectorAll('[data-tf]')) if (b !== R.wear) b.classList.toggle('a', b.dataset.tf === v); };
  // cọ vẽ tay
  const ink0 = { on: false, w: 18, c: '#a3121b', er: false }; const brush = (b) => { if (ink0.on === b) return; ink0.on = b; R.btools.hidden = !b; txt(R.bbtn, b ? 'Cất cọ' : 'Cầm cọ'); R.bbtn.setAttribute('aria-pressed', b); cls(root, 'inking', b); };
  const slim = (b) => { cls(R.stb, 'slim', b); store.set('slim', b ? 1 : 0); call('panel', !b); };
  /** Đổ số đo vào các hàng chỉnh số. dims = {hair, mane}: số đo gốc của kiểu đang chọn, null = kiểu không có lọn. */
  let base = {}; const put = (e, v) => { if (e !== document.activeElement || e.type === 'range') e.value = v; };
  const fields = (w, dims) => { for (const k in NUMS) { const d = dims[k]; R['nums_' + k].hidden = !d; if (!d) continue; for (const [id, , , m, st] of NUMS[k]) { const q = (v) => +(Math.round(v / st) * st).toFixed(1); base[id] = d[m]; for (const e of root.querySelectorAll(`[data-f="${id}"]`)) { e.min = Math.max(st, q(d[m] * SPAN[m][0])); e.max = q(d[m] * SPAN[m][1]); e.step = st; put(e, q(d[m] * w[id])); } } } };
  const lens = (v) => { for (const k in v) for (const e of root.querySelectorAll(`[data-l="${k}"]`)) put(e, +v[k].toFixed(1)); };
  let ratio = 0; const frameBox = () => { const a = innerWidth / innerHeight, w = ratio && ratio < a ? innerHeight * ratio : innerWidth, h = ratio && ratio > a ? innerWidth / ratio : innerHeight; R.fr.style.width = w + 'px'; R.fr.style.height = h + 'px'; };
  const bare = (b) => { cls(R.ph, 'bare', b); txt(R.tip, b ? 'Chạm hoặc bấm H để hiện lại nút' : ''); };
  const closeShot = () => { cls(R.out, 'on', false); R.md.textContent = ''; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = ''; }; let shotUrl = '';
  const ACT = { brush() { brush(!ink0.on); }, erase() { ink0.er = !ink0.er; R.ber.setAttribute('aria-pressed', ink0.er); R.ber.classList.toggle('a', ink0.er); }, undoInk() { call('ink', 'undo'); }, clearInk() { call('ink', 'clear'); }, gacha() { call('gacha'); }, ungacha() { call('ungacha'); }, open1() { call('open', 1); }, open10() { call('open', 10); }, wearIt() { call('wearIt'); }, skipIt() { call('skipChest'); }, refill() { call('refill'); }, photo() { call('photo'); }, snap() { call('snap'); }, unsnap() { call('unsnap'); }, unlens() { call('unlens'); }, slim() { slim(!R.stb._slim); }, lens() { const b = !R.lens._on; cls(R.lens, 'on', b); R.lb.setAttribute('aria-expanded', b); }, hide() { bare(true); }, record() { call('record'); }, save() { call('save'); }, closeShot, mute() { set.mute = !set.mute; store.set('mute', set.mute ? 1 : 0); paint(); call('mute', set.mute); }, menu, env() { env(!envOpen); }, intro() { call('intro'); }, skip() { if (mode === 'intro') call('skipIntro'); }, restart() { call('restart'); }, title() { call('title'); }, stable() { call('stable'); }, random() { call('random'); }, plain() { call('plain'); },
    prev() { step(-1); }, next() { step(1); } };
  const step = (k) => call('follow', order[(order.indexOf(cur) + k + 12) % 12]);
  const primary = () => { if (performance.now() < lock) return; if (mode === 'photo') call('photo'); else if (mode === 'title' || mode === 'stable') call('start'); else if (mode === 'pause') resume(); else if (mode === 'res') call('restart'); else if (mode === 'intro') call('skipIntro'); else if (mode === 'gacha') call('tapChest'); };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; call('tick', 'press'); const d = b.dataset; if (e.detail) b.blur(); if (d.dd) return drops(b); if (d.fold) return unfold(b); if (!b.closest('.vb-dd')) drops(null);
    if (d.q) { set.quality = d.q === 'auto' ? 'auto' : +d.q; store.set('quality', set.quality); paint(); call('quality', set.quality); } else if (d.k) call('pick', d.k, d.v); else if (d.h) call('follow', +d.h); else if (d.w) call('swatch', +d.w); else if (d.t) tab(d.t); else if (d.tf !== undefined) tier(d.tf); else if (d.card) call('card', +d.card); else if (d.a) ACT[d.a](); else primary();
  });
  // kéo thanh trượt gộp theo khung hình; ô số chỉ nhận khi gõ xong
  const late = new Map(), soon = (k, fn) => { if (!late.size) requestAnimationFrame(() => { const l = [...late.values()]; late.clear(); for (const f of l) f(); }); late.set(k, fn); };
  const feed = (e) => { const t = e.target, d = t.dataset; if (t.type === 'number' ? e.type === 'input' : e.type === 'change' && t.type === 'range') return;
    if (d.b) { let v = t.value; if (d.b === 'w') { v = clamp(parseFloat(v) || 18, 3, 90); for (const x of root.querySelectorAll('[data-b="w"]')) if (x !== t) x.value = v; } else if (ink0.er) ACT.erase(); ink0[d.b] = v; return; }
    if (d.i) { let v = t.value; if (d.n) v = [...root.querySelectorAll(`input[data-i="${d.i}"]`)].map((x) => x.value).join(); soon(d.i, () => call('pick', 'w-' + d.i, v)); return; } if (!d.f && !d.l) return;
    let v = parseFloat(t.value); if (!isFinite(v)) v = d.f ? base[d.f] : 0; v = clamp(v, +t.min, +t.max); t.value = v; for (const x of root.querySelectorAll(d.f ? `[data-f="${d.f}"]` : `[data-l="${d.l}"]`)) if (x !== t) x.value = v; soon(d.f || d.l, () => d.f ? call('pick', 'w-' + d.f, v / base[d.f]) : call('lens', d.l, v)); };
  root.addEventListener('input', feed); root.addEventListener('change', feed);
  root.addEventListener('pointerover', (e) => { const b = e.pointerType === 'mouse' && e.target.closest('button'); if (b && !b.contains(e.relatedTarget)) call('tick', 'hover'); });
  // kéo để xoay máy, lăn hoặc chụm để lại gần
  const P = new Map(); let pinch = 0, mid = null; const look = () => mode === 'race' || mode === 'stable' || mode === 'photo' || mode === 'gacha', PANEL = 'summary,.odds,.vb-wear,.vb-pick,.vb-env,.vb-std,.vb-out,.lens,.bar,.vb-end';
  addEventListener('contextmenu', (e) => { if (look()) e.preventDefault(); });
  addEventListener('pointerdown', (e) => { if (!look() || e.target.closest?.('button,' + PANEL)) return; document.activeElement?.blur?.(); drops(null); if (mode === 'stable' && ink0.on && e.button === 0 && !e.shiftKey && !P.size && call('ink', 'down', e.clientX, e.clientY, { w: ink0.w / 1000, c: ink0.er ? null : ink0.c })) { inkId = e.pointerId; return; } P.set(e.pointerId, [e.clientX, e.clientY, e.button === 2 || e.button === 1 || e.shiftKey, 0]); if (envOpen) env(false); pinch = 0; mid = null; if (mode === 'gacha' && performance.now() > lock) call('tapChest'); });
  let inkId = null; addEventListener('pointermove', (e) => { if (e.pointerId === inkId) { for (const q of e.getCoalescedEvents?.() || [e]) call('ink', 'move', q.clientX, q.clientY); return; } const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; p[3] += Math.abs(dx) + Math.abs(dy);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) call('zoom', pinch / d); if (mid) call('pan', m[0] - mid[0], m[1] - mid[1]); pinch = d; mid = m; } else if (P.size === 1) call(p[2] ? 'pan' : 'drag', dx, dy); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === inkId) { inkId = null; call('ink', 'up'); return; } const p = P.get(e.pointerId); if (p && n === 'pointerup' && R.ph._bare && p[3] < 6) bare(false); P.delete(e.pointerId); pinch = 0; mid = null; });
  addEventListener('wheel', (e) => { if (look() && !e.target.closest?.('.vb-wear,.vb-pick,.vb-out')) call('zoom', Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: true });
  addEventListener('keyup', (e) => call('key', e.code, false)); addEventListener('blur', () => call('key', '', false));
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const c = e.code, btn = /BUTTON|INPUT/.test(document.activeElement?.tagName), typing = document.activeElement?.type === 'number'; if (typing) { if (c === 'Enter' || c === 'Escape') document.activeElement.blur(); return; }
    if (mode === 'photo') { if (R.out._on) { if (c === 'Escape') closeShot(); } else if (c === 'Escape' || c === 'KeyP') call('unsnap'); else if (c === 'KeyH') bare(!R.ph._bare); else if ((c === 'Space' || c === 'Enter') && !btn) { e.preventDefault(); call('photo'); } else if (c === 'KeyR') call('unlens'); else if (/^(Key[WASDQE]|ShiftLeft)$/.test(c)) call('key', c, true); return; }
    if (mode === 'gacha') { if (c === 'Escape') call('ungacha'); else if ((c === 'Space' || c === 'Enter') && !btn) { e.preventDefault(); call('tapChest'); } return; }
    if (c === 'KeyP' && (mode === 'race' || mode === 'stable')) return call('snap');
    if (c === 'Escape') { if (mode === 'race') menu(); else if (mode === 'pause') resume(); else if (mode === 'intro') call('skipIntro'); else if (mode === 'stable') R.out._on ? closeShot() : call('title'); return; }
    if (c === 'Enter' && !btn) return primary(); if (c === 'Space' && mode === 'intro') return call('skipIntro'); if (mode !== 'race') return;
    if (c === 'Space' && !btn) { e.preventDefault(); call('pick', 'rate', 'toggle'); } else if (/^Digit[1-6]$/.test(c)) call('pick', 'view', opts.views[+c[5] - 1][0]); else if (c === 'ArrowUp' || c === 'ArrowLeft') step(-1); else if (c === 'ArrowDown' || c === 'ArrowRight') step(1); else if (c === 'KeyR') call('restart'); else if (c === 'KeyT') env(!envOpen); else if (c === 'Comma' || c === 'Period') call('pick', 'rate', c === 'Comma' ? 'down' : 'up');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) menu(); });

  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pop = (el, kf, ms, o) => { if (el.animate) { el._a?.cancel(); el._a = el.animate(kf, { duration: ms, easing: 'ease-out', ...o }); } };
  const caption = (text, sub = '', o = {}) => { txt(R.c1, text); txt(R.c2, sub); cls(R.cap, 'storm', !!o.storm); const ms = o.ms || 2600; pop(R.cap, [{ opacity: 0 }, { opacity: 1, offset: 260 / ms }, { opacity: 1, offset: 1 - 500 / ms }, { opacity: 0 }], ms, { easing: 'linear' }); if (!calm) pop(R.c1, [{ letterSpacing: '.02em' }, { letterSpacing: '.09em' }], ms, { easing: 'cubic-bezier(.1,.7,.2,1)' }); };
  const countdown = (n) => { txt(R.count, n ? String(n) : 'Chạy!'); cls(R.count, 'w', !n); pop(R.count, calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: .22 }, { opacity: 1, offset: .7 }, { opacity: 0, transform: 'scale(.94)' }], n ? 860 : 1000); };

  const follow = (i, name) => { cur = i; const h = H[i]; R.cc.outerHTML = chip(h).replace('class="c"', 'class="c" data-r="cc"'); R.cc = root.querySelector('[data-r="cc"]'); txt(R.cn, h.name); txt(R.cp, name || ''); rows.forEach((r, k) => cls(r.e, 'me', k === i)); ticks.forEach((t, k) => cls(t.e, 'me', k === i)); picks.forEach((b, k) => cls(b, 'a', k === i)); slow = 0; };
  /** Gọi mỗi khung lúc đua. x = {wind m/s dọc hướng chạy, slope %} */
  const update = (sim, dt, x) => {
    const hs = sim.horses, P = hs[cur], L = sim.leader; W ||= R.strip.clientWidth; slow -= dt;
    for (const h of hs) { const t = ticks[h.i], q = Math.round(clamp(h.s / LENGTH, 0, 1) * W); if (t.x !== q) { t.x = q; t.e.style.transform = `translateX(${q}px)`; } }
    const q = x.wall ? Math.round(clamp(sim.stormS / LENGTH, 0, 1) * W) : 0; if (swX !== q) { swX = q; R.sw.style.transform = `translateX(${q}px)`; }
    if (slow > 0) return; slow = .12; order = hs.map((h) => h.i).sort((a, b) => hs[a].rank - hs[b].rank); const y0 = few ? 1.75 : 1.62;
    const mine = order.indexOf(cur); order.forEach((i, k) => { const r = rows[i], h = hs[i], vis = !few || k < 4 || i === cur || (mine < 4 && k === 4), y = few ? Math.min(k, 4) : k; cls(r.e, 'hid', !vis); if (r.y !== y) { r.y = y; r.e.style.transform = `translateY(${y * y0}rem)`; } txt(r.p, String(k + 1)); txt(r.g, h.finishTime > 0 ? fmt(h.finishTime) : k === 0 || !sim.running ? '' : '+' + num(Math.max(0, L.s - h.s)) + ' m'); });
    gates.forEach((g, i) => cls(g, 'shut', x.shut?.[i] > 0)); txt(R.time, fmt(sim.time, 0)); txt(R.dist, L.s < LENGTH ? `còn ${Math.max(0, Math.round((LENGTH - L.s) / 10) * 10)} m` : 'đã có con về đích');
    txt(R.spd, String(Math.round(P.speed * 3.6))); txt(R.rank, P.finishTime > 0 ? `về thứ ${P.place}` : `hạng ${P.rank}`); bar(R.bs, P.stamina); bar(R.be, P.effort); bar(R.bm, P.mud); cls(R.bs, 'low', P.stamina < .22);
    const w = x.wind; txt(R.wi, Math.abs(w) < .6 ? 'lặng' : `${w > 0 ? 'xuôi' : 'ngược'} ${num(Math.abs(w))} m/s`); const sl = x.slope; txt(R.sl, Math.abs(sl) < .4 ? 'bằng' : `${sl > 0 ? 'lên' : 'xuống'} ${num(Math.abs(sl))}%`);
    cls(R.xd, 'on', P.draft); cls(R.xg, 'on', P.gust); cls(R.xb, 'on', P.burst); cls(R.xs, 'on', P.slip > .15 || P.stumble > .15);
  };
  let stage = null, stageN = 0;   // ô trống cho món đồ, đo lại mỗi 15 khung cho đỡ tốn
  const api = {
    settings: set, mark, env, caption, countdown, follow, update, get mode() { return mode; },
    loading(p, text = '') { p = clamp(p, 0, 1); mode = 'load'; show('load'); R.lf.style.transform = `scaleX(${p})`; R.lh.style.transform = `translateX(${p * 100}%)`; txt(R.ls, STORY[Math.min(3, p * 4 | 0)]); txt(R.lt, text); },
    title() { mode = 'title'; show('title'); }, intro() { mode = 'intro'; show('intro'); },
    race() { mode = 'race'; env(false); show('hud'); R.cap._a?.cancel(); layout(); }, resume() { mode = 'race'; show('hud'); },
    stable(i, w, sub, sw, x) { mode = 'stable'; txt(R.gn0, String(x.chests)); show('stb'); follow(i); txt(R.sn, H[i].name); txt(R.sd, sub); for (const [k] of opts.catalog) mark('w-' + k, w[k]); for (const k of x.hidden) for (const l of root.querySelectorAll(`[data-lab="w-${k}"]`)) if (w[k]) txt(l, l.textContent + ' (bị che)'); mark('w-set', x.set); mark('w-ink', w.ink || 0); mark('w-skin', w.skin); fields(w, x.dims);
      for (const k of ['dye', 'mdye', 'skin']) root.querySelectorAll(`input[data-i="${k}"]`).forEach((e, q) => { e.value = x.colors[k][q]; }); for (const k of ['dye', 'mdye']) if (typeof w[k] === 'string') for (const l of root.querySelectorAll(`[data-lab="w-${k}"]`)) txt(l, 'Tự pha'); sws.forEach((b, k) => cls(b, 'a', k === sw)); },
    /** Chế độ chụp tự do. v = giá trị ống kính, inStudio = có chọn dáng. */
    photo(v, inStudio) { mode = 'photo'; show('ph'); lens(v); bare(false); drops(null); cls(R.ph, 'ist', inStudio); frameBox(); }, lens, ratio(a) { ratio = a; frameBox(); },
    /** Màn hình mở rương. s: 'idle' | 'roll' | 'show'; n: số rương còn, have: 'x/y' */
    gacha(s, n, have) { if (mode !== 'gacha') { mode = 'gacha'; show('gc'); lock = performance.now() + 500; } for (const k of ['idle', 'roll', 'show']) cls(R.gc, k, k === s); txt(R.gn, String(n)); txt(R.gh, have); cls(R.gc, 'empty', n < 1); if (s === 'idle') { api.level(-1, 0); txt(R.gp, n < 1 ? '' : 'Chạm vào rương để gọi sét'); } if (s !== 'show') { R.g1.innerHTML = R.g10.innerHTML = ''; cls(R.gc, 'multi', false); } },
    /** Phần màn hình còn trống cho món đồ, tính theo tỉ lệ: đứng thì nằm giữa đầu trang và thẻ, ngang thì nằm bên phải thẻ. */
    stageOf() { if (stage && stageN++ % 15) return stage; const w = innerWidth, h = innerHeight, b = (e) => e.getBoundingClientRect(), k = R.gc.querySelector('.won'), a = b(k), top = b(R.gc.querySelector('.hd')).bottom + 6, row = b(R.gc.querySelector('.row')).top; if (!a.height) return null; return stage = root.classList.contains('port') ? { x: 0, w: 1, y: top / h, h: Math.max(.18, (a.top - top - 6) / h) } : { x: a.right / w, w: Math.max(.25, 1 - a.right / w - .02), y: b(R.gc.querySelector('.quit')).bottom / h, h: Math.max(.3, (row - b(R.gc.querySelector('.quit')).bottom - 10) / h) }; },
    /** Thắp móng sắt tới bậc t. left: còn mấy lần chạm */
    level(t, left) { [...R.gs.children].forEach((e, i) => { const a = i <= t; if (a && !e._on && !calm) pop(e, [{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 420, { delay: Math.max(0, i - (R.gs._t ?? -1) - 1) * 70, fill: 'backwards', easing: 'cubic-bezier(.2,1.5,.4,1)' }); cls(e, 'on', a); }); R.gs._t = t; txt(R.gt, t < 0 ? '' : TIERS[t][0]); R.gt.style.color = t < 0 ? '' : TIERS[t][1]; if (t >= 0) { txt(R.gp, left > 0 ? `Chạm tiếp, còn ${left} tia sét` : 'Chạm để bật nắp'); if (!calm) pop(R.gt, [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380); } },
    /** Thẻ món vừa mở: p = {n, g, t}, own: số lần đã có, k: vị trí trong lượt mở 10 */
    won(p, own, k = -1) { const [tn, tc] = TIERS[p.t]; R.g1.style.setProperty('--t', tc); R.g1.innerHTML = `<b class="tr">${tn}</b><h3 class="vb-d">${p.n}</h3><p>${p.g}${own > 1 ? `, đã có ${own} cái` : ', món mới'}</p>`; stage = null; for (const b of R.g10.children) b.classList.toggle('a', +b.dataset.card === k); if (!calm) pop(R.g1, [{ opacity: 0, transform: 'translateY(1rem)' }, { opacity: 1, transform: 'none' }], 320); },
    /** Mười thẻ, ảnh điền dần. */
    ten(list) { stage = null; cls(R.gc, 'multi', true); R.g10.innerHTML = list.map((p, i) => `<button data-card="${i}" style="--t:${TIERS[p.t][1]}"><span class="im"></span><span class="nm">${p.n}</span></button>`).join(''); },
    face(i, cv) { const e = R.g10.children[i]; if (e) { e.firstChild.append(cv); if (!calm) pop(e, [{ transform: 'rotateY(80deg)', opacity: .2 }, { transform: 'none', opacity: 1 }], 300); } },
    /** Đang quay: p 0..1, âm = xong. */
    recording(p) { cls(root, 'filming', p >= 0); if (p >= 0) txt(R.rec, `Đang quay ${Math.ceil(p * 12)}/12 giây`); },
    /** Xem lại ảnh hoặc video vừa chụp; blob null = chỉ báo chữ. */
    shot(blob, text) { if (blob) { closeShot(); shotUrl = URL.createObjectURL(blob); const m = document.createElement(blob.type.startsWith('image') ? 'img' : 'video'); if (m.tagName === 'VIDEO') Object.assign(m, { autoplay: true, loop: true, muted: true, controls: true, playsInline: true }); m.src = shotUrl; R.md.append(m); } else if (text && !R.out._on) R.md.textContent = ''; R.msave.hidden = !R.md.firstChild; txt(R.mt, text); cls(R.out, 'on', true); },
    results(list, head, text) { mode = 'res'; show('res'); lock = performance.now() + 400; R.cap._a?.cancel(); txt(R.rh, head); txt(R.rs, text); R.tbl.innerHTML = list.map((h, k) => `<li class="${h.i === cur ? 'me' : ''}"><span class="p">${k + 1}</span>${chip(H[h.i])}<span>${H[h.i].name}</span><span class="t">${k ? '+' + num(h.finishTime - list[0].finishTime, 2) : fmt(h.finishTime)}</span></li>`).join(''); },
    hideAll() { mode = 'none'; show(''); env(false); for (const e of [R.cap, R.count, R.fls]) e._a?.cancel(); },
  };
  addEventListener('resize', layout); addEventListener('resize', frameBox); paint(); layout(); slim(store.get('slim', '0') === '1'); unfold(root.querySelector('[data-fold="w-hair"]'), true); unfold(root.querySelector('[data-fold="w-mane"]'), true); unfold(root.querySelector('[data-fold="w-top"]'), true); for (const k of ['breed', 'head', 'armor', 'hoof', 'lash', 'paint']) unfold(root.querySelector(`[data-fold="w-${k}"]`), true);
  if (document.fonts) for (const f of ['700 20px "VB Display"', '500 20px "VB Text"', '700 20px "VB Text"']) document.fonts.load(f, 'Ađếơ').catch(() => { });
  api.ready = document.fonts ? document.fonts.ready : Promise.resolve(); return api;
}
