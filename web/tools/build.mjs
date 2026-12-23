// node tools/build.mjs [entry=src/main.js] [out=../<out>.html] [--dev]  -> 1 file HTML tự chứa (GLB, WASM, ảnh, âm thanh nhúng base64)
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path';
const a = process.argv.slice(2).filter((x) => !x.startsWith('--')), dev = process.argv.includes('--dev');
const entry = a[0] || 'src/main.js', out = a[1] || 'dist/index.html';
const r = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: 'es2022', minify: !dev, sourcemap: false, legalComments: 'none',
  loader: { '.glb': 'binary', '.wasm': 'binary', '.mp3': 'binary', '.jpg': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.css': 'text', '.glsl': 'text', '.vert': 'text', '.frag': 'text', '.html': 'text' }, logLevel: 'warning', nodePaths: ['node_modules'] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/shell.html', 'utf8');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, tpl.replace('<!--APP-->', () => `<script type="module">${js}</script>`));
console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
