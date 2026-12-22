#!/usr/bin/env node
// The nine batch map steps (Tidepool Cove, Mangrove Boardwalk, The Star Observatory, The Redwood Hollow, Long Shadow Flats, Himalayan Trail, Scottish Highlands, The Steppe, Tumbleford): pictures of the 2-D map and the walkable map with
// every one of their switches on (phone 390x844 and desktop 1280x800), each world's card picture public/places/<id>.jpg and thumb public/places/thumb/<id>.webp, in headless Chrome
// (never a desktop screenshot; piratecove-map-shots.mjs is the model). Own dev server, stopped at the end.
//   node tools/verify/mapbatch-map-shots.mjs [out-dir] [--only cards|maps]     (WW_CHROME=<headless shell> if it is not in ~/soak)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
const pick = args.includes('--ids') ? args[args.indexOf('--ids') + 1].split(',') : null; // (just these worlds' cards)
const out = args.find((a, i) => !a.startsWith('--') && !['--only', '--ids'].includes(args[i - 1])) ?? 'tools/verify/mapbatch-map-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const IDS = ['tidepoolcove', 'mangroveboardwalk', 'starobservatory', 'redwoodfog', 'redrockdesert', 'himalayantrail', 'scottishhighlands', 'steppe', 'tumbleford'];
const ALL = `${IDS.map((i) => `${i}=1`).join('&')}&chimneyvale=1&kettlequay=1&bamboo=1&cenote=1&aurora=1&sunreed=1`; // (the hosts too: their signposts and roads exist only while they are on)
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls?.local[0];
/** @type {[string, string, number, number, string[]][]} */
const JOBS = [];
if (only !== 'cards') {
  for (const [n, w, h] of [['phone', 390, 844], ['desktop', 1280, 800]]) {
    JOBS.push([`${n}-world-map-2d`, `tools/verify/world-map-mapbatch-2d.html?${ALL}&w=${w}&h=${h}`, w, h, ['map', 'south', 'north', 'west']]);
    JOBS.push([`${n}-walk-map`, `tools/verify/mapbatch-map.html?${ALL}&points=999&w=${w}&h=${h}`, w, h, ['overview']]);
  }
  for (const id of IDS) JOBS.push([`desktop-walk-map-at-${id}`, `tools/verify/mapbatch-map.html?${ALL}&area=${id}&w=1280&h=800`, 1280, 800, ['at']]);
  for (const id of ['tidepoolcove', 'starobservatory', 'himalayantrail', 'steppe']) JOBS.push([`phone-walk-map-at-${id}`, `tools/verify/mapbatch-map.html?${ALL}&area=${id}&w=390&h=844`, 390, 844, ['at']]);
}
if (only !== 'maps') for (const id of pick ?? IDS) for (const kind of ['card', 'thumb']) JOBS.push([`${kind}-${id}`, `tools/verify/bake-places.html?area=${id}&${id}=1`, 640, 360, ['view']]); // (the thumb: the same view at 400 x 225, a webp, as the build box has no cwebp)
for (const [name, url, w, h, shots] of JOBS) {
  const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
  try {
    const tab = await openTab(chrome.port, `${base}${url}`);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    const isCard = name.startsWith('card-'), isThumb = name.startsWith('thumb-');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: isThumb ? 400 / 640 : 1, mobile: false });
    await tab.send('Page.reload');
    const end = Date.now() + 180e3;
    while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
      if (Date.now() > end) throw new Error(`${name}: the page never got ready\n${errors.join('\n')}`);
      await sleep(500);
    }
    for (const s of shots) {
      await evalIn(tab, `window.__shot(${JSON.stringify(s)})`);
      await sleep(500);
      const shot = await tab.send('Page.captureScreenshot', isCard ? { format: 'jpeg', quality: 80 } : isThumb ? { format: 'webp', quality: 72 } : { format: 'png' });
      const id = name.replace(/^(card|thumb)-/, '');
      const file = isCard ? join(ROOT, `public/places/${id}.jpg`) : isThumb ? join(ROOT, `public/places/thumb/${id}.webp`) : join(out, shots.length > 1 ? `${name}-${s}.png` : `${name}.png`);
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
