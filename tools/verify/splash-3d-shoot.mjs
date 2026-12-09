// SPIKE: builds the splash-3d demo like a production bundle (Vite, minified, tmp dir), serves it, and with headless Chrome
//   1. measures: page start -> first frame with the cat (cold profile each run), and the bytes the page needs (raw, gzip)
//   2. writes the frame sheet tools/verify/splash-3d-frames.png (and optionally films, with --film)
//   node tools/verify/splash-3d-shoot.mjs [--runs 5] [--film] [--out tools/verify/splash-3d-pics]
// Pictures and films are gitignored (tools/verify/**/*.png, *.mp4): they are for the pull request text, not the repo.
import { build } from 'vite';
import http from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { connect, evaluate, readPort, DEFAULT_CHROME, FFMPEG, ffmpegArgs } from '../../scripts/record-page.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (/** @type {string} */ k, /** @type {string} */ d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const runs = Number(arg('--runs', '5'));
const outDir = resolve(arg('--out', join(here, 'splash-3d-pics')));
mkdirSync(outDir, { recursive: true });

const dist = mkdtempSync(join(tmpdir(), 'splash3d-'));
await build({ root: here, base: './', logLevel: 'warn', build: { outDir: dist, emptyOutDir: true, rollupOptions: { input: join(here, 'splash-3d-demo.html') } } });
// the library alone, to split the figure: three.js (what the scene touches) vs the cat modules
const distLib = mkdtempSync(join(tmpdir(), 'splash3d-lib-'));
await build({ root: here, logLevel: 'silent', build: { outDir: distLib, emptyOutDir: true, rollupOptions: { input: join(here, 'splash-3d-threeonly.js') } } });
const lib = readdirSync(join(distLib, 'assets')).map((f) => readFileSync(join(distLib, 'assets', f)));
console.log('three.js alone (what the scene touches): raw kB', (lib.reduce((n, b) => n + b.length, 0) / 1000).toFixed(1), 'gzip kB', (lib.reduce((n, b) => n + gzipSync(b).length, 0) / 1000).toFixed(1));
rmSync(distLib, { recursive: true, force: true });
const files = [];
const walk = (/** @type {string} */ d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk(dist);
const sizes = files.map((f) => ({ f: f.slice(dist.length + 1), raw: statSync(f).size, gz: gzipSync(readFileSync(f)).length }));
console.log('bundle:', JSON.stringify(sizes), 'total raw kB', (sizes.reduce((n, s) => n + s.raw, 0) / 1000).toFixed(1), 'gzip kB', (sizes.reduce((n, s) => n + s.gz, 0) / 1000).toFixed(1));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = join(dist, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r(undefined)));
const base = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/splash-3d-demo.html`;

async function withPage(/** @type {string} */ url, /** @type {{ w: number, h: number }} */ size, /** @type {(cdp: any) => Promise<any>} */ fn) {
  const profile = mkdtempSync(join(tmpdir(), 'splash3d-chrome-')); // a new profile each time: a cold cache
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`, '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; !(await evaluate(cdp, 'window.__ready === true')); i++) { if (i > 300) throw new Error('never ready'); await new Promise((r) => setTimeout(r, 100)); }
    return await fn(cdp);
  } finally { cdp?.close(); chrome.kill('SIGKILL'); await new Promise((r) => setTimeout(r, 200)); rmSync(profile, { recursive: true, force: true }); }
}
const shot = async (/** @type {any} */ cdp, /** @type {string} */ file, /** @type {string} */ fmt = 'png') => writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: fmt })).data, 'base64'));

