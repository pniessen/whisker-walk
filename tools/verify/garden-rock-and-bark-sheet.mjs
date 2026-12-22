#!/usr/bin/env node
// Joins before/after pictures into one contact sheet (headless Chrome, no image package). Left = main, right = this branch.
//   node tools/verify/garden-rock-and-bark-sheet.mjs <pics-dir> <out.png> <name,name,...> [WxH=960x600] [cellWidth=600]
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir, out, names = '', dims = '960x600', cell = '600'] = process.argv.slice(2);
const cw = Number(cell), [pw, ph] = dims.split('x').map(Number), ch = Math.round((cw * ph) / pw);
const base = resolve(dir);
const rows = names.split(',').map((n) => ['before', 'after'].map((s) => `<img src="file://${base}/${s}/${n}-${dims}.png" width="${cw}" height="${ch}">`).join(''));
const html = `<body style="margin:0;background:#222;line-height:0">${rows.map((r) => `<div style="white-space:nowrap">${r}</div>`).join('')}</body>`;
const tmp = mkdtempSync(join(tmpdir(), 'sheet-'));
const page = join(tmp, 'sheet.html');
writeFileSync(page, html);
const size = { w: cw * 2, h: ch * rows.length };
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, ...size });
try {
  const tab = await openTab(chrome.port, `file://${page}`);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 1500));
  await evalIn(tab, 'Promise.all([...document.images].map((i) => i.decode()))');
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('wrote', out, size.w + 'x' + size.h);
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
