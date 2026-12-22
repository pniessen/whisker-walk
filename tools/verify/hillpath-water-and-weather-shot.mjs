#!/usr/bin/env node
// The Long Hill, water and weather beauty pass: takes the pictures of verify-hillpath-water-and-weather.html (mode before: ?off=1) on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/hillpath-water-and-weather-shot.mjs <out-dir> [spot,spot] [WxH] [before|after] [live]
// Same spots before and after ("live": the weather runs 45 s of the walk's clock first, so leaves are in the air). The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const SHELL = join(homedir(), 'soak/chrome-headless-shell/chrome-headless-shell');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/hillpath-water-and-weather-pics', only, dims = '1280x800', mode = 'after', live] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const query = [mode === 'before' ? 'off=1' : '', live === 'live' ? 'live=1' : ''].filter(Boolean).join('&');
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-hillpath-water-and-weather.html${query ? `?${query}` : ''}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? (existsSync(SHELL) ? SHELL : undefined)), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}${live === 'live' ? '-live' : ''}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
