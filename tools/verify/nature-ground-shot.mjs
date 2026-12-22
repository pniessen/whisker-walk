#!/usr/bin/env node
// Nature kit, ground: the pictures of verify-nature-ground.html (every ground and the dressing beside the cat, near and at 12 m, a strip of six frames of a slow walk) or, with --page alpine or
// --page dunes, of verify-nature-ground-world.html (the proving world from the cat's eye and wide, for the before/after: run it on origin/main with --tag before). On its own dev server,
// in headless Chrome (never a desktop screenshot). The pictures are gitignored (tools/verify/nature-ground-pics/).
//   node tools/verify/nature-ground-shot.mjs [out-dir] [spot,spot] [--size 1280x800] [--page kit|alpine|dunes] [--tag name] [--query grain=0.5]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
/** @param {string} flag @param {string} fallback */
const take = (flag, fallback) => { const i = args.indexOf(flag); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const sizeArg = take('--size', '1280x800'), page = take('--page', 'kit'), tag = take('--tag', ''), query = take('--query', '');
const [out = 'tools/verify/nature-ground-pics', only] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(join(out, sizeArg), { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? (process.platform === 'darwin' ? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell` : undefined)), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}tools/verify/verify-nature-ground${page === 'kit' ? '' : '-world'}.html?${page === 'kit' ? '' : `world=${page}&`}${query}`);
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
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, sizeArg, `${tag ? `${tag}-` : ''}${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
