#!/usr/bin/env node
// Shared trees: the pictures of verify-shared-trees.html, old trees and new, in each world, from the walk camera and the cat's eye (and wide), at 1280x800 and 390x844.
// On its own dev server, in headless Chrome (never a desktop screenshot). The pictures are gitignored (tools/verify/shared-trees-pics/).
//   node tools/verify/shared-trees-shot.mjs [out-dir] [world,world] [--trees old,new] [--sizes 1280x800,390x844] [--views walk,eye,wide] [--tier high|low]
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
/** @param {string} flag @param {string} fallback */
const take = (flag, fallback) => { const i = args.indexOf(flag); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const treesArg = take('--trees', 'old,new'), sizesArg = take('--sizes', '1280x800,390x844'), viewsArg = take('--views', 'walk,eye,wide'), tier = take('--tier', 'high'), holiday = take('--holiday', '');
const [out = 'tools/verify/shared-trees-pics', only] = args;
const worlds = only ? only.split(',') : ['park', 'woods', 'pines', 'river', 'farm', 'neighborhood', 'seaside', 'castlehill', 'lineup'];
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
try {
  for (const size of sizesArg.split(',')) {
    const [w, h] = size.split('x').map(Number);
    mkdirSync(join(out, size), { recursive: true });
    for (const world of worlds) {
      for (const trees of treesArg.split(',')) {
        const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? (process.platform === 'darwin' ? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell` : undefined)), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
        try {
          const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-shared-trees.html?world=${world}&trees=${trees}&tier=${tier}${holiday ? `&holiday=${holiday}` : ''}`;
          const tab = await openTab(chrome.port, url);
          const errors = /** @type {string[]} */ ([]);
          tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
          await tab.send('Runtime.enable');
          await tab.send('Page.enable');
          await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
          await tab.send('Page.reload');
          const end = Date.now() + 240e3;
          while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
            if (Date.now() > end) throw new Error(`${world} ${trees}: the page never got ready\n${errors.join('\n')}`);
            await sleep(500);
          }
          for (const view of viewsArg.split(',')) {
            await evalIn(tab, `window.__shot(${JSON.stringify(view)})`);
            const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
            writeFileSync(join(out, size, `${world}${holiday ? `-${holiday}` : ''}-${trees}-${view}${tier === 'high' ? '' : `-${tier}`}.png`), Buffer.from(shot.data, 'base64'));
            const stats = JSON.stringify(await evalIn(tab, 'window.__stats()'));
            console.log(`${size} ${world} ${trees} ${view} ${stats}`);
            appendFileSync(join(out, 'stats.txt'), `${size} ${world} ${trees} ${view} ${tier} ${stats}\n`);
          }
          if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
          tab.close();
        } finally {
          await chrome.stop();
        }
      }
    }
  }
} finally {
  await server.close();
}
process.exit(0);
