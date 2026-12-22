#!/usr/bin/env node
// The nature kit's animals: takes the pictures of verify-nature-animals.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/nature-animals-shot.mjs <out-dir> [shot,shot | all | stage | alpine | list] [WxH] [--root <checkout>] [--tag <suffix>]
// stage = the lineups, close-ups, silhouettes and motion strips; alpine = the proving world, each spot with the kit ("-after") and without ("-before").
// --root: serve another checkout (a copy of main, with this page copied in) so "-before" is main's own world; --tag adds a suffix to the file names.
// The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card. Chrome: scripts/chromepath.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const argv = process.argv.slice(2), flag = (/** @type {string} */ n) => { const i = argv.indexOf(n); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const root = flag('--root'), tag = flag('--tag') ?? '';
const ROOT = root ? resolve(root) : resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/nature-animals-pics', only = 'all', dims = '1280x800'] = argv;
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', fs: { strict: false } }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-nature-animals.html`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 600e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  /** @type {string[]} */
  const all = await evalIn(tab, 'window.__spots');
  if (only === 'list') console.log(all.join(','));
  const pick = only === 'list' ? [] : only === 'all' ? all : only === 'stage' ? all.filter((n) => !/-(after|before)$/.test(n)) : only === 'alpine' ? all.filter((n) => /-(after|before)$/.test(n)) : only.split(',');
  for (const name of pick) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}${tag}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
