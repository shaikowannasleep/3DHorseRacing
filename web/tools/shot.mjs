// node tools/shot.mjs <url path> <out.jpg> [w] [h] [js to eval before shot] — chụp một khung (WebGL phần mềm)
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [, , url, out, w = 1280, h = 720, js = ''] = process.argv;
const T = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', wasm: 'application/wasm', json: 'application/json', jpg: 'image/jpeg', png: 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[error]', e.message));
await p.goto(`http://localhost:${srv.address().port}/${url}`);
await p.waitForFunction('window.READY===true', null, { timeout: 180000 });
const t = Date.now(); if (js) console.log('eval', await p.evaluate(js)); console.log('ms', Date.now() - t);
await p.screenshot({ path: out, type: 'jpeg', quality: 88, timeout: 120000 }); await b.close(); srv.close();
