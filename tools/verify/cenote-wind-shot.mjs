#!/usr/bin/env node
// Cenote Pueblo slice 2 (the life): takes the pictures of verify-cenote-life.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/venice-beauty-shot.mjs <out-dir> [spot,spot]
// Same spots before and after. The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/cenote-life-pics', only, dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-cenote-wind.html${process.argv[5] ?? ''}`; // argv[5]: '?before' drops the layer
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  tab.on('Runtime.consoleAPICalled', (/** @type {any} */ p) => { if (['error', 'warning'].includes(p.type)) errors.push(`console.${p.type}: ${(p.args ?? []).map((/** @type {any} */ a) => a.value ?? a.description).join(' ').slice(0, 600)}`); });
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
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    if (process.argv[6] === name) for (let k = 1; k <= 3; k++) { await evalIn(tab, 'window.__advance(1)'); const f = await tab.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${name}-strip${k}-${dims}.png`), Buffer.from(f.data, 'base64')); }
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  for (const spec of (process.argv[7] ?? '').split(';').filter(Boolean)) { // 'i:f:yaw;...' close views of one falling leaf
    const [i, f, yaw] = spec.split(':').map(Number);
    console.log(`leaf ${spec} ${JSON.stringify(await evalIn(tab, `window.__leaf(${i}, ${f}, ${yaw})`))}`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `leaf-${i}-${String(f).replace('.', '_')}-${dims}.png`), Buffer.from(shot.data, 'base64'));
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
