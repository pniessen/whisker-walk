#!/usr/bin/env node
// Snowville water and weather pass: pictures of verify-snowville-water.html in headless Chrome. The fifth argument 'before' stubs the new pond module (the world as on main).
//   node tools/verify/snowville-water-shot.mjs <out-dir> <shot,shot> <WxH> before|after [tier]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out, only, dims = '960x540', which = 'after', tier = 'high'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const stub = { name: 'snowville-pond-stub', enforce: /** @type {'pre'} */ ('pre'), load(/** @type {string} */ id) { return which === 'before' && id.split('?')[0].endsWith('/snowvillepond.js') ? 'export function drawPondWeather() {}' : null; } };
const server = await createServer({ root: ROOT, plugins: [stub], server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-snowville-water.html?size=${dims}&tier=${tier}`);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  const end = Date.now() + 290e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`never ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only.split(',')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name}`, JSON.stringify(await evalIn(tab, 'window.__info')));
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
