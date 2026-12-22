#!/usr/bin/env node
// Farm wheat look pass: pictures of the wheat field from the cat's eye and close up, into <out-dir> (gitignored *-pics).
//   node tools/verify/farm-look-shot.mjs <out-dir> [--nofluff] [--size 1280x800]
// One page load, several camera positions. Software GL where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const flag = (/** @type {string} */ name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const nofluff = args.includes('--nofluff'); if (nofluff) args.splice(args.indexOf('--nofluff'), 1);
const sizeArg = flag('--size') ?? '1280x800';
const [out = 'tools/verify/farm-look-pics/after'] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
// [px, py, pz, lx, ly, lz]: the cat's eye height is about 0.5
const SHOTS = {
  path: [3, 0.55, -19.5, 3, 0.35, -28],
  across: [-19, 0.6, -29, -8, 0.4, -31],
  close: [2.2, 0.35, -24.5, 3.2, 0.3, -27],
  high: [3, 1.6, -19, 3, 0.4, -31],
};
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-places.html?area=farm&bare&size=${w}x${h}${nofluff ? '&nofluff' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 300e3;
  while (!(await evalIn(tab, 'typeof window.__cam === "function"').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  await sleep(1500);
  for (const [name, cam] of Object.entries(SHOTS)) {
    await evalIn(tab, `window.__cam(${cam.join(',')})`);
    await sleep(500);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
    console.log('shot', name);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
