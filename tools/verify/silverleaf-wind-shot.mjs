#!/usr/bin/env node
// Silverleaf wind and motion pass: takes the pictures of verify-silverleaf-wind.html on its own dev server, in headless Chrome.
//   node tools/verify/silverleaf-wind-shot.mjs <out-dir> [spot,spot|all] [WxH] [seconds,seconds]
// An out-dir ending in /before draws the life as it was before the pass; /still holds reduced motion. Same spots and seconds before and after; names are <spot>-t<seconds>-<WxH>.png. Gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/silverleaf-wind-and-motion-pics/after', only, dims = '1280x800', secs = '2'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const flag = /before\/?$/.test(out) ? '?before=1' : /still\/?$/.test(out) ? '?still=1' : '';
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-silverleaf-wind.html${flag}`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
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
  const spots = only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots');
  for (const t of secs.split(',').map(Number)) {
    for (const name of spots) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)}, ${t})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${name}-t${t}-${dims}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${name} t=${t} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
