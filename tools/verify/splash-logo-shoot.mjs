// Pictures and short films of the two loading screens (not committed: tools/verify pictures are gitignored). Serves a built dist/, opens the
// real page in the repo's headless Chrome with the style (Drawn or 3D) and the ending set in ww.splash, steps the show by hand and shoots it.
//   npm run build && node tools/verify/splash-logo-shoot.mjs --out tools/verify/splash-logo-pics [--dist dist] [--styles flat,3d]
//     [--sizes phone,ipad,desktop] [--endings 1,2,3,4] [--at 0.8,1.6,2.4,3.0,3.4,3.9] [--film 12] [--reduced] [--coat tabby|dark|cream] [--tag after]
// The drawn show is CSS animation: it is paused and set to each moment. The 3-D show runs on a fake clock (rAF and performance.now) that this
// script advances, so a frame is exactly the moment asked for however slow the software GL is.
import http from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { connect, evaluate, readPort, DEFAULT_CHROME, FFMPEG } from '../../scripts/record-page.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const outDir = resolve(arg('--out', 'tools/verify/splash-logo-pics'));
const dist = resolve(arg('--dist', 'dist'));
const styles = arg('--styles', 'flat,3d').split(',');
const SIZES = { phone: { w: 390, h: 844 }, ipad: { w: 1024, h: 768 }, desktop: { w: 1440, h: 810 } };
const sizes = arg('--sizes', 'phone,ipad,desktop').split(',');
const endings = arg('--endings', '1,2,3,4').split(',').map(Number);
const ats = arg('--at', '0.8,1.6,2.4,3.0,3.4,3.9').split(',').map(Number);
const film = Number(arg('--film', '0'));
const reduced = process.argv.includes('--reduced');
const tag = arg('--tag', 'after');
const COATS = {
  tabby: { base: '#e8923c', belly: '#f8e8cf', stripe: '#b35a18', pattern: 'stripes', eye: '#4e9440' },
  dark: { base: '#2e2a2a', belly: '#3a3535', stripe: '#1c1a1a', pattern: 'solid', eye: '#d8b830' },
  cream: { base: '#f1e0c2', belly: '#f8f1de', stripe: '#d8bd8f', pattern: 'stripes', eye: '#2c3e2c' },
};
const coat = COATS[arg('--coat', 'tabby')];
mkdirSync(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = join(dist, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname).replace(/^\/whisker-walk\//, '/'));
  try {
    let b;
    try { b = readFileSync(p); } catch { p = join(dist, 'index.html'); b = readFileSync(p); }
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }); res.end(b);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r()));
const base = `http://127.0.0.1:${server.address().port}/whisker-walk/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// a clock the script drives: the 3-D show reads performance.now and requestAnimationFrame, so stepping it is stepping the show
const FAKE_CLOCK = `(() => { window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message))); window.addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason && e.reason.stack || e.reason))); const ce = console.error; console.error = (...a) => { window.__errs.push(a.join(' ').slice(0, 300)); ce(...a); }; const cw = console.warn; console.warn = (...a) => { window.__errs.push('W ' + a.join(' ').slice(0, 300)); cw(...a); };
  let now = 0; let cbs = []; const rt = window.setTimeout;
  window.setTimeout = (f, ms, ...r) => rt(f, ms === 12000 || ms === 4000 || ms === 1000 || ms === 1500 ? 600000 : ms, ...r); // the page's 12 s cap and the drawn show's own 4 s (1 s reduced) end: the show waits for the pictures
  if (!new URLSearchParams(location.search).has('fake')) return;
  performance.now = () => now; window.requestAnimationFrame = (cb) => { cbs.push(cb); return cbs.length; }; window.cancelAnimationFrame = () => {};
  window.__step = (ms) => { now += ms; const run = cbs; cbs = []; run.forEach((cb) => cb(now)); return now; }; })();`;

async function withPage(record, size, fake, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'splashlogo-chrome-'));
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 600 });
    if (reduced) await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: FAKE_CLOCK });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('ww.splash', ${JSON.stringify(JSON.stringify(record))}); } catch (e) {}` });
    await cdp.send('Page.navigate', { url: base + (fake ? '?fake=1' : '') });
    return await fn(cdp);
  } finally { cdp?.close(); chrome.kill('SIGKILL'); await sleep(200); rmSync(profile, { recursive: true, force: true }); }
}
async function waitFor(cdp, expr, what) { for (let i = 0; i < 150; i++) { if (await evaluate(cdp, expr)) return; await sleep(200); } throw new Error('never: ' + what + ' ' + (await evaluate(cdp, "JSON.stringify({ rs: document.readyState, cls: document.getElementById('splash')?.className, canvas: !!document.querySelector('#splash canvas'), ls: localStorage.getItem('ww.splash'), de: document.getElementById('splash-stage')?.getAttribute('data-e'), step: typeof window.__step, errs: window.__errs })"))); }
const png = async (cdp, file, jpeg) => writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', jpeg ? { format: 'jpeg', quality: 85 } : { format: 'png' })).data, 'base64'));

for (const style of styles) for (const sizeName of sizes) for (const ending of endings) {
  const name = `${tag}-${style}-${sizeName}-e${ending}${reduced ? '-reduced' : ''}`;
  const size = SIZES[sizeName];
  const record = { next: ending, style, coat };
  await withPage(record, size, style === '3d', async (cdp) => {
    // drive: the drawn show is paused and moved; the 3-D one is stepped on the fake clock
    let seek;
    if (style === 'flat') {
      await waitFor(cdp, reduced ? `!!document.getElementById('splash-stage')?.classList.contains('rm')` : `!!document.getElementById('splash-stage')?.hasAttribute('data-e')`, 'flat show');
      seek = async (t) => { await evaluate(cdp, `document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ${Math.round(t * 1000)}; })`); await sleep(40); };
    } else {
      await waitFor(cdp, `!!document.querySelector('#splash canvas')`, '3d show');
      let at = 0;
      seek = async (t) => { // the show starts at its first frame: step on from where the clock is to t
        const ms = Math.max(0, Math.round(t * 1000) - at);
        for (let done = 0; done < ms; done += 40) { await evaluate(cdp, `window.__step(${Math.min(40, ms - done)})`); }
        at += ms; await sleep(60);
      };
    }
    if (film) {
      const dir = join(outDir, `${name}-frames`); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir);
      const n = Math.round(4.2 * film);
      for (let i = 0; i < n; i++) { await seek(i / film); await png(cdp, join(dir, `f${String(i + 1).padStart(4, '0')}.jpg`), true); }
      spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', String(film), '-i', join(dir, 'f%04d.jpg'), '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', join(outDir, `${name}.mp4`)]);
      rmSync(dir, { recursive: true, force: true });
      console.log('film', name);
    } else {
      for (const t of reduced ? [0.5] : ats) { await seek(t); await png(cdp, join(outDir, `${name}-t${t}.png`)); }
      console.log('stills', name);
    }
  });
}
server.close();
