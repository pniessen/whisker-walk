#!/usr/bin/env node
// Before and after, side by side: takes pictures made by nature-plants-shot.mjs with two tags (say B-high and A-high) and lays each view's pair in a row (before left, after right), one sheet per
// list of views, in headless Chrome (never a desktop screenshot). The sheets are gitignored like every picture under tools/verify.
//   node tools/verify/nature-sidebyside.mjs <dir> <before-tag> <after-tag> <view,view,...> <out.png>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir, before, after, views, out] = process.argv.slice(2);
if (!out) { console.log('usage: nature-sidebyside.mjs <dir> <before-tag> <after-tag> <view,view,...> <out.png>'); process.exit(1); }
const names = views.split(','), W = 1280, rowH = 400, H = names.length * rowH + 30;
const src = (/** @type {string} */ tag, /** @type {string} */ v) => `data:image/png;base64,${readFileSync(join(dir, `${tag}-${v}.png`)).toString('base64')}`;
const cell = 'position:relative;width:640px;height:400px;overflow:hidden', label = 'position:absolute;left:8px;top:6px;font:600 15px system-ui,sans-serif;color:#fff;background:#0009;padding:2px 8px;border-radius:4px';
const rows = names.map((v) => `<div style="display:flex">${[[before, 'before'], [after, 'after']].map(([t, w]) => `<div style="${cell}"><img src="${src(t, v)}" style="width:640px;height:400px"><span style="${label}">${w}: ${v}</span></div>`).join('')}</div>`).join('');
const html = `<body style="margin:0;background:#222"><div style="height:30px;font:600 17px system-ui,sans-serif;color:#fff;padding:5px 10px;box-sizing:border-box">${before} | ${after}</div>${rows}</body>`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: W, h: H });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const { frameTree } = await tab.send('Page.getFrameTree');
  await tab.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
  await evalIn(tab, 'Promise.all([...document.images].map((i) => i.decode()))');
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`wrote ${out}`);
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
