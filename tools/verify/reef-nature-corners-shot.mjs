#!/usr/bin/env node
// The Reef nature corners: takes the pictures of verify-reef-nature-corners.html on its own dev server, in headless Chrome.
//   node tools/verify/reef-nature-corners-shot.mjs <out-dir> [names|all] [WxH] [?query] [extra-free-views-json]
// Free views are given as JSON: {"name": {"cam":[x,y,z],"look":[x,y,z],"fov":55}}. The pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/reef-nature-corners-pics/after', only, dims = '1280x800', query = '', free = '{}'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-reef-nature-corners.html${query}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME || `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 280e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const fixed = await evalIn(tab, 'Object.keys(window.__spots ? window.__spots() : [])');
  const names = /** @type {string[]} */ (await evalIn(tab, 'window.__spots()'));
  const freeViews = JSON.parse(free);
  const list = only && only !== 'all' ? only.split(',') : names;
  for (const name of list) {
    const arg = freeViews[name] ? `free|${JSON.stringify(freeViews[name])}` : name;
    await evalIn(tab, `window.__shot(${JSON.stringify(arg)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
