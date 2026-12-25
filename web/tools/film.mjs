// Quay phim intro ra ảnh JPG rồi ghép video.  node tools/film.mjs shots <outdir> [w=1920] [h=804] [q=2] [bản đồ:cảnh,cảnh…] [fps=30] [bước=1: chỉ vẽ mỗi n khung để xem thử]   |   node tools/film.mjs score <out.wav>
// Mỗi bản đồ là một tiến trình riêng, chạy song song được: gọi lệnh nhiều lần với danh sách cảnh khác nhau. Các cảnh ring, chest, open phải nằm chung một lần gọi.
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [, , job, out, w = 1920, h = 804, q = 2, only = '', fps = 30, hop = 1] = process.argv;
const srv = http.createServer((a, r) => { const f = path.join(process.cwd(), decodeURIComponent(a.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async (map) => { const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.setDefaultTimeout(1e8); p.on('pageerror', (e) => console.log('[error]', e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log('[page]', m.text().slice(0, 500))); await p.goto(`http://localhost:${srv.address().port}/dist/index.html?film&q=${q}&map=${map}`); await p.waitForFunction('window.READY===true'); return p; };
if (job === 'score') {
  const p = await open('valley'), s = await p.evaluate(async () => { const B = await score(), n = B.length, L = B.getChannelData(0), R = B.getChannelData(1), o = new Int16Array(n * 2); for (let i = 0; i < n; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); });
  const d = Buffer.from(s, 'base64'), H = Buffer.alloc(44); H.write('RIFF', 0); H.writeUInt32LE(36 + d.length, 4); H.write('WAVEfmt ', 8); H.writeUInt32LE(16, 16); H.writeUInt16LE(1, 20); H.writeUInt16LE(2, 22); H.writeUInt32LE(48000, 24); H.writeUInt32LE(192000, 28); H.writeUInt16LE(4, 32); H.writeUInt16LE(16, 34); H.write('data', 36); H.writeUInt32LE(d.length, 40); fs.writeFileSync(out, Buffer.concat([H, d]));
} else {
  fs.mkdirSync(out, { recursive: true }); let p = null, map = '';
  const [first, list] = only.includes(':') ? only.split(':') : ['valley', only], names = list ? list.split(',') : [];
  p = await open(map = first); const cuts = await p.evaluate(() => film.cuts.map(([n, t]) => [n, t, film.mapOf(n)]));
  for (const n of names.length ? names : cuts.slice(0, -1).map((c) => c[0])) {
    const i = cuts.findIndex((c) => c[0] === n), [, t0, m] = cuts[i], t1 = cuts[i + 1][1]; if (m && m !== map) { await p.close(); p = await open(map = m); }
    await p.evaluate(async ([w, h]) => { if (!window.cv) { await Promise.all(['700 20px "VB Display"', '500 20px "VB Text"', '600 20px "VB Text"'].map((f) => document.fonts.load(f, 'Ađếơ'))); W.resize(w, h, 1); film.start(); film.size(w, h); window.cv = document.createElement('canvas'); cv.width = w; cv.height = h; } }, [+w, +h]);
    const f0 = Math.ceil(t0 * fps - 1e-6), f1 = Math.ceil(t1 * fps - 1e-6), T = Date.now();
    for (let f = f0; f < f1; f++) { const draw = (f - f0) % +hop === 0, s = await p.evaluate(([t, dt, draw]) => { const r = W.render; if (!draw) W.render = () => { }; film.frame(t, dt); W.render = r; if (!draw) return ''; const g = cv.getContext('2d'); g.drawImage(document.getElementById('gl'), 0, 0, cv.width, cv.height); g.drawImage(film.overlay, 0, 0); return cv.toDataURL('image/jpeg', .95).slice(23); }, [f / fps, 1 / fps, draw]); if (s) fs.writeFileSync(`${out}/${String(f).padStart(5, '0')}.jpg`, Buffer.from(s, 'base64')); }
    console.log(n, f1 - f0, 'khung', ((Date.now() - T) / (f1 - f0)).toFixed(0), 'ms/khung');
  }
}
await b.close(); srv.close();
