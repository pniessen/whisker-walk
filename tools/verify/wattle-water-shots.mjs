#!/usr/bin/env node
// Wattle Creek, water and weather beauty pass: the pictures of verify-wattle-water.html on its own dev server, in headless Chrome (wattle-shots.mjs is the model).
//   WW_CHROME=<chrome-headless-shell> node tools/verify/wattle-water-shots.mjs <out-dir> [spot,spot] [--size 1280x800] [--before] [--query still=1]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const before = args.includes('--before') && !!args.splice(args.indexOf('--before'), 1);
const i = args.indexOf('--size');
const sizeArg = i < 0 ? '1280x800' : args.splice(i, 2)[1];
const qi = args.indexOf('--query');
const extra = qi < 0 ? '' : args.splice(qi, 2)[1];
const [out = 'tools/verify/wattle-water-and-weather-pics/after', only] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(out, sizeArg), { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const query = [before ? 'before=1' : '', extra].filter(Boolean).join('&');
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-wattle-water.html${query ? `?${query}` : ''}`);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await tab.send('Page.reload');
  const end = Date.now() + 300e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, sizeArg, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
