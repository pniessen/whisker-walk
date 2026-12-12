// Photographs the Farm's ground wear (FRM-3) into tools/verify/farm-wear-pics/ (gitignored), WHEN = before|after:
// the lane toward the shed (tracks), the barn doors (hay) and one puddle, at 1280x800 and 390x844.
//   node node_modules/vite/bin/vite.js --port 5283 --strictPort      (first)
//   node tools/verify/farm-wear-shot.mjs before|after [--base http://localhost:5283]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const when = process.argv[2];
if (when !== 'before' && when !== 'after') throw new Error('say before or after');
const bi = process.argv.indexOf('--base');
const BASE = bi > 0 ? process.argv[bi + 1] : 'http://localhost:5283';
const OUT = resolve('tools/verify/farm-wear-pics');
mkdirSync(OUT, { recursive: true });
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = {
  tracks: [[0.2, 1.3, 30, 7, 0.1, -5]],
  hay: [[0.5, 1.4, -3.5, 3.6, 0.1, -10]],
  puddle: [[3.2, 1.2, 9.2, 5.6, 0, 5.6]],
};
const SIZES = { wide: { w: 1280, h: 800 }, phone: { w: 390, h: 844 } };

for (const [sname, size] of Object.entries(SIZES)) {
  const profile = mkdtempSync(join(tmpdir(), 'fwear-'));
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
    await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/verify-farm-beauty.html?fit=1` });
    const end = Date.now() + 120e3;
    while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) { if (Date.now() > end) throw new Error('never ready'); await sleep(300); }
    await sleep(1500);
    for (const [name, [cam]] of Object.entries(SHOTS)) {
      await evaluate(cdp, `window.__cam(${cam.join(',')}, ${JSON.stringify(name)})`);
      await sleep(500);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 } });
      writeFileSync(join(OUT, `${name}-${sname}-${when}.png`), Buffer.from(shot.data, 'base64'));
      console.log('ok', name, sname, when);
    }
  } finally {
    cdp?.close();
    await browser.close();
  }
}
