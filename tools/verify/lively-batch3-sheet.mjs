#!/usr/bin/env node
// Contact sheet of pictures from lively-batch3-shot.mjs: top row before, bottom row after, 400 px each.
//   node tools/verify/lively-batch3-sheet.mjs <pics-dir> <out.png> world-spot [world-spot ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir, out, ...names] = process.argv.slice(2);
const img = (/** @type {string} */ n, /** @type {string} */ tag) => `<img width=400 height=250 src="data:image/png;base64,${readFileSync(join(dir, `${n}-${tag}.png`)).toString('base64')}">`;
const html = `<body style="margin:0;background:#000;line-height:0;width:${names.length * 400}px">${['before', 'after'].map((t) => names.map((n) => img(n, t)).join('')).join('')}</body>`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: names.length * 400, h: 500 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable');
  await evalIn(tab, `document.open();document.write(${JSON.stringify(html)});document.close()`);
  await new Promise((r) => setTimeout(r, 1500));
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
