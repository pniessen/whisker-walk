// Photographs the Market's three shops (?shops=1) into tools/verify/market-shops-pics/ (gitignored): each doorway from the square, the cat
// walking in, and each room at the play camera. Never a screenshot of a desktop: the page's own canvas.
//   node node_modules/vite/bin/vite.js --port 5283 --strictPort      (first)
//   node tools/verify/market-shops-shot.mjs [--base http://localhost:5283]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const bi = process.argv.indexOf('--base');
const BASE = bi > 0 ? process.argv[bi + 1] : 'http://localhost:5283';
const OUT = resolve('tools/verify/market-shops-pics');
mkdirSync(OUT, { recursive: true });
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZE = { w: 1280, h: 720 };
const DOORS = { bakery: -8, wool: -14.5, dairy: 9.5 };
const ROOMS = { bakery: [-24, -130], wool: [0, -130], dairy: [24, -130] };

const profile = mkdtempSync(join(tmpdir(), 'mshops-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${SIZE.w},${SIZE.h}`,
  '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-gpu', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const browser = trackBrowser(chrome, { profile });
let cdp = null;
const png = async (name) => writeFileSync(join(OUT, `${name}.png`), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: SIZE.w, height: SIZE.h, scale: 1 } })).data, 'base64'));
const ev = (code) => evaluate(cdp, code);
try {
  const port = await readPort(profile);
  const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  cdp = await connect((await res.json()).webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: SIZE.w, height: SIZE.h, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/market-shops.html?shops=1` });
  const end = Date.now() + 180e3;
  while (!(await ev('window.__ready === true').catch(() => false))) { if (Date.now() > end) throw new Error('never ready'); await sleep(400); }
  await sleep(1500);
  const state = async () => JSON.parse(await ev('JSON.stringify(window.__state())'));
  for (const [id, dx] of Object.entries(DOORS)) {
    // the doorway from the square: the play camera behind her as she stands before it, then a closer look
    await ev(`window.__setCat(${dx}, -17, 0)`);
    await ev('window.__run(0.3, 0, 0)');
    await png(`door-${id}-play`);
    await ev(`window.__cam(${dx + 2.6}, 1.9, -15.6, ${dx}, 1.9, -21.6)`);
    await png(`door-${id}-close`);
    // walk in
    await ev(`window.__setCat(${dx}, -17, 0)`);
    await ev('window.__run(1.45, 0, -2.6)');
    const s = await state();
    console.log(id, 'after walking in:', JSON.stringify(s));
    await ev('window.__run(0.5, 0, 0)');
    await png(`room-${id}-enter`);
    // a little further in, toward the counter, then still
    await ev('window.__run(0.9, 0, -1.2)');
    await ev('window.__run(1.0, 0, 0)');
    await png(`room-${id}-counter`);
    // the nook, and the shop's own thing
    const [rx, rz] = ROOMS[id];
    await ev(`window.__setCat(${rx + (id === 'bakery' ? -1.9 : 1.9)}, ${rz + (id === 'bakery' ? -0.2 : id === 'wool' ? -0.4 : 0.6)}, 0)`);
    await ev('window.__run(3.5, 0, 0)');
    await png(`room-${id}-nook`);
    if (id === 'wool') { await ev(`window.__setCat(${rx - 0.2}, ${rz + 1.3}, 0)`); await ev('window.__run(0.8, 0.9, -1.4)'); await ev('window.__run(1.0, 0, 0)'); await png('room-wool-bat'); }
    // and out again
    await ev(`window.__setCat(${rx}, ${rz + 1.6}, 0)`);
    await ev('window.__run(1.0, 0, 1.6)');
    const out = await state();
    console.log(id, 'after walking out:', JSON.stringify(out));
    await ev('window.__run(0.6, 0, 0)');
    await png(`door-${id}-out`);
  }
} finally {
  cdp?.close();
  await browser.close();
}
console.log('pictures in', OUT);
