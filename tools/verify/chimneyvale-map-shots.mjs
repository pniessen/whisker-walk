#!/usr/bin/env node
// Chimney Valley on the maps: pictures of the 2-D map, the walkable map (overview and at the bay) on a phone (390x844), and the card picture public/places/chimneyvale.jpg, in headless Chrome
// (never a desktop screenshot; bamboo-map-shots.mjs is the model). Own dev server, stopped at the end.
//   node tools/verify/chimneyvale-map-shots.mjs [out-dir]     (WW_CHROME=<headless shell> if it is not in ~/soak)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/chimneyvale-map-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls?.local[0];
/** @type {[string, string, number, number, string[]][]} */
const JOBS = [
  ['world-map-2d', 'tools/verify/world-map-chimneyvale-2d.html?chimneyvale=1&w=390&h=844', 390, 844, ['map-full', 'south']],
  ['walk-map', 'tools/verify/chimneyvale-map.html?chimneyvale=1&points=999&w=390&h=844', 390, 844, ['overview']],
  ['walk-map-at', 'tools/verify/chimneyvale-map.html?chimneyvale=1&area=chimneyvale&w=390&h=844', 390, 844, ['chimneyvale']],
  ['world-map-2d-desktop', 'tools/verify/world-map-chimneyvale-2d.html?chimneyvale=1&w=1280&h=720', 1280, 720, ['south']],
  ['walk-map-desktop', 'tools/verify/chimneyvale-map.html?chimneyvale=1&points=999&w=1280&h=720', 1280, 720, ['overview']],
  ['walk-map-at-desktop', 'tools/verify/chimneyvale-map.html?chimneyvale=1&area=chimneyvale&w=1280&h=720', 1280, 720, ['chimneyvale']],
  ['card', 'tools/verify/bake-places.html?area=chimneyvale&chimneyvale=1', 640, 360, ['view']],
  ['thumb', 'tools/verify/bake-places.html?area=chimneyvale&chimneyvale=1', 640, 360, ['view']], // (the same view as a 400x225 webp: the build box has no cwebp)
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
      const file = isCard ? join(ROOT, 'public/places/chimneyvale.jpg') : isThumb ? join(ROOT, 'public/places/thumb/chimneyvale.webp') : join(out, shots.length > 1 ? `${name}-${s}.png` : `${name}.png`);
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
