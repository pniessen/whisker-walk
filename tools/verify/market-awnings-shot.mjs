// Photographs the Market's awnings (MKT-3) into tools/verify/market-awnings-pics/ (gitignored): the row of stalls from the
// square's entrance and two close-ups from the cat's height, at 1280 x 800 and 390 x 844, as WHEN (before|after) says. Day.
//   node node_modules/vite/bin/vite.js --port 5282 --strictPort      (first)
//   node tools/verify/market-awnings-shot.mjs before|after [--base http://localhost:5282]
// Headless shell or $WW_CHROME only: never the installed Google Chrome. Uses verify-market.html's ?view&cam= frame.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';
import { stallById, fromStall } from '../../src/world/marketplan.js';

const when = process.argv[2];
if (when !== 'before' && when !== 'after') throw new Error('say before or after');
const bi = process.argv.indexOf('--base');
const BASE = bi > 0 ? process.argv[bi + 1] : 'http://localhost:5282';
const OUT = resolve('tools/verify/market-awnings-pics');
mkdirSync(OUT, { recursive: true });
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// close-ups: the camera stands in front of the stall at a cat's eye (0.55 m), looking up at the awning
const near = (id) => {
  const a = fromStall(stallById(id), 0.6, 3.4);
  const b = fromStall(stallById(id), 0, 0.2);
  return [a.x, 0.55, a.z, b.x, 1.9, b.z].map((n) => n.toFixed(2)).join(',');
};
// the row: from the entrance, a little above a cat's eye so the whole row of awnings shows
const SHOTS = { row: '0,3.2,26,0,1.2,0', 'close-baker': near('baker'), 'close-flowers': near('flowers') };

async function session(size, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'mawn-'));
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

for (const [name, size] of [['wide', { w: 1280, h: 800 }], ['phone', { w: 390, h: 844 }]]) {
  await session(size, async (cdp) => {
    for (const [shot, cam] of Object.entries(SHOTS)) {
      await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/verify-market.html?cam=${cam}` });
      await ready(cdp);
      await evaluate(cdp, "window.__shot('view')");
      await sleep(500);
      const data = (await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 } })).data;
      writeFileSync(join(OUT, `${shot}-${name}-${when}.png`), Buffer.from(data, 'base64'));
      console.log('ok', shot, name, when);
    }
  });
}
