#!/usr/bin/env node
// Secret Garden far view: takes the pictures of verify-garden-far.html on its own dev server, in headless Chrome.
//   node tools/verify/garden-far-shot.mjs <out-dir> [spot,spot|all] [WxH] [life: 1 | still | low]
// The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/garden-far-view-pics/after', only, dims = '1280x800', life = ''] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const query = life === 'low' || life === 'lite' ? `?life=1&tier=${life}` : life ? `?life=${life}` : '';
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-garden-far.html${query}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 300e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} lum ${await evalIn(tab, 'window.__lum()')} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  console.log('far', JSON.stringify(await evalIn(tab, 'window.__far()')));
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
