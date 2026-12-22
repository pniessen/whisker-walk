#!/usr/bin/env node
// Mean brightness of each before/after picture pair (same file names), decoded in headless Chrome (this machine may not run python). Prints each pair's change in percent and how many are over 2%.
//   WW_CHROME=... node tools/verify/wattle-brightness.mjs tools/verify/wattle-light-and-color-pics [1280x800]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir, size = '1280x800'] = process.argv.slice(2);
const names = readdirSync(join(dir, 'before', size)).filter((n) => n.endsWith('.png'));
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 400, h: 300 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable');
  const mean = async (/** @type {string} */ file) => evalIn(tab, `(async () => { const img = new Image(); img.src = 'data:image/png;base64,${readFileSync(file).toString('base64')}'; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; return s / (d.length / 4); })()`, { awaitPromise: true });
  let over = 0;
  for (const n of names) {
    const a = await mean(join(dir, 'before', size, n)), b = await mean(join(dir, 'after', size, n));
    const pct = ((b - a) / a) * 100;
    if (Math.abs(pct) > 2) over++;
    console.log(`${n.padEnd(24)} before ${a.toFixed(2)} after ${b.toFixed(2)} change ${pct.toFixed(2)}%`);
  }
  console.log(`over 2%: ${over}`);
} finally { await chrome.stop(); }
process.exit(0);
