// node dev/landshots.mjs <html?q=1> <outdir> name=js;; ...  — nhiều góc trong một lần tải
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [, , url, dir, ...jobs] = process.argv; fs.mkdirSync(dir, { recursive: true });
const srv = http.createServer((q, r) => fs.readFile(path.join(process.cwd(), q.url.split('?')[0]), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': 'text/html' }); r.end(d); })).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try { const p = await b.newPage({ viewport: { width: +(process.env.W || 1120), height: +(process.env.H || 630) } }); p.on('console', (m) => console.log('[page]', m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('[error]', e.message));
  const t = Date.now(); await p.goto(`http://localhost:${srv.address().port}/${url}`); await p.waitForFunction('window.READY===true', null, { timeout: 240000 }); console.log('ready', Date.now() - t);
  for (const j of jobs) { const i = j.indexOf('='), n = j.slice(0, i), t0 = Date.now(); const r = await p.evaluate(j.slice(i + 1)); console.log(n, r, Date.now() - t0 + 'ms'); await p.screenshot({ path: `${dir}/${n}.jpg`, type: 'jpeg', quality: 90, timeout: 120000 }); }
} finally { await b.close(); srv.close(); }
