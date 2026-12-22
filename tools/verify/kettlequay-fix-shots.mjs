#!/usr/bin/env node
// Kettle Quay on the maps: pictures of the 2-D map, the walkable map (overview and at the quay) on a phone (390x844), and the card picture public/places/kettlequay.jpg, in headless Chrome
// (never a desktop screenshot; bamboo-map-shots.mjs is the model). Own dev server, stopped at the end.
//   node tools/verify/kettlequay-map-shots.mjs [out-dir]     (WW_CHROME=<headless shell> if it is not in ~/soak)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/kettlequay-fix-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls?.local[0];
const JOBS = [
  ['fix-2d-alone', 'tools/verify/world-map-kettlequay-2d.html?kettlequay=1&sunreed=0&cenote=0&w=1280&h=720', 1280, 720, ['map-full', 'south']],
  ['fix-2d-default', 'tools/verify/world-map-kettlequay-2d.html?kettlequay=1&w=1280&h=720', 1280, 720, ['map-full', 'south']],
  ['fix-2d-all', 'tools/verify/world-map-kettlequay-2d.html?kettlequay=1&paris=1&chimneyvale=1&hillpath=1&lavender=1&kettle=1&w=1280&h=720', 1280, 720, ['map-full', 'south']],
  ['fix-3d-alone', 'tools/verify/kettlequay-map.html?kettlequay=1&sunreed=0&cenote=0&points=999&area=kettlequay&w=1280&h=720', 1280, 720, ['kettlequay']],
  ['fix-3d-default', 'tools/verify/kettlequay-map.html?kettlequay=1&points=999&area=kettlequay&w=1280&h=720', 1280, 720, ['kettlequay']],
  ['fix-3d-all', 'tools/verify/kettlequay-map.html?kettlequay=1&paris=1&chimneyvale=1&hillpath=1&lavender=1&kettle=1&points=999&area=kettlequay&w=1280&h=720', 1280, 720, ['kettlequay']],
];
for (const [name, url, w, h, shots] of JOBS) {
  const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
  try {
    const tab = await openTab(chrome.port, `${base}${url}`);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await tab.send('Page.reload');
    const end = Date.now() + 180e3;
    while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
      if (Date.now() > end) throw new Error(`${name}: the page never got ready\n${errors.join('\n')}`);
      await sleep(500);
    }
    for (const s of shots) {
      await evalIn(tab, `window.__shot(${JSON.stringify(s)})`);
      await sleep(500);
      const isCard = name === 'card', isThumb = name === 'thumb';
      const shot = await tab.send('Page.captureScreenshot', isCard ? { format: 'jpeg', quality: 80 } : isThumb ? { format: 'webp', quality: 72, clip: { x: 0, y: 0, width: 640, height: 360, scale: 400 / 640 } } : { format: 'png' });
      const file = isCard ? join(ROOT, 'public/places/kettlequay.jpg') : isThumb ? join(ROOT, 'public/places/thumb/kettlequay.webp') : join(out, shots.length > 1 ? `${name}-${s}.png` : `${name}.png`);
      writeFileSync(file, Buffer.from(shot.data, 'base64'));
      console.log(`shot ${name} -> ${file}`);
    }
    if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
    tab.close();
  } finally {
    await chrome.stop();
  }
}
await server.close();
process.exit(0);
