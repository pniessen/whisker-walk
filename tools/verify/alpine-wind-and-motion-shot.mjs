#!/usr/bin/env node
// Alpine Village slice 1: takes the pictures of verify-alpine-wind-and-motion.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/alpine-wind-and-motion-shot.mjs <out-dir> [spot,spot|all] [WxH] [?wind=0] (a strip of four frames for each spot named in STRIPS too)
// Same spots before and after. The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/alpine-wind-and-motion-pics', only, dims = '1280x800', query = '', root = ROOT] = process.argv.slice(2); // query: '?tier=lite' draws without the weathering; root: another checkout (origin/main, for the "before" pictures; it borrows this checkout's three)
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const STRIPS = ['westpath', 'close-grass']; // a strip of four frames, one second apart
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root, resolve: root === ROOT ? {} : { alias: [{ find: /^three$/, replacement: join(ROOT, 'node_modules/three/build/three.module.js') }, { find: /^three\/addons\//, replacement: join(ROOT, 'node_modules/three/examples/jsm/') }] },server: { port: 0, host: '127.0.0.1', fs: { allow: [root, ROOT] } }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-alpine-wind-and-motion.html${query}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 120e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    if (STRIPS.includes(name)) {
      const frames = await evalIn(tab, `window.__strip(${JSON.stringify(name)})`);
      frames.forEach((/** @type {string} */ d, /** @type {number} */ k) => writeFileSync(join(out, `strip-${name}-${k}.png`), Buffer.from(d.split(',')[1], 'base64')));
    }
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
