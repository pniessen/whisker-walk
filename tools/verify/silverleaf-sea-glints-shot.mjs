#!/usr/bin/env node
// Greece sea glints: before (?glints=0) and after pictures, in headless Chrome. node tools/verify/silverleaf-sea-glints-shot.mjs <out-dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/silverleaf-sea-glints-pics';
mkdirSync(out, { recursive: true });
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
try {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    for (const [tag, qs] of [['before', '?glints=0'], ['after', '']]) {
      const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
      try {
        const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-silverleaf-sea-glints.html${qs}`);
        await tab.send('Runtime.enable'); await tab.send('Page.enable');
        await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
        await tab.send('Page.reload');
        const end = Date.now() + 180e3;
        while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) { if (Date.now() > end) throw new Error('never ready'); await sleep(500); }
        const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(out, `${tag}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
        console.log('shot', tag, w, h);
        tab.close();
      } finally { await chrome.stop(); }
    }
  }
} finally { await server.close(); }
process.exit(0);
