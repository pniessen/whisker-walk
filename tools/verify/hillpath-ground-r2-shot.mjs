#!/usr/bin/env node
// The Long Hill slice 1: takes the pictures of verify-hillpath-ground-r2.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/hillpath-layout-shot.mjs <out-dir> [spot,spot]
// Same spots before and after. The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { existsSync } from 'node:fs';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const SHELL = join(homedir(), 'soak/chrome-headless-shell/chrome-headless-shell'); // the headless shell the soak boxes use, when there is one
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/hillpath-ground-texture-r2-pics', only, dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

// a fifth argument 'before': the world as on main (this pass's ground file swapped for a stub that draws nothing)
const stub = { name: 'hillpath-ground-stub', enforce: /** @type {'pre'} */ ('pre'), load(/** @type {string} */ id) { return process.argv[5] === 'before' && id.split('?')[0].endsWith('/hillpathgroundtex.js') ? 'export function drawGroundTexture() { return { meshes: [], tris: 0 }; }\nexport function groundTexLife(l) { return l; }' : null; } };
const server = await createServer({ root: ROOT, plugins: [stub], server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-hillpath-ground-r2.html`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? (existsSync(SHELL) ? SHELL : undefined)), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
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
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
