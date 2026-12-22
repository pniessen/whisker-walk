#!/usr/bin/env node
// Stillwater Garden on the maps: pictures of the 2-D map, the walkable map (overview and at the hill) on a phone (390x844) and a desktop (1280x800), and the card picture public/places/templegarden.jpg, in headless Chrome
// (never a desktop screenshot; bamboo-map-shots.mjs is the model). Own dev server, stopped at the end.
//   node tools/verify/templegarden-map-shots.mjs [out-dir]     (WW_CHROME=<headless shell> if it is not in ~/soak)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/templegarden-map-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls?.local[0];
/** @type {[string, string, number, number, string[]][]} */
const JOBS = [
  ['world-map-2d', 'tools/verify/world-map-templegarden-2d.html?templegarden=1&w=390&h=844', 390, 844, ['map-full', 'west']],
  ['walk-map', 'tools/verify/templegarden-map.html?templegarden=1&points=999&w=390&h=844', 390, 844, ['overview']],
  ['walk-map-at', 'tools/verify/templegarden-map.html?templegarden=1&area=templegarden&w=390&h=844', 390, 844, ['templegarden']],
  ['desktop-world-map-2d', 'tools/verify/world-map-templegarden-2d.html?templegarden=1&w=1280&h=800', 1280, 800, ['west']],
  ['desktop-walk-map-at', 'tools/verify/templegarden-map.html?templegarden=1&area=templegarden&w=1280&h=800', 1280, 800, ['templegarden']],
  ['card', 'tools/verify/bake-places.html?area=templegarden&templegarden=1', 640, 360, ['view']],
  ['thumb', 'tools/verify/bake-places.html?area=templegarden&templegarden=1', 640, 360, ['view']], // (the card's small picture: the same view at 400 x 225, a webp, as the build box has no cwebp)
];
for (const [name, url, w, h, shots] of JOBS) {
  const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
  try {
    const tab = await openTab(chrome.port, `${base}${url}`);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: name === 'thumb' ? 400 / 640 : 1, mobile: false });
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
      const shot = await tab.send('Page.captureScreenshot', isCard ? { format: 'jpeg', quality: 80 } : isThumb ? { format: 'webp', quality: 72 } : { format: 'png' });
      const file = isCard ? join(ROOT, 'public/places/templegarden.jpg') : isThumb ? join(ROOT, 'public/places/thumb/templegarden.webp') : join(out, shots.length > 1 ? `${name}-${s}.png` : `${name}.png`);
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
