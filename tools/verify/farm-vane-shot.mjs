// Photographs the barn's weathervane (FRM-4) into tools/verify/farm-vane-pics/ (gitignored), WHEN = before|after:
// the barn from the yard and from the field side, at 1280x800 and 390x844. "before" adds &novane.
//   node node_modules/vite/bin/vite.js --port 5284 --strictPort      (first)
//   node tools/verify/farm-vane-shot.mjs before|after [--base http://localhost:5284]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const when = process.argv[2];
if (when !== 'before' && when !== 'after') throw new Error('say before or after');
const bi = process.argv.indexOf('--base');
const BASE = bi > 0 ? process.argv[bi + 1] : 'http://localhost:5284';
const OUT = resolve('tools/verify/farm-vane-pics');
mkdirSync(OUT, { recursive: true });
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = {
  yard: [7, 3.2, 0, 0, 6.6, -15],
  field: [-8, 4.5, -32, 0, 6.6, -15],
};
const SIZES = { wide: { w: 1280, h: 800 }, phone: { w: 390, h: 844 } };

for (const [sname, size] of Object.entries(SIZES)) {
  const profile = mkdtempSync(join(tmpdir(), 'fvane-'));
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
    const q = `area=farm&bare&size=${size.w}x${size.h}${when === 'before' ? '&novane' : ''}`;
    await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/verify-places.html?${q}` });
    const end = Date.now() + 120e3;
    while (!(await evaluate(cdp, 'typeof window.__cam === "function"').catch(() => false))) { if (Date.now() > end) throw new Error('never ready'); await sleep(300); }
    await sleep(1500);
    for (const [name, cam] of Object.entries(SHOTS)) {
      await evaluate(cdp, `window.__cam(${cam.join(',')})`);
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
