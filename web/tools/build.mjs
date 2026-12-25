// node tools/build.mjs [entry=src/main.js] [out=../<out>.html] [--dev]  -> 1 file HTML tự chứa (GLB, WASM, ảnh, âm thanh nhúng base64)
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path';
const a = process.argv.slice(2).filter((x) => !x.startsWith('--')), dev = process.argv.includes('--dev');
const entry = a[0] || 'src/main.js', out = a[1] || 'dist/index.html';
// src/goat/warp.glsl: cùng một công thức cho shader và cho JS (dời khớp xương), dịch lúc đóng gói nên hai bên không bao giờ lệch nhau
const warp = { name: 'warp', setup(b) { b.onLoad({ filter: /warp\.glsl$/ }, (o) => { const src = fs.readFileSync(o.path, 'utf8').replace(/\/\/.*$/gm, ''), js = src.replace(/\bfloat\b/g, 'let').replace(/\bg([01])([xyzw])\b/g, (_, i, k) => `G[${+i * 4 + 'xyzw'.indexOf(k)}]`);
  return { loader: 'js', contents: `const { abs, exp, log, max } = Math, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smoothstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;\nexport function warp(x, y, z, G) { ${js} return [x + dx, y + dy, z + dz]; }\nexport const glsl = ${JSON.stringify(src.replace(/\bg([01])([xyzw])\b/g, 'uG$1.$2'))};` }; }); } };
const r = await esbuild.build({ plugins: [warp], entryPoints: [entry], bundle: true, write: false, format: 'esm', target: 'es2022', minify: !dev, sourcemap: false, legalComments: 'none',
  loader: { '.glb': 'binary', '.wasm': 'binary', '.mp3': 'binary', '.jpg': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.css': 'text', '.glsl': 'text', '.vert': 'text', '.frag': 'text', '.html': 'text' }, logLevel: 'warning', nodePaths: ['node_modules'] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/shell.html', 'utf8');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, tpl.replace('<!--APP-->', () => `<script type="module">${js}</script>`));
console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
