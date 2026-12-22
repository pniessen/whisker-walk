#!/usr/bin/env node
// Seaside nature corners: pictures from the walk camera on verify-seaside.html (headless Chrome, software GL).
//   node tools/verify/seaside-nature-corners-shot.mjs <out-dir> [view,view] [WxH]
// Same views before and after; the pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/seaside-nature-corners-pics/after', only = 'all', dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
// [camera x, y, z, look x, y, z]: the cat's eye (0.7 m) from the arrival and along the path
const VIEWS = /** @type {Record<string, number[]>} */ ({
  arrival: [18, 0.7, 42, 14, 0.2, 36],
  arrival2: [18, 0.7, 42, 12, 0.2, 40],
  walk1: [16.5, 0.7, 34, 12, 0.2, 28],
  walk2: [16.5, 0.7, 26, 11, 0.2, 20],
  close: [16.9, 0.45, 35.6, 13.9, 0.4, 37.0],
  log: [17.3, 0.55, 41.4, 15.9, 0.25, 39.7],
  nest: [16.3, 0.55, 32.6, 14.75, 0.08, 31.1],
  logup: [16.6, 0.45, 40.9, 15.9, 0.3, 39.7],
  logtop: [16.9, 0.75, 40.6, 16.2, 0.3, 39.45],
  walk3: [17.4, 0.7, 37.5, 14.5, 0.3, 31.5],
});
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-seaside.html${process.argv[6] ?? ""}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'typeof window.__cam === "function"').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  if (process.argv[5]) console.log(JSON.stringify(await evalIn(tab, process.argv[5])));
  for (const name of only === 'all' ? Object.keys(VIEWS) : only.split(',')) {
    await evalIn(tab, `window.__cam(${VIEWS[name].join(',')}, ${JSON.stringify(name)})`);
    await sleep(300);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${out}/${name}-${dims}.png`, Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
