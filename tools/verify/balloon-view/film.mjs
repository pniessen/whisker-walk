#!/usr/bin/env node
// Frame strips of a whole World Tour trip with the balloon view (?balloonview=2: the view, never handed to the drawing for being
// slow, which a machine with no graphics chip is), in the real game in headless Chrome: out to a stop (lift-off, the drift, the
// cloud, the landing), the cat stepped out, and home again. One contact sheet per size. Its own dev server, stopped at the end.
//   node tools/verify/balloon-view/film.mjs [round] [sizes: 1280x800,390x844] [stop]
// Pictures go to tools/verify/balloon-view/<round>/ (gitignored). Headless shell only.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../../scripts/record-page.mjs';
import { trackBrowser } from '../../../scripts/browserclose.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const round = process.argv[2] ?? 'r1';
const SIZES = (process.argv[3] ?? '1280x800,390x844').split(',').map((s) => s.split('x').map(Number));
const STOP = process.argv[4] ?? 'terraces';
/** A spot by each stop's basket (src/tour/stops.js: the balloon, two steps toward where she steps out). @type {Record<string, number[]>} */
const STOP_SPOT = { terraces: [0, 21.8], greatwall: [-38, 14.8], silverleaf: [8, 35.3], castlehill: [-7, 35.8], clockbend: [-8, 12.6], polder: [50, 39.8], paris: [0, 27.8], canallock: [-52, 24.8] };
const OUT = resolve(ROOT, 'tools/verify/balloon-view', round);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
// the moments to keep: out (lift-off to landing) and home, by the trip's own clock
const OUT_AT = [0.3, 2, 3.8, 6, 9, 12, 15, 17, 18.6, 'land:0.05', 'land:0.25', 'land:0.45', 'land:0.7', 'land:0.95'];
const HOME_AT = [0.3, 1.5, 2.7, 3.6, 4.6, 6, 8, 9.6, 10.5];

