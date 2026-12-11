// Builds the 3-D loading-screen dev page like a production bundle (Vite, minified, tmp dir), serves it, and with the repo's headless Chrome
//   1. measures: page start -> cat built and first frame drawn, median of N cold runs (a new profile each time), and what the page's bundle weighs
//   2. writes frame sheets (4 endings x 4 moments) for three coats, and (with --film) a 30 fps film per ending
//   node tools/verify/splash-3d-shoot.mjs [--runs 7] [--film] [--out tools/verify/splash-3d-pics] [--skip-measure]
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
const runs = Number(arg('--runs', '7'));
const outDir = resolve(arg('--out', join(here, 'splash-3d-pics')));
mkdirSync(outDir, { recursive: true });

const dist = mkdtempSync(join(tmpdir(), 'splash3d-'));
await build({ root: here, base: './', logLevel: 'warn', build: { outDir: dist, emptyOutDir: true, rollupOptions: { input: join(here, 'splash-3d-page.html') } } });
const files = [];
const walk = (/** @type {string} */ d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk(dist);
const sizes = files.map((f) => ({ f: f.slice(dist.length + 1), raw: statSync(f).size, gz: gzipSync(readFileSync(f)).length }));
console.log('page bundle:', JSON.stringify(sizes), 'total raw kB', (sizes.reduce((n, s) => n + s.raw, 0) / 1000).toFixed(1), 'gzip kB', (sizes.reduce((n, s) => n + s.gz, 0) / 1000).toFixed(1));

// what the splash's own code would add to the start-up chunk: the two modules, minified, with everything they import left out
// (three, the cat and the cat builder are already in the start-up chunk)
{
  const own = mkdtempSync(join(tmpdir(), 'splash3d-own-'));
  await build({ root: here, logLevel: 'silent', build: { outDir: own, emptyOutDir: true, minify: true, lib: { entry: join(here, '../../src/splash/splash3d.js'), formats: ['es'], fileName: 'own' }, rollupOptions: { external: (/** @type {string} */ id) => id === 'three' || /\/(cat|customcats)/.test(id) } } });
  const own1 = readdirSync(own).map((f) => readFileSync(join(own, f)));
  console.log('splash modules alone (imports left out): raw kB', (own1.reduce((n, b) => n + b.length, 0) / 1000).toFixed(2), 'gzip kB', (own1.reduce((n, b) => n + gzipSync(b).length, 0) / 1000).toFixed(2));
  rmSync(own, { recursive: true, force: true });
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = join(dist, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r(undefined)));
const base = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/splash-3d-page.html`;

async function withPage(/** @type {string} */ url, /** @type {{ w: number, h: number }} */ size, /** @type {(cdp: any) => Promise<any>} */ fn) {
  const profile = mkdtempSync(join(tmpdir(), 'splash3d-chrome-')); // a new profile each time: a cold cache
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: Number(arg('--zoom', '1')), mobile: false });
    for (let i = 0; !(await evaluate(cdp, 'window.__ready === true')); i++) { if (i > 300) throw new Error('never ready'); await new Promise((r) => setTimeout(r, 100)); }
    return await fn(cdp);
  } finally { cdp?.close(); chrome.kill('SIGKILL'); await new Promise((r) => setTimeout(r, 200)); rmSync(profile, { recursive: true, force: true }); }
}
const [SW, SH] = arg('--size', '960x540').split('x').map(Number); // desktop 960x540, iPhone 390x844, iPad 820x1180
const TAG = arg('--tag', ''); // names the files and sheets of one size: 'iphone', 'ipad'
const CLIP = process.argv.includes('--clip') ? arg('--clip', '').split(',').map(Number) : null; // x,y,w,h as fractions of the page: a close-up
const ZOOM = Number(arg('--zoom', '1')); // device pixels per css pixel
const shot = async (/** @type {any} */ cdp, /** @type {string} */ file, /** @type {string} */ fmt = 'png') => {
  const o = { format: fmt, ...(CLIP && { clip: { x: CLIP[0] * SW, y: CLIP[1] * SH, width: CLIP[2] * SW, height: CLIP[3] * SH, scale: 1 } }) };
  writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', o)).data, 'base64'));
};

if (process.argv.includes('--eval')) { // debugging: --eval "<page expression>" [--url '?still=1&end=1'] prints the value and stops
  console.log(JSON.stringify(await withPage(base + arg('--url', '?still=1&end=1'), { w: 960, h: 540 }, (cdp) => evaluate(cdp, arg('--eval', '1')))));
  server.close(); rmSync(dist, { recursive: true, force: true }); process.exit(0);
}
const SIZE = { w: SW, h: SH };
const med = (/** @type {number[]} */ a) => [...a].sort((x, y) => x - y)[a.length >> 1];
if (!process.argv.includes('--skip-measure')) {
  const firsts = [];
  for (let i = 0; i < runs; i++) {
    firsts.push(await withPage(`${base}?still=1&coat=tabby&end=1`, SIZE, (cdp) => evaluate(cdp, 'new Promise(r => requestAnimationFrame(() => r({ built: window.__catBuiltMs, nextFrame: window.__catFrameAfterMs, htmlArrived: performance.getEntriesByType("navigation")[0].responseEnd, scriptEnd: performance.now() })))')));
  }
  console.log('cold runs (ms: cat built + frame 0 drawn since the page script began / next frame / html arrived):', JSON.stringify(firsts));
  console.log(`median of ${runs}: built`, med(firsts.map((x) => x.built)).toFixed(0), 'ms; next frame', med(firsts.map((x) => x.nextFrame)).toFixed(0), 'ms; page-script start at', med(firsts.map((x) => x.htmlArrived)).toFixed(0), 'ms');
}

// frame sheets: per coat 4 endings (rows) x 4 moments
const ALL_MOMENTS = [[1, 'wave', [0.6, 1.8, 2.7, 3.7]], [2, 'bat', [1.5, 2.0, 2.4, 3.6]], [3, 'nap', [1.4, 2.6, 3.3, 3.9]], [4, 'fly', [1.7, 2.35, 3.1, 3.9]]];
// --end N --times a,b,c,d : only that ending, at those moments (to look closely at one motion)
const MOMENTS = process.argv.includes('--end') ? ALL_MOMENTS.filter((m) => m[0] === Number(arg('--end', '1'))).map((m) => [m[0], m[1], arg('--times', '').split(',').map(Number)]) : ALL_MOMENTS;
const tile = (/** @type {string[]} */ list, /** @type {string} */ name, /** @type {string} */ layout, /** @type {number} */ w = 480) => {
  const txt = join(outDir, `${name}.txt`);
  writeFileSync(txt, list.map((f) => `file '${f}'\nduration 1`).join('\n') + '\n');
  const out = join(outDir, `${name}.png`);
  const r = spawnSync(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', txt, '-vf', `scale=${w}:-1,tile=${layout}`, '-frames:v', '1', out], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr?.toString().slice(-500)}`);
  rmSync(txt);
  console.log('sheet', out, `(${list.length} frames)`);
};
const only = arg('--coats', 'tabby,cream,bw').split(',');
for (const coat of only) {
  const frames = [];
  for (const [end, name, times] of MOMENTS) {
    await withPage(`${base}?still=1&coat=${coat}&end=${end}`, SIZE, async (cdp) => {
      for (const t of times) { const f = join(outDir, `${coat}${TAG ? '-' + TAG : ''}-${name}-${t}.png`); await evaluate(cdp, `window.__shot("t${t}")`); await shot(cdp, f); frames.push(f); }
    });
  }
  tile(frames, `splash-3d-sheet-${coat}${TAG ? '-' + TAG : ''}${process.argv.includes('--end') ? `-end${arg('--end', '')}` : ''}`, `4x${Math.ceil(frames.length / 4)}`);
}

// films: one mp4 per ending, tabby (and --film-coat to choose)
if (process.argv.includes('--film')) {
  const coat = arg('--film-coat', 'tabby');
  for (const [end, name] of MOMENTS) {
    const fd = join(outDir, `film-${name}${TAG ? '-' + TAG : ''}`); rmSync(fd, { recursive: true, force: true }); mkdirSync(fd);
    await withPage(`${base}?still=1&coat=${coat}&end=${end}`, SIZE, async (cdp) => {
      for (let n = 1; ; n++) { const o = await evaluate(cdp, 'window.__frame()'); await shot(cdp, join(fd, `f${String(n).padStart(5, '0')}.jpg`), 'jpeg'); if (o.done) break; }
    });
    const mp4 = join(outDir, `splash-3d-${name}${TAG ? '-' + TAG : ''}.mp4`);
    const ff = spawnSync(FFMPEG, ffmpegArgs(fd, 30, mp4), { stdio: ['ignore', 'ignore', 'pipe'] });
    console.log(ff.status === 0 ? `film ${mp4}` : `ffmpeg failed ${ff.stderr?.toString().slice(-300)}`);
    rmSync(fd, { recursive: true, force: true });
  }
}
server.close(); rmSync(dist, { recursive: true, force: true });
