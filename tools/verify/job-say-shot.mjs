// Photographs tools/verify/job-say.html at iPhone, iPad and laptop sizes, before and after, into tools/verify/job-say-pics/ (gitignored).
//   node tools/verify/job-say-shot.mjs [--chrome <path>]
// Starts its own dev server and a headless Chrome, and stops both.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const arg = process.argv.indexOf('--chrome');
const OUT = resolve('tools/verify/job-say-pics');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ server: { port: 5473 }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
const path = new URL(base).pathname.replace(/\/$/, '');
let chrome = null;
try {
  chrome = await launchChrome({ chrome: findChrome(arg > 0 ? process.argv[arg + 1] : process.env.WW_CHROME), headed: false, gpu: null, w: 1280, h: 800 });
  for (const [name, w, h, query] of [['iphone', 390, 844, 'phone=1&touch=1'], ['ipad', 820, 1180, 'touch=1'], ['laptop', 1280, 800, '']]) {
    for (const when of ['before', 'after']) {
      const tab = await openTab(chrome.port, 'about:blank');
      await tab.send('Page.enable');
      await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: false });
      await tab.send('Page.navigate', { url: `${new URL(base).origin}${path}/tools/verify/job-say.html?${query}${when === 'before' ? '&before=1' : ''}` });
      for (let i = 0; i < 150 && !(await evalIn(tab, 'window.__ready === true')); i++) await sleep(200);
      await sleep(600);
      const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(`${OUT}/${when}-${name}.png`, Buffer.from(shot.data, 'base64'));
      console.log(when, name, await evalIn(tab, "(() => { const s = document.querySelector('.job-say'); return s ? s.textContent + ' | ' + s.clientHeight + 'px, clipped ' + (s.scrollHeight > s.clientHeight + 1) : 'no line'; })()"));
      await tab.closeTarget();
      tab.close();
    }
  }
} finally {
  await chrome?.stop();
  await server.close();
}
