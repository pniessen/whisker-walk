#!/usr/bin/env node
// Venice: one picture of the real walk at ?venice=1, and any page error (the whole game, not the picture page). Slow without a graphics card (minutes).
//   node tools/verify/venice-beauty-game.mjs <out.png>
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 960, h: 640 });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}?venice=1`);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  tab.on('Runtime.consoleAPICalled', (/** @type {any} */ p) => { if (p.type === 'error') errors.push(p.args.map((/** @type {any} */ a) => a.value ?? a.description).join(' ')); });
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ww?.session ? true : (document.getElementById("btn-start")?.click(), false)').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the walk never started\n${errors.join('\n')}`);
    await sleep(1000);
  }
  await sleep(8000);
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(process.argv[2] ?? 'tools/verify/venice-beauty-1-pics/game.png', Buffer.from(shot.data, 'base64'));
  console.log(errors.length ? `page errors:\n${errors.slice(0, 8).join('\n')}` : 'no page errors');
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
