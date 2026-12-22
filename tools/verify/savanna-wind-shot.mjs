#!/usr/bin/env node
// Sunset Savanna wind and motion: pictures in headless Chrome on the page's own dev server.
//   node tools/verify/savanna-wind-shot.mjs <out-dir> [--size 1280x800] [--reduced] [--spots a,b] [--t 12] [--strip spot]
// --strip spot: four frames of one spot, one second apart (t, t+1, t+2, t+3). Software GL: slow while other jobs run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const flag = (/** @type {string} */ name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const bool = (/** @type {string} */ name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const sizeArg = flag('--size') ?? '1280x800';
const spotsArg = flag('--spots');
const t0 = Number(flag('--t') ?? 12);
const strip = flag('--strip');
const reduced = bool('--reduced');
const [out = 'tools/verify/savanna-wind-pics'] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-savanna-wind.html?savanna=1${reduced ? '&reduced=1' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const jobs = strip ? [0, 1, 2, 3].map((k) => [strip, t0 + k, `${strip}-strip${k}`]) : (spotsArg ? spotsArg.split(',') : await evalIn(tab, 'window.__spots')).map((/** @type {string} */ n) => [n, t0, n]);
  for (const [name, t, file] of jobs) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)}, ${t})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${file}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${file} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
