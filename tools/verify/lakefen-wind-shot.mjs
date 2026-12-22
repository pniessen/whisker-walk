#!/usr/bin/env node
// Lake and Fen wind and motion pass: pictures of verify-lakefen-wind.html on its own dev server, in headless Chrome. Each spot is taken at the given seconds (default 6 and 10.7: a strip of
// moments in one page load; time only runs forward).
//   WW_CHROME=... node tools/verify/lakefen-wind-shot.mjs <out-dir> [spot,spot|all] [WxH] [?query] [sec,sec,...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/lakefen-wind-and-motion-pics/after', only, dims = '1280x800', query = '', secs = '6,10.7'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const times = secs.split(',').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-lakefen-wind.html${query}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 180e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  const spots = only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots');
  for (const t of times) { // time runs forward only: every spot at this moment, then the next moment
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
