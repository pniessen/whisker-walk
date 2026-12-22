#!/usr/bin/env node
// Postcard Album pictures: the passport closed, one card open, a long name and the empty state, at 1280x800 and 390x844.
//   node tools/verify/postcards-shot.mjs <out-dir>
// The pictures are gitignored. Open the page with ?postcards=1 not needed: the page draws the postcard module directly.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/postcards-pics'] = process.argv.slice(2);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = `${server.resolvedUrls?.local[0]}tools/verify/verify-postcards.html`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1280, h: 800 });
try {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    for (const scene of ['closed', 'open', 'long', 'empty']) {
      const tab = await openTab(chrome.port, `${base}?scene=${scene}`);
      const errors = /** @type {string[]} */ ([]);
      tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
      await tab.send('Runtime.enable');
      await tab.send('Page.enable');
      await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
      await tab.send('Page.reload');
      const end = Date.now() + 60e3;
      while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
        if (Date.now() > end) throw new Error(`the page never got ready (${scene})\n${errors.join('\n')}`);
        await sleep(300);
      }
      await sleep(300);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${scene}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
      console.log('shot', scene, w, h);
      tab.close();
    }
  }
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