if (process.argv.includes('--eval')) { // debugging: --eval "<page expression>" [--url '?still=1&end=1'] prints the value and stops
  console.log(JSON.stringify(await withPage(base + arg('--url', '?still=1&end=1'), { w: 960, h: 540 }, (cdp) => evaluate(cdp, arg('--eval', '1')))));
  server.close(); rmSync(dist, { recursive: true, force: true }); process.exit(0);
}
// 1. measure
const SIZE = { w: 960, h: 540 };
const firsts = [];
for (let i = 0; i < runs; i++) {
  firsts.push(await withPage(`${base}?still=1&coat=tabby&end=1`, SIZE, (cdp) => evaluate(cdp, 'new Promise(r => requestAnimationFrame(() => r({ drawn: window.__catDrawnMs, frame: window.__firstCatFrameMs, nav: performance.getEntriesByType("navigation")[0].responseEnd })))')));
}
console.log('first cat frame (ms from page start; drawn / next frame / html arrived):', JSON.stringify(firsts));
const med = (/** @type {number[]} */ a) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log('median ms: drawn', med(firsts.map((x) => x.drawn)).toFixed(0), 'frame', med(firsts.map((x) => x.frame)).toFixed(0));

// 2. frame sheet: 3 coats x 4 endings; 12 frames of the tabby per ending are too many, so the sheet is 4 rows (endings) x 3 columns (coats at the ending's best moment) plus per-ending strips
const ENDS = [[1, 'wave', [1.9, 2.6, 3.4]], [2, 'bat', [2.0, 2.45, 3.15]], [3, 'nap', [1.9, 3.0, 4.7]], [4, 'fly', [2.0, 2.6, 3.8]]];
const frames = [], coats = [];
for (const [end, name, times] of ENDS) {
  await withPage(`${base}?still=1&coat=tabby&end=${end}`, SIZE, async (cdp) => {
    for (const t of times) { const f = join(outDir, `strip-${name}-${t}.png`); await evaluate(cdp, `window.__shot("t${t}")`); await shot(cdp, f); frames.push(f); }
  });
}
for (const coat of ['cream', 'tabby', 'bw']) {
  await withPage(`${base}?still=1&coat=${coat}&end=2`, SIZE, async (cdp) => { const f = join(outDir, `coat-${coat}.png`); await evaluate(cdp, 'window.__shot("t3.0")'); await shot(cdp, f); coats.push(f); });
}
const tile = (/** @type {string[]} */ list, /** @type {string} */ name, /** @type {string} */ layout) => {
  const txt = join(outDir, `${name}.txt`);
  writeFileSync(txt, list.map((f) => `file '${f}'\nduration 1`).join('\n') + '\n');
  const out = join(here, `${name}.png`);
  const r = spawnSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', txt, '-vf', `scale=480:-1,tile=${layout}`, '-frames:v', '1', out], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr?.toString().slice(-500)}`);
  console.log('sheet', out, `(${list.length} frames)`);
};
tile(frames, 'splash-3d-frames', '3x4'); // rows: wave, bat, nap, fly
tile(coats, 'splash-3d-coats', '3x1'); // the three sample coats

// 3. films (optional): one mp4 per ending, tabby
if (process.argv.includes('--film')) {
  for (const [end, name] of ENDS) {
    const fd = join(outDir, `film-${name}`); rmSync(fd, { recursive: true, force: true }); mkdirSync(fd);
    await withPage(`${base}?still=1&coat=tabby&end=${end}`, SIZE, async (cdp) => {
      for (let n = 1; ; n++) { const o = await evaluate(cdp, 'window.__frame()'); await shot(cdp, join(fd, `f${String(n).padStart(5, '0')}.jpg`), 'jpeg'); if (o.done) break; }
    });
    const mp4 = join(outDir, `splash-3d-${name}.mp4`);
    const ff = spawnSync(FFMPEG, ffmpegArgs(fd, 30, mp4), { stdio: ['ignore', 'ignore', 'pipe'] });
    console.log(ff.status === 0 ? `film ${mp4}` : `ffmpeg failed ${ff.stderr?.toString().slice(-300)}`);
  }
}
server.close(); rmSync(dist, { recursive: true, force: true });
