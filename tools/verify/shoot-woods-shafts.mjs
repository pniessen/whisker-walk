// Pictures for the Woods shafts pass (verify-woods-shafts.html). Usage:
//   node tools/verify/shoot-woods-shafts.mjs info
//   node tools/verify/shoot-woods-shafts.mjs shoot <outDir> '<views json>'
// needs a dev server on http://127.0.0.1:5199 (npx vite --port 5199 --strictPort). Uses scripts/record-page.mjs's helpers.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_CHROME, readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const [mode, outDir, viewsJson] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://127.0.0.1:5199/tools/verify/verify-woods-shafts.html';

async function session(query, w, h, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'woods-shafts-'));
  const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let cdp = null;
  try {
    const port = await readPort(profile);
    const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(`${BASE}?w=${w}&h=${h}${query}`)}`, { method: 'PUT' });
    cdp = await connect((await res.json()).webSocketDebuggerUrl);
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const deadline = Date.now() + 240000;
    while (!(await evaluate(cdp, 'window.__ready === true'))) { if (Date.now() > deadline) throw new Error('never ready'); await sleep(300); }
    return await fn(cdp);
  } finally { cdp?.close(); chrome.kill(); }
}

if (mode === 'info') {
  console.log(JSON.stringify(await session('', 800, 500, (c) => evaluate(c, 'location.href + " " + typeof window.__info + " " + JSON.stringify(window.__info?.())'))));
} else {
  // views: [{ name, w, h, shafts: 1|0, cam: [px,py,pz,lx,ly,lz,low] }]
  mkdirSync(outDir, { recursive: true });
  // the trail from the clan camp's side of the Woods, a clearing, and the trail again with the sun low
  const cams = { trail: [-3, 1.4, -16, -12, 2.2, -25, false], clearing: [4, 1.4, 9, -1, 2, 22, false], lowsun: [-3, 1.4, -16, -12, 2.2, -25, true] };
  const views = viewsJson ? JSON.parse(viewsJson) : Object.entries(cams).flatMap(([n, cam]) => [['1280', 1280, 800], ['390', 390, 844]].flatMap(([s, w, h]) => [1, 0].map((shafts) => ({ name: `woods-${n}-${s}-${shafts ? 'after' : 'before'}`, w, h, shafts, cam }))));
  for (const v of views) {
    await session(v.shafts ? '' : '&shafts=0', v.w, v.h, async (c) => {
      await evaluate(c, `window.__cam(${v.cam.join(',')})`);
      const r = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: v.w, height: v.h, scale: 1 } });
      writeFileSync(join(outDir, `${v.name}.png`), Buffer.from(r.data, 'base64'));
      console.log('shot', v.name);
    });
  }
}
