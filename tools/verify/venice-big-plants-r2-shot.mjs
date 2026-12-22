#!/usr/bin/env node
// Venice big plants r2: takes the pictures of verify-venice-big-plants-r2.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/venice-big-plants-r2-shot.mjs <out-dir> [spot,spot|all] [desktop|phone] [tier]
// Run it from a checkout of origin/main for the "before" pictures (copy this file and the page there). Pictures are gitignored. Software GL where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/venice-big-plants-r2-pics/after', only = 'all', device = 'desktop', tier = 'high'] = process.argv.slice(2);
const size = device === 'phone' ? { w: 390, h: 844 } : { w: 1180, h: 820 };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-venice-big-plants-r2.html?tier=${tier}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const suffix = `${device === 'phone' ? '-phone' : ''}${tier === 'high' ? '' : `-${tier}`}`;
  for (const name of only === 'all' ? await evalIn(tab, 'window.__spots') : only.split(',')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}${suffix}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name}${suffix} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
