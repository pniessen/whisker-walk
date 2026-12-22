#!/usr/bin/env node
// Canal Lock's towpath verge (the nature kit's meadow, wildflowers and keep-all trees): takes the pictures of verify-canallock-verge.html, HIGH and LOW, on its own dev server, in headless Chrome
// (never a desktop screenshot). Same spots before and after. The pictures are gitignored.
//   node tools/verify/canallock-verge-shot.mjs <out-dir> [--tag before|after] [--tiers high,low] [spot,spot]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
/** @param {string} flag @param {string} fallback */
const take = (flag, fallback) => { const i = args.indexOf(flag); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const tag = take('--tag', 'after'), tiers = take('--tiers', 'high,low').split(',');
const [out = 'tools/verify/canallock-verge-pics', only] = args;
const w = 1280, h = 800;
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  for (const tier of tiers) {
    const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-canallock-verge.html?tier=${tier}`);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await tab.send('Page.reload');
    const end = Date.now() + 180e3;
    while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
      if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
      await sleep(500);
    }
    for (const name of only ? only.split(',') : await evalIn(tab, 'window.__spots')) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${tag}-${tier}-${name}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${tag} ${tier} ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
    if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
    tab.close();
  }
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
