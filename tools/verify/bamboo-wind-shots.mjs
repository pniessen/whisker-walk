#!/usr/bin/env node
// Bamboo Mist slice 1: the pictures of verify-bamboo-wind.html on its own dev server, in headless Chrome (never a desktop screenshot; canyon-shots.mjs is the model).
//   WW_CHROME=~/soak/chrome-headless-shell/chrome-headless-shell/<build>/chrome-headless-shell node tools/verify/bamboo-shots.mjs [out-dir] [spot,spot] [--size 1280x800]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const i = args.indexOf('--size');
const sizeArg = i < 0 ? '1280x800' : args.splice(i, 2)[1];
const before = args.includes('--before'); if (before) args.splice(args.indexOf('--before'), 1);
const low = args.includes('--low'); if (low) args.splice(args.indexOf('--low'), 1);
const [out = 'tools/verify/bamboo-wind-pics', only] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(out, sizeArg), { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? (process.platform === 'darwin' ? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell` : undefined)), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-bamboo-wind.html${before ? '?before' : low ? '?low' : ''}`);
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
    writeFileSync(join(out, sizeArg, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (!only) { // the motion strip: four frames of the arrival view, one second apart
    await evalIn(tab, 'window.__shot("spawn")');
    for (let k = 1; k <= 4; k++) {
      await evalIn(tab, 'window.__advance("spawn", 1)');
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, sizeArg, `strip-spawn-${k}.png`), Buffer.from(shot.data, 'base64'));
    }
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
