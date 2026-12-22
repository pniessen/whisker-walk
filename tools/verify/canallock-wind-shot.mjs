#!/usr/bin/env node
// Canal Lock "wind and motion": takes the pictures of verify-canallock-wind.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/canallock-wind-shot.mjs <out-dir> [spot,spot|all] [WxH] [strip]
// Same spots before (main) and after (the branch). 'strip' = four frames one second apart of one path view. Pictures are gitignored. Software GL where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/canallock-wind-and-motion-pics/after', only, dims = '1280x800', strip = ''] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-canallock-wind.html${process.env.TIER ? '?tier=' + process.env.TIER : ''}${process.env.STILL ? '?still=1' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  tab.on('Runtime.consoleAPICalled', (/** @type {any} */ p) => { if (['error', 'warning'].includes(p.type)) errors.push(p.args.map((/** @type {any} */ a) => String(a.value ?? a.description).slice(0, 1500)).join(' ')); });
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join("\n")}`);
  if (process.argv[6]) { console.log(JSON.stringify(await evalIn(tab, process.argv[6]))); await sleep(500); writeFileSync(join(out, "eval.png"), Buffer.from((await tab.send("Page.captureScreenshot", { format: "png" })).data, "base64")); if (errors.length) console.log(errors.slice(0, 5).join("\n")); tab.close(); await chrome.stop(); await server.close(); process.exit(0); }
  const snap = async (/** @type {string} */ name, /** @type {number} */ t, /** @type {string} */ file) => {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)}, ${t})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${file}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${file} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  };
  if (strip) for (let k = 0; k < 4; k++) await snap(strip, 20 + k, `strip-${strip}-${k + 1}`);
  else for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) await snap(name, 14, name);
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
