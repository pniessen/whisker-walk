#!/usr/bin/env node
// Joins pictures into one contact sheet with headless Chrome (no ffmpeg or ImageMagick needed): a grid of small views, each with its name.
//   node tools/verify/redwoodfog-sheet.mjs <out.png> <cols> <cell-width> <pic.png> [pic.png ...]
// The pictures are gitignored (tools/verify/); this script is not.
import { writeFileSync, mkdtempSync, copyFileSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { findChrome, launchChrome, openTab } from '../../scripts/soak/chrome.mjs';

const [out, colsArg, cellArg, ...pics] = process.argv.slice(2);
const cols = Number(colsArg), cell = Number(cellArg), rows = Math.ceil(pics.length / cols);
const cellH = Math.round((cell * 800) / 1280) + 18;
const dir = mkdtempSync(join(tmpdir(), 'rfsheet-'));
const cells = pics.map((p, i) => { const f = `p${i}.png`; copyFileSync(resolve(p), join(dir, f)); return `<figure><img src="${f}"><figcaption>${basename(p)}</figcaption></figure>`; });
writeFileSync(join(dir, 'sheet.html'), `<!doctype html><style>body{margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:2px}figure{margin:0}img{width:${cell}px;display:block}figcaption{font:12px sans-serif;color:#eee;height:16px}</style>${cells.join('')}`);
const w = cols * cell + (cols - 1) * 2, h = rows * cellH + (rows - 1) * 2;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, `file://${join(dir, 'sheet.html')}`);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 1500));
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(out, w, h);
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