const SEED = `(async () => {
  const { createProgression, CATALOG } = await import('/src/progression.js');
  const m = new Map();
  const s = JSON.parse(JSON.stringify(createProgression({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }).state));
  const ids = Object.keys(CATALOG.areas);
  Object.assign(s, { points: 300, lifetimePoints: 2400, visits: 40, area: 'fair' });
  s.unlocked.areas = ids.filter((_, i) => i % 4 !== 3).concat(['neighborhood', 'park', 'fair', 'farm', 'hollow']);
  for (const a of s.unlocked.areas) s.walks[a] = 3;
  s.clanPick = { mine: 'moor', partner: null, partnerId: null };
  localStorage.clear();
  localStorage.setItem('whisker-walk-save', JSON.stringify(s));
})()`;

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = /** @type {string} */ (server.resolvedUrls?.local[0]);
const profile = mkdtempSync(join(tmpdir(), 'balloon-view-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const browser = trackBrowser(chrome, { profile });
try {
  const port = await readPort(profile);
  for (const [w, h] of SIZES) {
    const tag = `${w}x${h}`, touch = w < h;
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__ptClock = null;' });
    const ev = (/** @type {string} */ x) => evaluate(cdp, x);
    const until = async (/** @type {string} */ x, ms = 120000) => { const end = Date.now() + ms; while (!(await ev(x).catch(() => false))) { if (Date.now() > end) throw new Error(`${tag}: waited for ${x}`); await sleep(150); } };
    const HOME = "!!document.querySelector('#btn-start') && (!document.getElementById('splash') || getComputedStyle(document.getElementById('splash')).display === 'none' || document.getElementById('splash').classList.contains('hide'))";
    const url = `${base}?balloonview=2&playtest=1`; // (the play-test seam, src/playtestseam.js: to set her down by the basket for the way home)
    await cdp.send('Page.navigate', { url });
    await until(HOME);
    await ev(SEED);
    await cdp.send('Page.reload');
    await sleep(800);
    await until(HOME);
    await sleep(2500);
    await ev(`document.querySelectorAll('.visit-cel, [class*=confetti], .visit-welcome').forEach((e) => e.remove())`);
    /** @type {string[]} */ const files = [];
    const shot = async (/** @type {string} */ name) => {
      const s = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
      const f = join(OUT, `${tag}-${name}.jpg`);
      writeFileSync(f, Buffer.from(s.data, 'base64'));
      files.push(f);
      console.log(`${tag} ${name}`);
    };
    const clock = async () => JSON.parse(await ev(`JSON.stringify((() => { const f = document.querySelector('[data-balloon-view]'); return f ? { phase: f.dataset.phase ?? '', t: Number(f.dataset.t ?? 0) } : null; })())`));
    /** Shoot each moment as the trip's clock passes it ('land:k': k of the landing, by the clock since the landing began). */
    const film = async (/** @type {(string | number)[]} */ at, /** @type {string} */ part) => {
      let landT = -1, i = 0;
      const end = Date.now() + 240000;
      while (i < at.length && Date.now() < end) {
        const c = await clock();
        if (!c) break;
        if (c.phase === 'land' && landT < 0) landT = c.t;
        const want = at[i];
        const hit = typeof want === 'number' ? c.t >= want : c.phase === 'land' && c.t - landT >= Number(want.slice(5)) * 6;
        if (hit) { await shot(`${part}-${String(files.length).padStart(2, '0')}-${c.phase}-${c.t.toFixed(1)}`); i++; } else await sleep(40);
      }
    };
    await until(`import('/src/tourflag.js').then((m) => typeof m.tourSeam.open === 'function')`); // (the tour installs itself lazily)
    await ev(`import('/src/tourflag.js').then((m) => m.tourSeam.open())`);
    await until(`!!document.querySelector('[data-tour-stop="${STOP}"]')`);
    await ev(`document.querySelector('[data-tour-stop="${STOP}"]').click()`);
    await until(`!!document.querySelector('[data-balloon-view]')`, 60000);
    await film(OUT_AT, 'out');
    await until(`!document.querySelector('[data-balloon-view]')`, 120000);
    await sleep(1500);
    await shot('out-zz-down');
    // the way home: start the walk (the Ready card on a desktop), set her down by the basket, then the button by the basket
    if (!touch) await ev(`document.querySelector('#overlay button')?.click()`);
    await ev(`window.__ptGame?.engage()`);
    await sleep(800);
    await ev(`window.__ptGame?.place(${JSON.stringify(STOP_SPOT[STOP] ?? [0, 21])}[0], ${JSON.stringify(STOP_SPOT[STOP] ?? [0, 21])}[1])`);
    await until(`(() => { const b = document.getElementById('tour-home'); return !!b && b.style.display === 'block'; })()`, 20000).catch(() => console.log(`${tag}: the way home was not offered`));
    await shot('home-00-by-basket');
    await ev(`document.getElementById('tour-home')?.click()`);
    await until(`!!document.querySelector('[data-balloon-view]')`, 30000).catch(() => console.log(`${tag}: no view home (the button was not offered)`));
    await film(HOME_AT, 'home');
    await until(`!document.querySelector('[data-balloon-view]')`, 60000).catch(() => {});
    await sleep(1200);
    await shot('home-zz-home');
    // the strip: every frame in order, small, on one sheet (drawn by the same headless Chrome: sheet.html)
    const cols = touch ? 8 : 5, cw = touch ? 240 : 384, chh = Math.round((cw * h) / w), rows = Math.ceil(files.length / cols);
    const names = files.map((f) => f.slice(OUT.length + 1));
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: cols * (cw + 4), height: rows * (chh + 4), deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${base}tools/verify/balloon-view/sheet.html?dir=${encodeURIComponent(round)}&w=${cw}&h=${chh}&cols=${cols}&files=${encodeURIComponent(names.join(','))}` });
    await until('window.__ready === true', 60000);
    const sheet = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 84 });
    writeFileSync(join(OUT, `contact-${tag}.jpg`), Buffer.from(sheet.data, 'base64'));
    console.log(`sheet ${join(OUT, `contact-${tag}.jpg`)}`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
