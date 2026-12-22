#!/usr/bin/env node
// Pictures of the walk-around 3-D map with and without ?landscape=1, in headless Chrome (never a desktop screenshot): arrival,
// the whole map, each region from the air, two phone views; and a contact sheet of them (ffmpeg). Own dev server, stopped at the end.
//   node tools/verify/landscape-3d/shots.mjs [out-dir] [round]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const round = process.argv[3] ?? 'r1';
const out = resolve(process.argv[2] ?? `tools/verify/landscape-3d/${round}`);
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls?.local[0];
const PAGE = 'tools/verify/landscape-3d/page.html';
const REGIONS = ['home', 'farm', 'snow', 'mountains', 'drylands', 'jungle', 'coast', 'sky'];
/** @type {[string, string, number, number, string[], number][]} name, query, w, h, shots, pixel ratio */
const JOBS = [
  ['before', '', 1280, 800, ['overview'], 1],
  ['ls-arrive', 'landscape=1', 1280, 800, ['arrive'], 1],
  ['ls', 'landscape=1', 1280, 800, ['overview', ...REGIONS.map((r) => `region-${r}`)], 1],
  ['ls-phone', 'landscape=1&touch=1', 390, 844, ['arrive', 'overview'], 2],
  ['ls-close', 'landscape=1&area=canyon', 1280, 800, ['arrive'], 1],
];
const files = [];
for (const [name, query, w, h, shots, dpr] of JOBS) {
  const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w, h });
  try {
    const tab = await openTab(chrome.port, `${base}${PAGE}?${query}`);
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: dpr > 1 });
    await tab.send('Page.reload');
    const end = Date.now() + 180e3;
    while (!(await evalIn(tab, 'window.__ready === true').catch(() => false))) {
      if (Date.now() > end) throw new Error(`${name}: the page never got ready\n${errors.join('\n')}`);
      await sleep(500);
    }
    for (const s of shots) {
      await evalIn(tab, `window.__shot(${JSON.stringify(s)})`);
      await sleep(400);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      const file = join(out, `${name}-${s}.png`);
      writeFileSync(file, Buffer.from(shot.data, 'base64'));
      files.push(file);
      console.log(`shot ${file} ${await evalIn(tab, 'JSON.stringify(window.__info)').catch(() => '')}`);
    }
    if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
    tab.close();
  } finally {
    await chrome.stop();
  }
}
// the contact sheet: every desktop picture, small, four across, in the same headless Chrome
const desk = files.filter((f) => !f.includes('phone')).map((f) => f.slice(out.length + 1));
const rows = Math.ceil(desk.length / 4);
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1920, h: rows * 300 });
try {
  const rel = out.slice(resolve(ROOT, 'tools/verify/landscape-3d').length + 1);
  const tab = await openTab(chrome.port, `${base}tools/verify/landscape-3d/sheet.html?dir=${encodeURIComponent(rel)}&files=${encodeURIComponent(desk.join(','))}`);
  await tab.send('Page.enable');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: rows * 300, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.reload');
  const end = Date.now() + 60e3;
  while (!(await evalIn(tab, 'window.__ready === true').catch(() => false)) && Date.now() < end) await sleep(300);
  const shot = await tab.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(join(out, `contact-${round}.jpg`), Buffer.from(shot.data, 'base64'));
  console.log(`sheet ${join(out, `contact-${round}.jpg`)}`);
} finally {
  await chrome.stop();
}
await server.close();
process.exit(0);
