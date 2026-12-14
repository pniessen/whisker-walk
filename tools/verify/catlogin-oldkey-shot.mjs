// Photographs tools/verify/catlogin-oldkey.html into tools/verify/catlogin-oldkey-pics/ (gitignored),
// without and with the line, at 1280x800 and 390x844.
//   node node_modules/vite/bin/vite.js --port 5284 --strictPort      (first)
//   node tools/verify/catlogin-oldkey-shot.mjs [--base http://localhost:5284]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const bi = process.argv.indexOf('--base');
const BASE = bi > 0 ? process.argv[bi + 1] : 'http://localhost:5284';
const OUT = resolve('tools/verify/catlogin-oldkey-pics');
mkdirSync(OUT, { recursive: true });
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = { wide: { w: 1280, h: 800 }, phone: { w: 390, h: 844 } };

for (const [sname, size] of Object.entries(SIZES)) {
  const profile = mkdtempSync(join(tmpdir(), 'oldkey-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
    '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(chrome, { profile });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    for (const [when, line] of [['before', 0], ['after', 1]]) {
      await cdp.send('Page.navigate', { url: `${BASE}/tools/verify/catlogin-oldkey.html?line=${line}` });
      await sleep(500);
      const end = Date.now() + 60e3;
      while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) { if (Date.now() > end) throw new Error('never ready'); await sleep(300); }
      await sleep(500);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `sheet-${sname}-${when}.png`), Buffer.from(shot.data, 'base64'));
      console.log('ok', sname, when);
    }
  } finally {
    cdp?.close();
    await browser.close();
  }
}
