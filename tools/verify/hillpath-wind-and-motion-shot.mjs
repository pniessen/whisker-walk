#!/usr/bin/env node
// The Long Hill, wind and motion beauty pass: takes the pictures of verify-hillpath-wind-and-motion.html in headless Chrome on its own dev server (mode before = the pass's file stubbed out).
//   node tools/verify/hillpath-wind-and-motion-shot.mjs <out-dir> [spot,spot|all] [WxH] [before|after] [windSecondsBeforeShots] [strip:spot]
// Same spots before and after. The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
// With strip:<spot> it takes four frames of that spot one second apart (strip-<spot>-0..3) after the single pictures.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const SHELL = join(homedir(), 'soak/chrome-headless-shell/chrome-headless-shell');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/hillpath-wind-and-motion-pics', only, dims = '1280x800', mode = 'after', secs = '12', strip] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const alias = mode === 'before' ? [{ find: /^.*\/hillpathwind\.js$/, replacement: join(ROOT, 'tools/verify/hillpath-wind-and-motion-stub.js') }] : [];
const server = await createServer({ root: ROOT, resolve: { alias }, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-hillpath-wind-and-motion.html`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? (existsSync(SHELL) ? SHELL : undefined)), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 240e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  await evalIn(tab, `window.__advance(${Number(secs)})`);
  const snap = async (/** @type {string} */ spot, /** @type {string} */ file) => {
    await evalIn(tab, `window.__shot(${JSON.stringify(spot)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${file}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${file} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  };
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) await snap(name, name);
  if (strip) {
    for (const spot of strip.replace(/^strip:/, '').split(',')) for (let i = 0; i < 4; i++) { await snap(spot, `strip-${spot}-${i}`); await evalIn(tab, 'window.__advance(1)'); }
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
