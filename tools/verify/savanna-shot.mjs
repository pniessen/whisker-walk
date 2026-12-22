#!/usr/bin/env node
// Sunset Savanna slice 1: takes the pictures of verify-savanna.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/savanna-shot.mjs <out-dir> [spot,spot] [--size 1280x800] [--throwaway 60]
// Software GL (SwiftShader) where there is no graphics card, so the throwaway's frame times are a relative figure, not an iPad's.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const flag = (/** @type {string} */ name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const sizeArg = flag('--size') ?? '1280x800';
const throwaway = flag('--throwaway');
const quality = flag('--quality'); // 'low' | 'lite': builds the place on that tier
const page = flag('--page') ?? 'verify-savanna.html'; // verify-savanna-story.html: slice 3's story (it needs ?savanna=1)
const nature0 = args.indexOf('--nature0') >= 0; if (nature0) args.splice(args.indexOf('--nature0'), 1); // --nature0: the water and weather pass left out (before pictures)
const bareIdx = args.indexOf('--bare'); // --bare: the bottom rung's look (every other cut-out, no far dots)
if (bareIdx >= 0) args.splice(bareIdx, 1);
const beforeIdx = args.indexOf('--before'); // --before: hide the ground skin (the world as main has it)
if (beforeIdx >= 0) args.splice(beforeIdx, 1);
const [out ='tools/verify/savanna-layout-pics', only] = args;
const [w, h] = sizeArg.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/${page}?savanna=1${bareIdx >= 0 ? '&bare=1' : ''}${beforeIdx >= 0 ? '&before=1' : ''}${quality ? `&quality=${quality}` : ''}${nature0 ? '&nature=0' : ''}`;
const chrome = await launchChrome({ chrome: findChrome(pickChrome()), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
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
  if (throwaway) console.log(`throwaway ${JSON.stringify(await evalIn(tab, `window.__throwaway(${Number(throwaway)})`))}`);
  else {
    for (const name of only ? only.split(',') : await evalIn(tab, 'window.__spots')) {
      await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${name}-${w}x${h}.png`), Buffer.from(shot.data, 'base64'));
      console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    }
  }
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
