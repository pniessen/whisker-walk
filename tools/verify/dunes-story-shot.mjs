#!/usr/bin/env node
// Dune Oasis slice 4 (the story): takes the pictures of verify-dunes-story.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/dunes-story-shot.mjs <out-dir> [spot,spot|all] [WxH]
// The spots are in story order (the story only moves forward); a few also get a "before" picture of the same spot without the story. The pictures are gitignored.
// Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/dunes-story-pics', only, dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const size = { w, h };
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-dunes-story.html`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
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
  const all = await evalIn(tab, 'window.__spots');
  const before = await evalIn(tab, 'window.__before');
  const want = only && only !== 'all' ? only.split(',') : all;
  for (const [n, name] of all.entries()) { // (every spot is played, in order, so the story is where the spot needs it; only the wanted ones are kept)
    const keep = want.includes(name);
    if (keep && before.includes(name)) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)}, false)`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${String(n).padStart(2, '0')}-${name}-before-${dims}.png`), Buffer.from(shot.data, 'base64'));
    }
    await evalIn(tab, `window.__shot(${JSON.stringify(name)}, true)`);
    if (!keep) continue;
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${String(n).padStart(2, '0')}-${name}-after-${dims}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
