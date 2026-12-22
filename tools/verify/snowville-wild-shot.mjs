#!/usr/bin/env node
// Snowville wild animals: pictures of verify-snowville-wild.html in headless Chrome.
//   node tools/verify/snowville-wild-shot.mjs <out-dir> <before|after> [shot,shot | all] [WxH] [tier] [1 = reduced motion]
// before = the same page with ?wild=0 (the new animals hidden). Pictures are gitignored.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/snowville-wild-pics', which = 'after', only = 'all', dims = '960x540', tier = 'high', still = '0'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(out, which), { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', fs: { strict: false } }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-snowville-wild.html?wild=${which === 'before' ? 0 : 1}&size=${dims}&tier=${tier}&reduced=${still}`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 900e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  /** @type {string[]} */
  const all = await evalIn(tab, 'window.__spots');
  const pick = only === 'all' ? all : only.split(',');
  for (const name of pick) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const phone = name.startsWith('phone');
    if (phone) await tab.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    if (phone) await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    writeFileSync(join(out, which, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${which}/${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
