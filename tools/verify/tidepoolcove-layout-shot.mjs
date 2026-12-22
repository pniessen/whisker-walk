#!/usr/bin/env node
// Tidepool Cove slice 1: takes the pictures of verify-tidepoolcove-layout.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/tidepoolcove-layout-shot.mjs <out-dir> [spot,spot|all] [WxH] [level,level]
// The tide level (0 low water .. 1 high) is the page's ?level=. The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/tidepoolcove-layout-pics', only, dims = '1280x800', levels = '0,1'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = `${server.resolvedUrls?.local[0]}tools/verify/verify-tidepoolcove-layout.html`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  for (const level of levels.split(',')) {
    const tab = await openTab(chrome.port, `${base}?level=${level}`);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
    await tab.send('Page.reload');
    const end = Date.now() + 120e3;
    while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
      if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
      await sleep(500);
    }
    for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${name}-tide${level}-${dims}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${name} tide ${level} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
    if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
    tab.close();
  }
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
