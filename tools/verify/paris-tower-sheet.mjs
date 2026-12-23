#!/usr/bin/env node
// A contact sheet of up to six tower pictures (3 by 2, 1200 px wide), drawn in headless Chrome from files under tools/verify/paris-tower-pics.
//   node tools/verify/paris-tower-sheet.mjs <out.png> name,name,... (names without .png)
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = '/tmp/tower-sheet.png', list = ''] = process.argv.slice(2);
const names = list.split(',').filter(Boolean).slice(0, 6);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = `${server.resolvedUrls?.local[0]}tools/verify/paris-tower-pics/`;
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1200, h: 520 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 520, deviceScaleFactor: 1, mobile: false });
  const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(3,400px);gap:0">${names.map((n) => `<div style="position:relative"><img src="${base}${n}.png" style="width:400px;height:250px;display:block"><span style="position:absolute;left:4px;top:2px;color:#fff;font:12px sans-serif;text-shadow:0 0 3px #000">${n}</span></div>`).join('')}</body>`;
  await evalIn(tab, `document.open();document.write(${JSON.stringify(html)});document.close();true`);
  for (let i = 0; i < 60 && !(await evalIn(tab, '[...document.images].every((i) => i.complete && i.naturalWidth > 0)')); i++) await sleep(500);
  const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`sheet ${out}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
