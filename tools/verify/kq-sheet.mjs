#!/usr/bin/env node
// A contact sheet: before (left) and after (right) of the named views, 1200 px wide.  node tools/verify/kq-sheet.mjs <pics-dir> <size> <out.png> view,view,view
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir, size, out, views] = process.argv.slice(2);
const names = views.split(',');
const root = resolve(dir);
const tile = size === '390x844' ? 295 : 590;
const html = `<body style="margin:0;background:#222;width:1200px"><style>div{display:flex;gap:4px;margin-bottom:4px}img{width:${tile}px;height:auto}</style>${names.map((n) => `<div><img src="file://${root}/before/${n}-${size}.png"><img src="file://${root}/after/${n}-${size}.png"></div>`).join('')}</body>`;
const page = `${root}/sheet.html`;
writeFileSync(page, html);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: undefined });
try {
  const tab = await openTab(chrome.port, `file://${page}`);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(1500);
  const h = await evalIn(tab, 'document.body.scrollHeight');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: h, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  tab.close();
} finally { await chrome.stop(); }
process.exit(0);
