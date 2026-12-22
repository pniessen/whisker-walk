#!/usr/bin/env node
// Seaside big-plants pass: pictures from the cat's eye, into <out-dir> (gitignored *-pics).
//   node tools/verify/seaside-big-plants-shot.mjs <out-dir> [--size 1280x800] [--query "?tier=low"]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const flag = (/** @type {string} */ name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const sizeArg = flag('--size') ?? '1280x800';
const query = flag('--query') ?? '';
const [out = 'tools/verify/seaside-big-plants-pics/after'] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
// [px, py, pz, lx, ly, lz]; the cat's eye is about 0.5
const SHOTS = {
  path1: [14, 0.6, 14, 2, 0.4, 2],
  path2: [4, 0.6, -6, -2, 0.4, -16],
  path3: [-8, 0.6, 26, -16, 0.4, 32],
  path4: [-14, 0.6, -14, -25, 0.4, -21],
  close: [8, 0.5, 5.5, 8, 0.4, 2],
};
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-seaside.html${query}`;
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
