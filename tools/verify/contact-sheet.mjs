#!/usr/bin/env node
// A contact sheet of before (left) and after (right) pictures, 1200 px wide, in headless Chrome.
//   node tools/verify/contact-sheet.mjs <pics-dir> <out.png> name,name,...
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome, launchChrome, openTab } from '../../scripts/soak/chrome.mjs';

const [dir, out, names = ''] = process.argv.slice(2);
const list = names.split(',').filter(Boolean);
const img = (/** @type {string} */ side, /** @type {string} */ n) => `data:image/png;base64,${readFileSync(join(dir, side, `${n}.png`)).toString('base64')}`;
const rows = list.map((n) => `<div class=r><img src="${img('before', n)}"><img src="${img('after', n)}"></div>`).join('');
const html = `<!doctype html><style>body{margin:0;background:#222}.r{display:flex;gap:4px;margin-bottom:4px}img{width:598px;height:auto;display:block}</style>${rows}`;
const file = join(dir, '_sheet.html');
writeFileSync(file, html);
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1200, h: 400 });
try {
  const tab = await openTab(chrome.port, `file://${join(process.cwd(), file)}`);
  await tab.send('Page.enable');
  await new Promise((r) => setTimeout(r, 1500));
  const m = await tab.send('Page.getLayoutMetrics');
  const shot = await tab.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1200, height: Math.ceil(m.cssContentSize.height), scale: 1 } });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
