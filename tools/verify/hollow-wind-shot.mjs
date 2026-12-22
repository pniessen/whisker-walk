#!/usr/bin/env node
// Harvest Hollow wind and motion: pictures of verify-hollow-wind.html, headless Chrome. node tools/verify/hollow-wind-shot.mjs <out-dir> [spot,spot] [--size 1280x800] [--strip spot] (four frames, one second apart)
//   node tools/verify/hollow-shot.mjs <out-dir> [spot,spot] [--size 1280x800] [--layout]
// --layout draws the place without its life (slice 1: the "before" pictures). Software GL where there is no graphics card.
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
const layoutIdx = args.indexOf('--layout');
if (layoutIdx >= 0) args.splice(layoutIdx, 1);
const stripSpot = flag('--strip');
const beforeIdx = args.indexOf('--before'); // --before: the world without the rock-and-bark pass (as on main)
if (beforeIdx >= 0) args.splice(beforeIdx, 1);
const [out = 'tools/verify/hollow-wind-and-motion-pics/after', only] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-hollow-wind.html?hollow=1${layoutIdx >= 0 ? '&life=0' : ''}${beforeIdx >= 0 ? '&rb=0' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await tab.send('Page.reload');
  const end = Date.now() + 180e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (stripSpot) for (let k = 0; k < 4; k++) {
    await evalIn(tab, `window.__shot(${JSON.stringify(stripSpot)}, ${k})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `strip-${stripSpot}-${k}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
