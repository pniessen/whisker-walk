#!/usr/bin/env node
// Kettle Quay, the undergrowth pass: the pictures of verify-kettlequay-undergrowth.html in headless Chrome (kettlequay-shots.mjs is the model).
//   node tools/verify/kettlequay-undergrowth-shots.mjs <out-dir> [--size 1280x800] [--off] [--tier low|lite] [--only a,b]
// --off draws the place without its undergrowth (the same as main), for the "before" set.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const take = (/** @type {string} */ flag, /** @type {boolean} */ hasValue) => { const i = args.indexOf(flag); if (i < 0) return null; return hasValue ? args.splice(i, 2)[1] : (args.splice(i, 1), true); };
const sizeArg = /** @type {string} */ (take('--size', true) ?? '1280x800');
const off = !!take('--off', false), tier = take('--tier', true), only = take('--only', true);
const [out = 'tools/verify/kettlequay-undergrowth-pics/after'] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const dir = out, suffix = (w < 600 ? '-phone' : '') + (tier ? `-${tier}` : '');
mkdirSync(dir, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const qs = `?${off ? 'off=1&' : ''}${tier ? `tier=${tier}` : ''}`;
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-kettlequay-undergrowth.html${qs}`);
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
  for (const name of only ? only.split(',') : await evalIn(tab, 'window.__views')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(dir, `${name}${suffix}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
