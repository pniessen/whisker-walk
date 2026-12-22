#!/usr/bin/env node
// Snowville beauty pass "big plants": takes the pictures of verify-snowville-big-plants.html on its own dev server, in headless Chrome (software GL where there is no card).
//   node tools/verify/snowville-big-plants-shot.mjs <out-dir> [spot,spot|all] [WxH] [query] [root]
// query: '?tier=low' or '?tier=lite' or '?still=1'. root: another checkout (origin/main, for the "before" pictures; it borrows this checkout's three and this page).
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/snowville-big-plants-pics/after', only, dims = '1280x800', query = '', root = ROOT] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
if (root !== ROOT) { try { copyFileSync(join(ROOT, 'tools/verify/verify-snowville-big-plants.html'), join(root, 'tools/verify/verify-snowville-big-plants.html')); } catch { /* (the page is already there) */ } }

const server = await createServer({ root, resolve: root === ROOT ? {} : { alias: [{ find: /^three$/, replacement: join(ROOT, 'node_modules/three/build/three.module.js') }, { find: /^three\/(addons|examples\/jsm)\//, replacement: join(ROOT, 'node_modules/three/examples/jsm/') }] }, server: { port: 0, host: '127.0.0.1', fs: { allow: [root, ROOT] } }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-snowville-big-plants.html${query}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 300e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
