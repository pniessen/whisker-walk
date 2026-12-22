#!/usr/bin/env node
// Seaside birds and insects: pictures from the walk camera on verify-seaside.html?walk=1 (the walk's life and a cat), headless Chrome, software GL.
//   node tools/verify/seaside-birds-and-insects-shot.mjs <out-dir> [view,view] [WxH]
// Same views before and after; the pictures are gitignored (tools/verify/*-pics/).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/seaside-birds-and-insects-pics/after', only = 'all', dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
// [camera x, y, z, look x, y, z, cat x, cat z, cat yaw]: the cat's eye (0.7 m) on the boardwalk; the cat is parked out of sight unless the view has it
const AWAY = [60, 60, 0];
const VIEWS = /** @type {Record<string, number[]>} */ ({
  arrival: [18, 0.7, 42, 14, 0.2, 36, ...AWAY],
  walk1: [16.5, 0.7, 34, 12, 0.2, 28, ...AWAY],
  walk2: [16.5, 0.7, 26, 11, 0.2, 20, ...AWAY],
  close: [16.4, 0.45, 38.0, 13.4, 0.4, 37.6, ...AWAY],
  walk3: [17.4, 0.7, 37.5, 14.5, 0.3, 31.5, ...AWAY],
  catview: [17.6, 1.5, 36.6, 20.2, 0.5, 31.0, 20.2, 30.2, 0],
});
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-seaside.html?walk=1`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'typeof window.__life === "function"').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  // walk-time 8 s: the flock's and the insects' clocks a little way in, so the birds are where a player would find them
  for (const name of only === 'all' ? Object.keys(VIEWS) : only.split(',')) {
    const v = VIEWS[name];
    await evalIn(tab, `window.__cat(${v[6]}, ${v[7]}, ${v[8] ?? 0})`);
    await evalIn(tab, `window.__life(8, ${v[6]}, ${v[7]})`);
    await evalIn(tab, `window.__cam(${v.slice(0, 6).join(',')}, ${JSON.stringify(name)})`);
    await sleep(300);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${out}/${name}-${dims}.png`, Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
