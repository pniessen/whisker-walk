#!/usr/bin/env node
// Lavender Valley look pass: joins up to six pictures into one contact sheet (3 x 2, 1200 px wide), drawn in headless Chrome.
//   node tools/verify/lavender-look-sheet.mjs <pics-dir> <out.png> name,name,...   (file names without .png)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchChrome, openTab } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const [dir, out, list = 'spawn-before-1280x800'] = process.argv.slice(2);
const names = list.split(',').slice(0, 6);
const urls = names.map((n) => `data:image/png;base64,${readFileSync(join(dir, `${n}.png`)).toString('base64')}`);
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 1200, h: 500 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable');
  const js = `(async () => {
    const urls = ${JSON.stringify(urls)}, names = ${JSON.stringify(names)};
    const c = document.createElement('canvas'); c.width = 1200; c.height = 500; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1200, 500); g.font = 'bold 14px sans-serif';
    for (let i = 0; i < urls.length; i++) {
      const im = new Image(); im.src = urls[i]; await im.decode();
      const x = (i % 3) * 400, y = Math.floor(i / 3) * 250;
      const k = Math.min(400 / im.width, 250 / im.height), dw = im.width * k, dh = im.height * k; g.drawImage(im, x + (400 - dw) / 2, y + (250 - dh) / 2, dw, dh);
      g.fillStyle = '#000'; g.fillRect(x, y, 230, 20); g.fillStyle = '#fff'; g.fillText(names[i], x + 4, y + 15);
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
