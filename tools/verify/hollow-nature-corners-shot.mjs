#!/usr/bin/env node
// Harvest Hollow nature corners: takes the pictures of verify-hollow-nature-corners.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/hollow-nature-corners-shot.mjs <out-dir> [spot,spot|all] [1280x800] [before|after] [high|low|lite]
// Same spots before and after (before hides only the new corners). The pictures are gitignored. Software GL where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/hollow-nature-corners-pics/after', only, dims = '1280x800', tag = 'after', tier = 'high'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const stub = join(ROOT, 'tools/verify/hollow-corners-none.mjs'); // before: the corners module is swapped for a stub (main's world exactly)
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error', plugins: tag === 'before' ? [{ name: 'no-corners', enforce: 'pre', resolveId: (/** @type {string} */ id) => (/hollowcorners\.js$/.test(id) ? stub : null) }] : [] });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-hollow-nature-corners.html?hollow=1&tier=${tier}${tag === 'before' ? '&before=1' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await tab.send('Page.reload');
  const end = Date.now() + 300e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
