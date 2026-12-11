#!/usr/bin/env node
// Pictures of house-cheese step 2 from a walked cat (clarity-house-cheese.html), at 960x540 and 390x844. Starts its own Vite server and closes it.
//   node tools/verify/clarity-house-cheese-shot.mjs
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const PORT = 5263;
const OUT = 'tools/verify/clarity-house-cheese-pics';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
try {
  await sleep(4000);
  for (const [w, h] of [(process.argv[2] ?? "960x540").split("x").map(Number)]) {
    const dir = join(OUT, `${w}x${h}`);
    mkdirSync(dir, { recursive: true });
    const profile = mkdtempSync(join(tmpdir(), 'cheese-'));
    const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
      '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
    const browser = trackBrowser(chrome, { profile });
    let cdp = null;
    try {
      const port = await readPort(profile);
      const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
      cdp = await connect((await res.json()).webSocketDebuggerUrl);
      await cdp.send('Runtime.enable');
      await cdp.send('Page.enable');
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/tools/verify/clarity-house-cheese.html` });
      while (!(await evaluate(cdp, 'window.__ready === true').catch(() => false))) await sleep(200);
      setInterval(() => { evaluate(cdp, 'window.__state?.()').then((v) => console.log(new Date().toISOString().slice(11, 19), v)).catch(() => {}); }, 20000).unref();
      for (const name of ['kitchen', 'before', 'stair2', 'foot', 'after']) {
        console.log(w, JSON.stringify(await evaluate(cdp, `window.__shot('${name}')`)));
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(dir, `${name}.png`), Buffer.from(shot.data, 'base64'));
      }
    } finally {
      cdp?.close();
      await browser.close();
    }
  }
} finally {
  vite.kill();
}
