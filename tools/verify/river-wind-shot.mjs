#!/usr/bin/env node
// River wind and motion: takes the pictures of verify-river-wind.html on its own dev server, in headless Chrome.
//   node tools/verify/river-wind-shot.mjs <out-dir> <before|after> [dims 1280x800] [spots JSON or "all"] [extra query, e.g. tier=low]
// Same spots before and after at the same walk second; then a strip of four frames one second apart (strip-<spot>-1..4). Pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/river-wind-and-motion-pics', mode = 'after', dims = '1280x800', spots = 'all', extra = ''] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const dir = join(out, mode);
mkdirSync(dir, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const q = [mode === 'before' ? 'before=1' : '', spots !== 'all' && spots.startsWith('{') ? `spots=${encodeURIComponent(spots)}` : '', extra].filter(Boolean).join('&');
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-river-wind.html?${q}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 280e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const save = async (/** @type {string} */ name, /** @type {string} */ file = name) => {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(dir, `${file}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${file} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  };
  const names = /** @type {string[]} */ (await evalIn(tab, 'window.__spots'));
  console.log(JSON.stringify(await evalIn(tab, 'window.__leaves()')));
  await evalIn(tab, 'window.__advance(12)');
  for (const name of names) await save(name);
  if (!process.env.NO_STRIP) for (const spot of names.slice(0, 2)) for (let i = 1; i <= 4; i++) { if (i > 1) await evalIn(tab, 'window.__advance(1)'); await save(spot, `strip-${spot}-${i}`); }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
