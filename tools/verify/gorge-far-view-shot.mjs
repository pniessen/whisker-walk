#!/usr/bin/env node
// Gorge far view: pictures of verify-gorge-beauty.html in headless Chrome (software GL).
//   node tools/verify/gorge-far-view-shot.mjs <out-dir> [view,view|all] [WxH] [?query]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/gorge-far-view-pics/after', only, dims = '1000x580', query = '?day=1'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const VIEWS = /** @type {Record<string, number[]>} */ ({
  path1: [-30, 1.3, -11, -20, 1.6, -14],
  path2: [-14, 1.4, -4, -8, 1.8, -14],
  path3: [-4, 1.2, 24, -12, 2.5, 20],
  south: [0, 1.3, 30, 0, 6, 70],
  west: [-40, 1.3, -8, -80, 8, -8],
  cat: [-12, 1.6, -2, -6, 0.5, -10],
  close: [-30, 1.0, -8.5, -37, 2.2, -16],
  rim: [8, 13.3, -24, 40, 18, -30],
  rimS: [8, 13.3, 20, 10, 20, 90],
  far: [-45, 12, 0, -5, 0, -5],
});
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-gorge-beauty.html${query}`;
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
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`never ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : Object.keys(VIEWS)) {
    await evalIn(tab, `window.__cam(${VIEWS[name].join(',')}, ${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
