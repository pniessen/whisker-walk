#!/usr/bin/env node
// Floating Market wind and motion: takes the pictures of verify-floatingmarket-undergrowth.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/floatingmarket-undergrowth-shot.mjs <out-dir> <spot,spot|all> <WxH> [before] [strip:spot]
// Same spots before and after. 'strip:SPOT' takes four frames one second apart (strip-SPOT-1..4). The pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/floatingmarket-undergrowth-pics/after', only = 'all', dims = '1280x800', mode, stripSpot] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-floatingmarket-undergrowth.html${mode === 'before' ? '?before' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const snap = async (/** @type {string} */ file) => { const shot = await tab.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, file), Buffer.from(shot.data, 'base64')); };
  if (stripSpot) {
    for (let k = 0; k < 4; k++) { await evalIn(tab, `window.__shot(${JSON.stringify(stripSpot)}, ${20 + k})`); await snap(`strip-${stripSpot}-${k + 1}-${dims}.png`); }
    console.log(`strip ${stripSpot}`);
  } else {
    for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)}, 20)`);
      await snap(`${name}-${dims}.png`);
      console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
