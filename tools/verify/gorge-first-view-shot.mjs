#!/usr/bin/env node
// Gorge first-view pass: pictures of verify-gorge-beauty.html along the Narrows path, in headless Chrome.
//   node tools/verify/gorge-first-view-shot.mjs <out-dir> [w] [h]
// Same spots before and after. The pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/gorge-first-view-pics/after', w = '1000', h = '580'] = process.argv.slice(2);
const size = { w: Number(w), h: Number(h) };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

// the walk camera sits behind and above the cat, looking along the path
const SPOTS = {
  arrive: [-48, 2.6, -11, -38, 0.6, -11],
  path2: [-38, 2.6, -11, -28, 0.6, -11],
  path3: [-28, 2.6, -11, -18, 0.6, -11],
  cat: [-44, 0.5, -11, -34, 0.6, -11],
  close: [-42, 0.9, -9, -38, 0.3, -8],
};

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-gorge-beauty.html?w=${size.w}&h=${size.h}&day=1`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 280e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const [name, v] of Object.entries(SPOTS)) {
    await evalIn(tab, `window.__cam(${v.join(',')}, ${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
