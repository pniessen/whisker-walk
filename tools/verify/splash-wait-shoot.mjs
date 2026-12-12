// Pictures for "the old logo stays until the new screen is ready to draw" (not committed: tools/verify pictures are gitignored).
// Serves a built dist/ (the page the game ships), delays the loading screen's own code chunks (flat-*.js and show-*.js) so the
// wait is visible, and shoots (1) the moment while that code is still loading and (2) the drawn show itself, for ?splash=flat.
//   node tools/verify/splash-wait-shoot.mjs --dist /tmp/dist-before --tag before [--delay 4000] [--out tools/verify/splash-wait-pics]
import http from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { connect, evaluate, readPort, DEFAULT_CHROME } from '../../scripts/record-page.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const dist = resolve(arg('--dist', resolve(here, '../../dist')));
const tag = arg('--tag', 'after');
const delay = Number(arg('--delay', '4000'));
const outDir = resolve(arg('--out', join(here, 'splash-wait-pics')));
mkdirSync(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// the loading screen's code: the renderer chunk and the shared core; these are the ones a slow network would hold back
const SLOW = /\/assets\/(flat|show)-[^/]+\.js$/;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname).replace(/^\/whisker-walk\//, '/');
  let p = join(dist, url);
  const send = () => {
    try {
      let b;
      try { b = readFileSync(p); } catch { p = join(dist, 'index.html'); b = readFileSync(p); }
      res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }); res.end(b);
    } catch { res.writeHead(404); res.end(); }
  };
  if (SLOW.test(url)) setTimeout(send, delay); else send();
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r()));
const base = `http://127.0.0.1:${server.address().port}/whisker-walk/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withPage(query, size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'splashwait-chrome-'));
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let cdp;
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    // the page's 12 s fallback is stretched, as in splash-wire-shoot.mjs: a headless page under software GL boots slowly
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: "(() => { const t = window.setTimeout; window.setTimeout = (f, ms, ...r) => t(f, ms === 12000 ? 600000 : ms, ...r); })();" });
    await cdp.send('Page.navigate', { url: base + query });
    return await fn(cdp);
  } finally { cdp?.close(); chrome.kill('SIGKILL'); await sleep(200); rmSync(profile, { recursive: true, force: true }); }
}
const shot = async (cdp, file) => { writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); console.log('wrote', file); };
async function waitFor(cdp, expr, what, tries = 600) { for (let i = 0; i < tries; i++) { if (await evaluate(cdp, expr)) return; await sleep(100); } throw new Error('never: ' + what); }

const SIZES = [{ w: 390, h: 844 }, { w: 1280, h: 800 }];
for (const size of SIZES) {
  const name = `${size.w}x${size.h}`;
  await withPage('?splash=flat', size, async (cdp) => {
    // (1) the wait: the old logo is still on screen while the loading screen's code is in flight
    await waitFor(cdp, `typeof window.__splashHide === 'function'`, 'the show was asked for');
    await sleep(Math.min(1500, delay - 800)); // boot.js has run by now; its code chunks are still in flight
    console.log(tag, name, 'waiting', await evaluate(cdp, `JSON.stringify({ cls: document.getElementById('splash')?.className, stage: getComputedStyle(document.getElementById('splash-stage')).display, logo: getComputedStyle(document.querySelector('.splash-inner')).visibility })`));
    await shot(cdp, join(outDir, `wait-${tag}-${name}.png`));
    // (2) the show: once the code has arrived, the drawn cat walks in (paused at 2.6 s for a still)
    await waitFor(cdp, `!!document.getElementById('splash-stage')?.hasAttribute('data-e')`, 'flat show', 900);
    await evaluate(cdp, `document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 2600; })`);
    console.log(tag, name, 'show', await evaluate(cdp, `JSON.stringify({ cls: document.getElementById('splash')?.className })`));
    await shot(cdp, join(outDir, `show-${tag}-${name}.png`));
  });
}
server.close();
