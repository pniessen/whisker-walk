#!/usr/bin/env node
// Star Observatory look pass: joins up to six pictures into one contact sheet (3 x 2, 1200 px wide), drawn in headless Chrome.
//   node tools/verify/starobservatory-look-sheet.mjs <pics-dir> <out.png> [spot,spot,...]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir, out, list = 'arrival,sky,dome,meadow,pond,quill'] = process.argv.slice(2);
const names = list.split(',').slice(0, 6);
const urls = names.map((n) => `data:image/png;base64,${readFileSync(join(dir, `${n}-1280x800.png`)).toString('base64')}`);
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME ?? `${process.env.HOME}/soak/chrome-headless-shell/chrome-headless-shell`), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1200, h: 500 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable');
  const js = `(async () => {
    const urls = ${JSON.stringify(urls)}, names = ${JSON.stringify(names)};
    const c = document.createElement('canvas'); c.width = 1200; c.height = 500; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1200, 500); g.font = 'bold 16px sans-serif';
    for (let i = 0; i < urls.length; i++) {
      const im = new Image(); im.src = urls[i]; await im.decode();
      const x = (i % 3) * 400, y = Math.floor(i / 3) * 250;
      g.drawImage(im, x, y, 400, 250);
      g.fillStyle = '#000'; g.fillRect(x, y, 90, 22); g.fillStyle = '#fff'; g.fillText(names[i], x + 4, y + 16);
    }
    return c.toDataURL('image/png');
  })()`;
  const r = await tab.send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
  writeFileSync(out, Buffer.from(String(r.result.value).split(',')[1], 'base64'));
  console.log(out);
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
