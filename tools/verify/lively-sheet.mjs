#!/usr/bin/env node
// Lively layer: lays saved pictures out on one contact sheet (three across, 400 px each), in headless Chrome.
//   node tools/verify/lively-sheet.mjs <out.png> <picture> [picture...]   (paths relative to the repository root)
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out, ...pics] = process.argv.slice(2);
const rows = Math.ceil(pics.length / 3);
const size = { w: 1200, h: rows * 270 };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/lively-sheet.html?p=${encodeURIComponent(pics.join(','))}`);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 60e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error('the sheet never loaded');
    await sleep(300);
  }
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
