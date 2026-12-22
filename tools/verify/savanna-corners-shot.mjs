#!/usr/bin/env node
// Sunset Savanna nature corners: pictures in headless Chrome on the page's own dev server.
//   node tools/verify/savanna-corners-shot.mjs <out-dir> [--size 1280x800] [--quality low] [--reduced] [--views name:x,z,deg,y,close;...]
// Software GL: slow while other jobs run. One page load, several camera positions.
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
const quality = flag('--quality');
const viewsArg = flag('--views');
const reduced = bool('--reduced');
const nocorners = bool('--nocorners');
const [out = 'tools/verify/savanna-nature-corners-pics/after'] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

// name: x, z, view degrees (0 looks north, 90 west), cat y, close (metres ahead; 0 is the follow camera with the cat)
const DEFAULT = 'arrival:-40,45,40,0,0;arrival-ne:-40,45,-45,0,0;spur:-32,37,-45,0,0;spur-far:-26,31,-45,0,0';
const views = (viewsArg ?? DEFAULT).split(';').map((v) => { const [name, rest] = v.split(':'); return [name, ...rest.split(',').map(Number)]; });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-savanna-corners.html?savanna=1${quality ? `&quality=${quality}` : ''}${reduced ? '&reduced=1' : ''}${nocorners ? '&nocorners=1' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await tab.send('Page.reload');
  const end = Date.now() + 280e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const [name, x, z, deg, y, close] of views) {
    await evalIn(tab, `window.__shot(${x}, ${z}, ${deg}, ${y}, ${close})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
