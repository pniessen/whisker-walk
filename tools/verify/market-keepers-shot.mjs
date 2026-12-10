// Photographs the Market's stallholders (people pass: they dress for their trade) into tools/verify/market-keepers-pics/ (gitignored):
// the square from the spawn (wide and phone) and a sheet of the eight keepers' close-ups, as WHEN (before|after) says.
//   node node_modules/vite/bin/vite.js --port 5281 --strictPort      (first)
//   node tools/verify/market-keepers-shot.mjs before|after [--base http://localhost:5281]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort, FFMPEG } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const when = process.argv[2];
if (when !== 'before' && when !== 'after') throw new Error('say before or after');
const bi = process.argv.indexOf('--base');
const BASE = bi > 0 ? process.argv[bi + 1] : 'http://localhost:5281';
const OUT = resolve('tools/verify/market-keepers-pics');
mkdirSync(OUT, { recursive: true });
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TRADES = ['baker', 'fish', 'cheese', 'milk', 'toys', 'plants', 'bric', 'butcher'];

async function session(size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'mkeep-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
    '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-gpu', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    return await fn(cdp);
  } finally {
    cdp?.close();
    await browser.close();
  }
}
const ready = async (cdp) => { const end = Date.now() + 120e3; while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) { if (Date.now() > end) throw new Error('never ready'); await sleep(300); } await sleep(1500); };
const png = async (cdp, file, size) => writeFileSync(file, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 } })).data, 'base64'));

for (const [name, size] of [['wide', { w: 1280, h: 800 }], ['phone', { w: 390, h: 844 }]]) {
  await session(size, async (cdp) => {
    await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/verify-market.html?life=10&keepers=1` });
    await ready(cdp);
    await png(cdp, join(OUT, `square-${name}-${when}.png`), size);
    console.log('ok', name, when);
  });
}
// the eight close-ups, then one sheet (4 x 2)
const cell = { w: 640, h: 800 };
await session(cell, async (cdp) => {
  await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/verify-market.html?life=10&keepers=1&near=1` });
  await ready(cdp);
  const spots = JSON.parse(await evaluate(cdp, `JSON.stringify(Object.fromEntries(${JSON.stringify(TRADES)}.map((id) => { const g = window.__keepers.keepers[id].group; return [id, { x: g.position.x, y: g.position.y, z: g.position.z, yaw: g.rotation.y }]; })))`));
  for (const id of TRADES) {
    const s = spots[id];
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    const cam = [s.x + fx * 4.2 + fz * 0.9, s.y + 1.1, s.z + fz * 4.2 - fx * 0.9, s.x, s.y + 1.15, s.z].map((n) => n.toFixed(3)).join(',');
    await evaluate(cdp, `window.__cam(...${JSON.stringify(cam.split(',').map(Number))})`);
    await sleep(400);
    await png(cdp, join(OUT, `keeper-${id}-${when}.png`), cell);
  }
});
const inputs = TRADES.flatMap((id) => ['-i', join(OUT, `keeper-${id}-${when}.png`)]);
const sheet = (size, file) => spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${TRADES.map((_, i) => `[${i}:v]scale=${size.w}:${size.h}[s${i}]`).join(';')};${TRADES.map((_, i) => `[s${i}]`).join('')}xstack=inputs=8:layout=${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `${(i % 4) * size.w}_${Math.floor(i / 4) * size.h}`).join('|')}`, '-frames:v', '1', '-update', '1', join(OUT, file)], { stdio: 'inherit' });
sheet({ w: 320, h: 400 }, `keepers-wide-${when}.png`); // 1280 x 800: four across, two down
sheet({ w: 195, h: 244 }, `keepers-phone-${when}.png`); // 780 x 488, shown beside the 390 x 844 square
console.log('sheets done', when);
