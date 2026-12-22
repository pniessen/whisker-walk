#!/usr/bin/env node
// Gorge rock-and-bark pass: pictures of verify-gorge-beauty.html (the clear day, ?day=1) in headless Chrome.
//   node tools/verify/gorge-rock-and-bark-shot.mjs <out-dir> [view,view] [WxH]
// Same views before and after. The pictures are gitignored. Software GL where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/gorge-rock-and-bark-pics', only, dims = '1000x580'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
// cat's-eye views (camera 1.2-1.4 m up, looking along the walk), plus a close one
const CAMS = {
  floor: [-30, 1.3, -11, -20, 0.8, -14], bank: [-14, 1.4, -4, -8, 0.2, -14], wall: [-14.5, 1.3, 12, -18, 1.2, 18],
  foot: [-4, 1.3, 24, -12, 1.4, 20], hangwall: [-30, 1.3, -8.5, -37, 2.2, -16], close: [-31, 1.1, -12, -36, 1.6, -15],
};
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-gorge-beauty.html?day=1&w=${w}&h=${h}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : Object.keys(CAMS)) {
    await evalIn(tab, `window.__cam(${CAMS[/** @type {keyof typeof CAMS} */ (name)].join(',')}, ${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    const mean = await evalIn(tab, `(() => { const s = document.querySelector('canvas'), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return +(t / (d.length / 4)).toFixed(2); })()`);
    console.log(`shot ${name} mean brightness ${mean}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
