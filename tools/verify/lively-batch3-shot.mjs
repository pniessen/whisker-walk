#!/usr/bin/env node
// Lively batch 3: four spots a world (dunes, savanna, canyon, sunreed) at the cat's eye height, headless Chrome.
//   node tools/verify/lively-batch3-shot.mjs <out-dir> <tag: before|after> <spots.json> [world,world] [WxH]
// spots.json: {"dunes": {"name": [x, z, yawDeg]}, ...}. Same spots before (a checkout of origin/main) and after. Pictures are gitignored.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/lively-batch3-pics', tag = 'after', spotsFile, only, dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const all = JSON.parse(readFileSync(spotsFile, 'utf8'));
const worlds = only ? only.split(',') : Object.keys(all);
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  for (const id of worlds) {
    const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-lively-batch3.html?w=${id}&spots=${encodeURIComponent(JSON.stringify(all[id]))}`;
    const tab = await openTab(chrome.port, url);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await tab.send('Page.reload');
    const end = Date.now() + 240e3;
    while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
      if (Date.now() > end) throw new Error(`${id}: the page never got ready\n${errors.join('\n')}`);
      await sleep(500);
    }
    for (const name of await evalIn(tab, 'window.__spots')) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${id}-${name}-${tag}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${id} ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
    if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
    tab.close();
  }
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
