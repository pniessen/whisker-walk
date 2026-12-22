#!/usr/bin/env node
// Tulip Polder fallen petals: before/after pictures of verify-polder-ditch-petals.html in headless Chrome.
//   node tools/verify/polder-ditch-petals-shot.mjs [out-dir]   (writes before/after at 1280x800 and 390x844)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/polder-ditch-petals-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
try {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    for (const which of ['before', 'after']) {
      const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-polder-ditch-petals.html${which === 'before' ? '?before=1' : ''}`;
      const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
      try {
        const tab = await openTab(chrome.port, url);
        await tab.send('Runtime.enable');
        await tab.send('Page.enable');
        await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
        await tab.send('Page.reload');
        const end = Date.now() + 180e3;
        while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
          if (Date.now() > end) throw new Error('the page never got ready');
          await sleep(500);
        }
        const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${out}/${which}-${w}x${h}.png`, Buffer.from(shot.data, 'base64'));
      } finally { chrome.kill?.(); }
    }
  }
} finally { await server.close(); }
process.exit(0);
