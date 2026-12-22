#!/usr/bin/env node
// The Gorge's wild animals: pictures of verify-gorge-animals.html in headless Chrome (pictures are gitignored).
//   node tools/verify/gorge-animals-shot.mjs <out-dir> <lite|high|low> <WxH> [spot,spot | all] [--still]
//   close views:  --close x,z,dist,height,camYaw   (the camera looks at x,z from that side; file name 'close')
// lite = no animals (main's Gorge). Chrome: scripts/chromepath.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const argv = process.argv.slice(2), flag = (/** @type {string} */ n) => { const i = argv.indexOf(n); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const evalArg = flag('--eval'), closeArg = flag('--close'), name = flag('--name') ?? 'close';
const still = argv.includes('--still'); if (still) argv.splice(argv.indexOf('--still'), 1);
const [out = 'tools/verify/gorge-wild-animals-pics', tier = 'high', dims = '1280x800', only = 'all'] = argv;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', fs: { strict: false } }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-gorge-animals.html`;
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
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  if (evalArg) { console.log(JSON.stringify(await evalIn(tab, evalArg))); tab.close(); await chrome.stop(); await server.close(); process.exit(0); }
  /** @type {string[]} */ const all = (await evalIn(tab, 'window.__spots')).filter((/** @type {string} */ n) => n !== 'close' && n !== 'wide' && n !== 'cat-on-path');
  const jobs = closeArg ? [[name, 'close']] : (only === 'all' ? all : only.split(',')).map((n) => [n, n]);
  for (const [file, spot] of jobs) {
    if (closeArg) { const [x, z, d, hg, cy] = closeArg.split(',').map(Number); await evalIn(tab, `window.__closeAt = [${x}, ${z}, ${d}, ${hg}]; window.__cy = ${cy}; true`); }
    console.log('animals at', await evalIn(tab, `window.__shot(${JSON.stringify(spot)}, ${JSON.stringify(tier)}, ${still}, ${closeArg ? closeArg.split(',')[0] : 0}, ${closeArg ? closeArg.split(',')[1] : 0})`));
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${file}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${file}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally { await chrome.stop(); await server.close(); }
process.exit(0);
