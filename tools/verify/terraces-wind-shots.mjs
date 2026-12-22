#!/usr/bin/env node
// Andean Terraces wind and motion: the pictures of verify-terraces-wind.html on its own dev server, in the headless Chrome shell (never a desktop screenshot; terraces-shots.mjs is the model).
//   node tools/verify/terraces-life-shots.mjs [out-dir] [spot,spot] [--size 1280x800]
// The pictures are gitignored (tools/verify/ holds none in git). Software GL where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const i = args.indexOf('--size');
const sizeArg = i < 0 ? '1280x800' : args.splice(i, 2)[1];
const [out = 'tools/verify/terraces-wind-and-motion-pics', only] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
for (const m of ['before', 'after']) mkdirSync(join(out, m), { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-terraces-wind.html`);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await tab.send('Page.reload');
  const end = Date.now() + 180e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    for (const mode of ['before', 'after']) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)}, ${JSON.stringify(mode)})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, mode, `${name}-${sizeArg}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${mode}-${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
  }
  if (!only) for (const mode of ['before', 'after']) for (let k = 0; k < 4; k++) {
    await evalIn(tab, `window.__shot('path-bridge', ${JSON.stringify(mode)}, window.__gustT + ${k})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, mode, `strip-${k}-${sizeArg}.png`), Buffer.from(shot.data, 'base64'));
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
