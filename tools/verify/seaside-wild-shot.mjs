#!/usr/bin/env node
// Seaside wild animals pictures: node tools/verify/seaside-wild-shot.mjs <out-dir> <before|after> [WxH] [--root <checkout>]
// before = ?wild=0 (main's look). Gitignored pictures; software GL.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const argv = process.argv.slice(2);
const ri = argv.indexOf('--root'); const root = ri >= 0 ? argv.splice(ri, 2)[1] : null;
const ROOT = root ? resolve(root) : resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/seaside-wild-animals-pics', mode = 'after', dims = '1280x800'] = argv;
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const dir = join(out, mode); mkdirSync(dir, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', fs: { strict: false } }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-seaside-wild.html?wild=${mode === 'before' ? 0 : 1}`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable'); await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 600e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`never ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  await sleep(3000); // the lazy kit and textures settle
  for (const name of await evalIn(tab, 'window.__views')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(dir, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log('shot', name);
  }
  console.log('info', JSON.stringify(await evalIn(tab, 'window.__info()')));
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally { await chrome.stop(); await server.close(); }
process.exit(0);
