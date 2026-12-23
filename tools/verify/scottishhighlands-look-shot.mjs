#!/usr/bin/env node
// Scottish Highlands look pass: takes the pictures of verify-scottishhighlands-look.html on its own dev server, in headless Chrome (never a desktop screenshot).
//   node tools/verify/scottishhighlands-look-shot.mjs <out-dir> [spot,spot|all] [1280x800]
// The pictures are gitignored. Software GL (SwiftShader) where there is no graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs'; // the headless shell when present: never the installed Chrome app

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [out = 'tools/verify/scottishhighlands-look-pics', only, dims = '1280x800'] = process.argv.slice(2);
const [w, h] = dims.split('x').map(Number);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });

const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = `${server.resolvedUrls?.local[0]}tools/verify/verify-scottishhighlands-look.html`;
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
try {
  const tab = await openTab(chrome.port, url);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await tab.send('Page.reload');
  const end = Date.now() + 120e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
    if (Date.now() > end) throw new Error(`the page never got ready\n${errors.join('\n')}`);
    await sleep(500);
  }
  /** @type {[string, string][]} */ const sheet = [];
  for (const name of only && only !== 'all' ? only.split(',') : await evalIn(tab, 'window.__spots')) {
    await evalIn(tab, `window.__shot(${JSON.stringify(name)})`);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${dims}.png`), Buffer.from(shot.data, 'base64'));
    sheet.push([name, shot.data]);
    console.log(`shot ${name} ${JSON.stringify(await evalIn(tab, 'window.__stats()'))}`);
    if (process.argv[5] === 'split') console.log(`  ${await evalIn(tab, 'window.__split()')}`);
  }
  // one sheet of them all, labelled, four across (six on a phone's tall pictures)
  const cols = w < 500 ? 6 : 3, cw = w < 500 ? 260 : 520, ch = Math.round((cw * h) / w) + 22, rows = Math.ceil(sheet.length / cols);
  await tab.send('Emulation.setDeviceMetricsOverride', { width: cols * cw, height: rows * ch, deviceScaleFactor: 1, mobile: false });
  const html = `<body style="margin:0;background:#222;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(${cols},${cw}px)">${sheet.map(([n, d]) => `<figure style="margin:0;height:${ch}px">${n}<br><img width="${cw - 4}" src="data:image/png;base64,${d}"></figure>`).join('')}</body>`;
  await evalIn(tab, `document.open(), document.write(${JSON.stringify(html)}), document.close(), true`);
  await sleep(1000);
  const all = await tab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `sheet-${dims}.png`), Buffer.from(all.data, 'base64'));
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
