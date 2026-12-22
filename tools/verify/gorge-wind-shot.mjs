#!/usr/bin/env node
// Gorge wind and motion: takes the pictures of verify-gorge-wind.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/gorge-wind-shot.mjs <out-dir> <before|after> [dims 1280x800] [spot,spot|all] [extra query, e.g. tier=low or still=1]
// Same spots before and after, at the same wind second (12); then a strip of four frames one second apart (strip-<spot>-1 .. 4) at two spots. Pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/gorge-wind-and-motion-pics', mode = 'after', dims = '1280x800', only = 'all', extra = ''] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const dir = join(out, mode);
mkdirSync(dir, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-gorge-wind.html?${mode === 'before' ? 'before=1&' : ''}${extra}`;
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
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const save = async (/** @type {string} */ name, /** @type {string} */ spot, /** @type {number} */ t) => {
    await evalIn(tab, `window.__shot(${JSON.stringify(spot)}, ${t})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(dir, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  };
  for (const name of only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) await save(name, name, 12);
  if (only === 'all') for (const spot of ['floor-south', 'pines-west']) for (let i = 1; i <= 4; i++) await save(`strip-${spot}-${i}`, spot, 12 + (i - 1));
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
