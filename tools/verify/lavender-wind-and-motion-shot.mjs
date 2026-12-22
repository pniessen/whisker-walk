#!/usr/bin/env node
// Lavender Valley beauty pass "wind and motion": takes the pictures of verify-lavender-wind-and-motion.html on its own dev server, in headless Chrome.
//   node tools/verify/lavender-wind-and-motion-shot.mjs <out-dir> [spot,spot|all] [WxH]      (WW_TIER=low|lite for another quality tier)
// Same spots before and after. The pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/lavender-wind-and-motion-pics/after', only, dims = '1280x800', tierArg = process.env.WW_TIER] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const tier = tierArg ? `?tier=${tierArg}` : '';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-lavender-wind-and-motion.html${tier}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  tab.on('Runtime.consoleAPICalled', (/** @type {any} */ p) => { if (p.type === 'error' || p.type === 'warning') errors.push(p.args.map((/** @type {any} */ a) => a.value ?? a.description).join(' ').slice(0, 600)); });
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 280e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    const [spot, at] = name.split("@"); await evalIn(tab, `window.__shot(${JSON.stringify(spot)}, ${Number(at ?? 20)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name.replace("@", "-t")}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
