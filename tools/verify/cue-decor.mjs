// Photographs tools/verify/cue-decor.html, before (flag off) and after (?cues=1), wide and phone, into tools/verify/cues-decor-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --config tools/verify/story-clarity.vite.config.mjs --port 5271 --strictPort      (first)
//   node tools/verify/cue-decor.mjs [--base http://localhost:5271] [--only moon,fair] [--size wide,phone] [--sheets-only]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5271');
const OUT = resolve('tools/verify/cues-decor-pics');
const AT = arg('--only', 'moon,greenhouse,reef,crystal,fair').split(',');
const SIZES = { wide: { w: 1280, h: 800 }, phone: { w: 390, h: 844 } };
const WANT = arg('--size', 'wide,phone').split(',');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timed out: ${what}`)), ms); })]).finally(() => clearTimeout(t)); };

async function withChrome(url, size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'cue-decor-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
    '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url });
    return await fn(cdp);
  } finally {
    cdp?.close();
    await browser.close();
  }
}
const png = async (cdp, file, size) => writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 } })).data, 'base64'));
const file = (at, size, when) => join(OUT, `${at}-${size}-${when}.png`);

async function capture(at, sizeName, when) {
  const size = SIZES[sizeName];
  const url = `${BASE}/tools/verify/cue-decor.html?at=${at}${when === 'after' ? '&cues=1' : ''}`;
  try {
    await withChrome(url, size, async (cdp) => {
      const end = Date.now() + 150e3;
      while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) {
        if (Date.now() > end) throw new Error(`never ready: ${await evaluate(cdp, 'document.title').catch(() => '?')}`);
        await sleep(300);
      }
      await within(evaluate(cdp, `window.__shot(${JSON.stringify(at)})`), 200e3, 'the picture');
      await png(cdp, file(at, sizeName, when), size);
      console.log('ok  ', at, sizeName, when, await evaluate(cdp, 'document.title'));
    });
  } catch (err) { console.log('FAIL', at, sizeName, when, String(err.message ?? err).slice(0, 400)); }
}

// one contact sheet a size: a row a place, before on the left and after on the right
async function sheet(sizeName) {
  const size = SIZES[sizeName], cell = sizeName === 'wide' ? 640 : 300;
  const rows = AT.filter((at) => existsSync(file(at, sizeName, 'before')) && existsSync(file(at, sizeName, 'after')));
  if (!rows.length) return;
  const h = Math.round((cell * size.h) / size.w);
  const page = join(OUT, `sheet-${sizeName}.html`);
  writeFileSync(page, `<body style="margin:0;background:#222;color:#fff;font:16px sans-serif">${rows.map((at) => `<div style="height:22px">${at}: flag off (left), ?cues=1 (right)</div><div style="display:flex;gap:6px;height:${h}px">${['before', 'after'].map((w) => `<img src="${pathToFileURL(file(at, sizeName, w))}" width="${cell}">`).join('')}</div>`).join('')}</body>`);
  const total = { w: cell * 2 + 6, h: rows.length * (h + 22) };
  await withChrome(pathToFileURL(page).href, total, async (cdp) => { await sleep(1500); await png(cdp, join(OUT, `sheet-${sizeName}.png`), total); });
  rmSync(page);
}

mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--sheets-only')) for (const at of AT) for (const s of WANT) for (const when of ['before', 'after']) await capture(at, s, when);
for (const s of WANT) await sheet(s);
