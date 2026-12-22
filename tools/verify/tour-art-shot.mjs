// Pictures of the World Tour's stop card (?tour=1) from the real game, on a phone (390 x 844) and a desktop (1280 x 800): the whole
// card, and a crop of each stop's postcard. Into tools/verify/tour-art-pics/ (gitignored). It runs its own Vite server and headless
// Chrome and closes both.
//   node tools/verify/tour-art-shot.mjs
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/tour-art-pics');
mkdirSync(OUT, { recursive: true });
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [['phone', 390, 844, true], ['desktop', 1280, 800, false]];

const server = await createServer({ server: { port: 5392, strictPort: false }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const profile = mkdtempSync(join(tmpdir(), 'tour-art-shot-'));
const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,800',
  '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
chrome.on('error', (err) => { console.error(`no Chrome: ${err.message}`); process.exit(2); });
const browser = trackBrowser(chrome, { profile });
let cdp;
try {
  const port = await readPort(profile);
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  cdp = await connect(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  const run = (/** @type {string} */ code) => evaluate(cdp, code);
  const until = async (/** @type {string} */ code, /** @type {string} */ what, ms = 180000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await run(code).catch(() => false)) return;
      await sleep(500);
    }
    throw new Error(`timed out waiting for ${what}`);
  };
  const shotTo = async (/** @type {string} */ name, /** @type {object} [clip] */ clip) => {
    const r = await cdp.send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 2 } } : {}) });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
    console.log('shot', name);
  };

  for (const [name, w, h, mobile] of SIZES) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await cdp.send('Page.navigate', { url: `${base}?tour=1` });
    await until('!!window.__ww && !!document.querySelector(\'[data-dr-sheet="places"]\')', 'the home screen');
    await sleep(2000);
    // the home screen's first cards ("Not now"), then the stop card, opened the way the balloon opens it
    await run('(() => { for (const b of document.querySelectorAll(".nearby-card-later, #confirm-card-no")) b.click(); return true; })()');
    await run('import("/src/tourflag.js").then((m) => { window.__seam = m.tourSeam; return true; })');
    await until('!!(window.__seam && window.__seam.open)', 'the tour balloon seam');
    await run('window.__seam.open(); true');
    await until('!!document.getElementById("tour-atlas")', 'the atlas', 20000);
    await sleep(600);
    await shotTo(`${name}-atlas`);
    await run('window.__seam.close && window.__seam.close(); true');
    // the stop card, with every stop on it (the balloon itself opens the atlas)
    await run('Promise.all([import("/src/tour/ui.js"), import("/src/tour/stops.js"), import("/src/tour/words.js")]).then(([u, s, w]) => { u.openCard({ doc: document, words: w.tourWords("off"), stops: s.STOPS, onPick: () => {} }); return true; })');
    await until('!!document.getElementById("tour-card")', 'the stop card', 20000);
    await sleep(600);
    await shotTo(`${name}-card`);
    const ids = JSON.parse(await run('JSON.stringify([...document.querySelectorAll("[data-tour-stop]")].map((b) => b.getAttribute("data-tour-stop")))'));
    const boxes = [];
    for (const id of ids) {
      // the card scrolls: bring each picture into view, then take its box
      const b = JSON.parse(await run(`(() => { const s = document.querySelector('[data-tour-stop="${id}"] svg'); s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return JSON.stringify({ id: "${id}", x: r.left, y: r.top, width: r.width, height: r.height }); })()`));
      await sleep(150);
      boxes.push(b);
      await shotTo(`${name}-stop-${id}`, { x: b.x, y: b.y, width: b.width, height: b.height, scale: 2 });
    }
    console.log(name, JSON.stringify(boxes.map((b) => [b.id, Math.round(b.width), Math.round(b.height)])));
    await run('window.__seam.close && window.__seam.close(); true');
  }
} finally {
  cdp?.close?.();
  await browser.close?.();
  await server.close();
}
process.exit(0);
