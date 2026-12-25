// node tools/multi.mjs <page?query> <outdir> <w> <h> <script.mjs> — mở 1 trang, chạy script(page, snap) để chụp nhiều khung
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [, , url, out, w, h, script] = process.argv; fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let ok = false; const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: +w < +h, isMobile: +w < +h }); p.setDefaultTimeout(900000);
p.on('console', (m) => /GL Driver|404/.test(m.text()) || console.log('[page]', m.text().slice(0, 600))); p.on('pageerror', (e) => { console.log('[error]', e.stack.slice(0, 600)); if (!ok) process.exit(1); });
await p.goto(`http://localhost:${srv.address().port}/${url}`); const t = Date.now(); await p.waitForFunction('window.READY===true', null, { timeout: 300000 }); ok = true; console.log('ready', Date.now() - t);
const snap = async (n) => { await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 86, timeout: 120000 }); };
try { await (await import(path.resolve(script))).default(p, snap); } catch (e) { console.log('ERR', e.message.slice(0, 800)); } await b.close(); srv.close();
