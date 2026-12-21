#!/usr/bin/env node
// Wattle Creek on the maps: pictures of the 2-D map, the walkable map (overview and at the place), the card picture public/places/wattle.jpg and its thumbnail
// public/places/thumb/wattle.webp (a headless-Chrome webp: the build box has no cwebp), in headless Chrome (never a desktop screenshot; bamboo-map-shots.mjs is the model).
// Own dev server, stopped at the end.
//   node tools/verify/wattle-map-shots.mjs [out-dir]     (WW_CHROME=<headless shell> if it is not in ~/soak)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/wattle-map-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls?.local[0];
/** @type {[string, string, number, number, string[]][]} */
const JOBS = [
  ['world-map-2d', 'tools/verify/world-map-wattle-2d.html?wattle=1', 1840, 1160, ['map-full']],
  ['walk-map', 'tools/verify/wattle-map.html?wattle=1&points=999', 960, 540, ['overview']],
  ['walk-map-at', 'tools/verify/wattle-map.html?wattle=1&area=wattle', 960, 540, ['wattle']],
  ['card', 'tools/verify/bake-places.html?area=wattle&wattle=1', 640, 360, ['view']],
  ['thumb', 'tools/verify/bake-places.html?area=wattle&wattle=1&size=400x225', 400, 225, ['view']],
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
      const isCard = name === 'card';
      const isThumb = name === 'thumb';
      const shot = await tab.send('Page.captureScreenshot', isCard ? { format: 'jpeg', quality: 80 } : isThumb ? { format: 'webp', quality: 72 } : { format: 'png' });
      const file = isCard ? join(ROOT, 'public/places/wattle.jpg') : isThumb ? join(ROOT, 'public/places/thumb/wattle.webp') : join(out, `${name}.png`);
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
