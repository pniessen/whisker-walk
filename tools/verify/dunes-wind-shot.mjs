#!/usr/bin/env node
// Dune Oasis wind and motion: pictures of verify-dunes-wind.html in headless Chrome (software GL). Run it in the checkout you want drawn (main = before, the branch = after).
//   node tools/verify/dunes-wind-shot.mjs <out-dir> [dims] [strip]
// Pictures are gitignored. With `strip`, the first path view is drawn at four walk seconds one second apart.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/dunes-wind-and-motion-pics/after', dims = '1280x800', stripArg = '', query = ''] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-dunes-wind.html${query}`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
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
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const strip = stripArg === 'strip';
  const jobs = strip ? [0, 1, 2, 3].map((k) => [`strip-${k + 1}`, 'path-pool', 20 + k]) : (await evalIn(tab, 'window.__spots')).map((n) => [n, n, 20]);
  for (const [file, spot, secs] of jobs) {
    await evalIn(tab, `window.__shot(${JSON.stringify(spot)}, ${secs})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${file}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${file} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
