// Pictures for the loading-screen chooser (not committed: tools/verify pictures are gitignored). Serves the built dist/, opens the
// real page in the repo's headless Chrome with the choice set in ww.splash, and shoots (a) a frame of the show, (b) the Settings row.
//   npm run build && node tools/verify/splash-wire-shoot.mjs [--out tools/verify/splash-wire-pics] [--probe] [--at 2400]
import http from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { connect, evaluate, readPort, DEFAULT_CHROME } from '../../scripts/record-page.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const outDir = resolve(arg('--out', join(here, 'splash-wire-pics')));
mkdirSync(outDir, { recursive: true });
const dist = resolve(here, '../../dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = join(dist, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname).replace(/^\/whisker-walk\//, '/')); // the build's base is /whisker-walk/
  try {
    let b;
    try { b = readFileSync(p); } catch { p = join(dist, 'index.html'); b = readFileSync(p); }
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }); res.end(b);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r()));
const base = `http://127.0.0.1:${server.address().port}/whisker-walk/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withPage(query, record, size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'splashwire-chrome-'));
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: "(() => { const t = window.setTimeout; window.setTimeout = (f, ms, ...r) => t(f, ms === 12000 ? 600000 : ms, ...r); })();" });
    if (record) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('ww.splash', ${JSON.stringify(JSON.stringify(record))}); } catch (e) {}` });
    if (process.argv.includes('--trace')) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { let f; Object.defineProperty(window, '__splashHide', { get() { return f && (() => { console.error('HIDE called', document.readyState, !!document.getElementById('splash-stage'), document.getElementById('splash').className, new Error().stack); f(); }); }, set(v) { f = v; } }); })();` });
    if (process.argv.includes('--trace')) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const a = DOMTokenList.prototype.add; DOMTokenList.prototype.add = function (...c) { if (c.includes('hide') || c.includes('flat')) console.error('CLASS', c.join(), Math.round(performance.now()), new Error().stack.split('\\n').slice(1, 6).join(' | ')); return a.apply(this, c); }; })();` });
    await cdp.send('Page.navigate', { url: base + query });
    return await fn(cdp);
  } finally { cdp?.close(); chrome.kill('SIGKILL'); await sleep(200); rmSync(profile, { recursive: true, force: true }); }
}
const shot = async (cdp, file) => { writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); console.log('wrote', file); };
const COAT = { base: '#e8923c', belly: '#f8e8cf', stripe: '#b35a18', pattern: 'stripes', eye: '#4e9440' };
const SIZE = { w: 960, h: 540 };

if (process.argv.includes('--probe')) {
  await withPage('', null, SIZE, async (cdp) => { await sleep(6000); console.log(await evaluate(cdp, `JSON.stringify([...document.querySelectorAll('button')].map(b => [b.id, b.className, b.textContent.trim().slice(0, 30)]).slice(0, 40))`)); });
  server.close(); process.exit(0);
}
if (process.argv.includes('--trace')) { // what the splash is doing, each 300 ms, for the chosen style
  await withPage('', { next: 1, style: arg('--style', '3d'), coat: COAT }, SIZE, async (cdp) => {
    for (let i = 0; i < 20; i++) { console.log(i * 300, await evaluate(cdp, `JSON.stringify({ ls: localStorage.getItem('ww.splash'), cls: document.getElementById('splash')?.className, canvas: !!document.querySelector('#splash canvas'), done: !!window.__splashDone, hide: typeof window.__splashHide, ready: document.readyState })`)); await sleep(300); }
  });
  server.close(); process.exit(0);
}
if (process.argv.includes('--settings')) { // the Settings row: Menu, then Settings, with the stored choice shown
  const tag = arg('--tag', 'now'); // e.g. --tag before / after
  for (const [style, size] of [null, 'flat', '3d'].flatMap((s) => [{ w: 390, h: 844 }, { w: 1280, h: 800 }].map((z) => /** @type {const} */ ([s, z])))) {
    await withPage('', style && { next: 1, style, coat: COAT }, size, async (cdp) => {
      const waitFor = async (expr) => { for (let i = 0; i < 600; i++) { if (await evaluate(cdp, expr)) return true; await sleep(250); } return false; };
      await waitFor(`!!document.querySelector('.hb-menu-btn, #btn-menu, button')`);
      await waitFor(`[...document.querySelectorAll('button')].some((b) => /Menu/.test(b.textContent))`);
      await evaluate(cdp, `[...document.querySelectorAll('button')].find((b) => /Menu/.test(b.textContent)).click()`);
      await sleep(800);
      console.log(await evaluate(cdp, `JSON.stringify([...document.querySelectorAll('[data-dr-sheet], [data-menu], [data-sheet]')].map((b) => [b.dataset.drSheet, b.dataset.menu, b.dataset.sheet, b.textContent.trim().slice(0, 20)]))`));
      await evaluate(cdp, `(document.querySelector('[data-dr-sheet="settings"], [data-menu="settings"], [data-sheet="settings"]') || [...document.querySelectorAll('button')].find((b) => /Settings/.test(b.textContent))).click()`);
      await waitFor(`!!document.getElementById('set-splash')`);
      await evaluate(cdp, `document.getElementById('set-splash').scrollIntoView({ block: 'center' })`);
      await sleep(600);
      console.log(style, await evaluate(cdp, `document.getElementById('set-splash')?.value`));
      await shot(cdp, join(outDir, `settings-row-${tag}-${style ?? 'unchosen'}-${size.w}x${size.h}.png`));
    });
  }
  server.close(); process.exit(0);
}
// the show, from the real page: Drawn and 3D, each chosen in the stored record (no ?splash= switch). A headless page under software GL
// boots slowly, so the 12 s page fallback is stretched, we wait until the show has really started, and then take the moment: the drawn
// version is paused at --at ms (its animations are CSS), the 3-D one is shot --at ms after its canvas appears (it runs on the real clock).
async function waitFor(cdp, expr, what) { for (let i = 0; i < 600; i++) { if (await evaluate(cdp, expr)) return; await sleep(200); } throw new Error('never: ' + what); }
for (const [style, ending] of [['flat', 1], ['3d', 1], ['flat', 2], ['3d', 2]]) {
  await withPage('', { next: ending, style, coat: COAT }, SIZE, async (cdp) => {
    const at = Number(arg('--at', '2600'));
    if (style === 'flat') {
      await waitFor(cdp, `!!document.getElementById('splash-stage')?.hasAttribute('data-e')`, 'flat show');
      await evaluate(cdp, `document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ${at}; })`);
    } else {
      await waitFor(cdp, `!!document.querySelector('#splash canvas')`, '3d show');
      await sleep(at);
    }
    console.log(style, ending, await evaluate(cdp, `JSON.stringify({ flat: document.getElementById('splash')?.classList.contains('flat'), canvas: !!document.querySelector('#splash canvas'), hidden: !!window.__splashDone, saved: JSON.parse(localStorage.getItem('ww.splash')).style })`));
    await shot(cdp, join(outDir, `show-${style}-end${ending}.png`));
  });
}
// today's splash: nothing chosen
await withPage('', null, SIZE, async (cdp) => { await sleep(500); await shot(cdp, join(outDir, 'show-default-unchosen.png')); });
server.close();
