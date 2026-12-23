#!/usr/bin/env node
// A contact sheet (JPEG, 1200 px wide at most) of up to six pictures, drawn in headless Chrome's canvas (no picture tool installed).
//   node tools/verify/world-faults-sheet.mjs <out.jpg> <a.png> [b.png ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const [outFile, ...files] = process.argv.slice(2);
const pics = files.slice(0, 6).map((f) => ({ name: basename(f), url: `data:image/png;base64,${readFileSync(f).toString('base64')}` }));
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'software', w: 800, h: 600, extra: [] });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  const js = `(async () => {
    const pics = ${JSON.stringify(pics)};
    const imgs = await Promise.all(pics.map((p) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = p.url; })));
    const cols = imgs.length > 4 ? 3 : imgs.length > 1 ? 2 : 1, rows = Math.ceil(imgs.length / cols);
    const cw = Math.floor(1200 / cols), ch = Math.round(cw * 0.66);
    const c = document.createElement('canvas'); c.width = cw * cols; c.height = ch * rows;
    const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
    imgs.forEach((im, k) => { const s = Math.min(cw / im.width, ch / im.height), w = im.width * s, h = im.height * s, x = (k % cols) * cw + (cw - w) / 2, y = Math.floor(k / cols) * ch + (ch - h) / 2;
      g.drawImage(im, x, y, w, h); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y, w, 16); g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(pics[k].name, x + 4, y + 12); });
    return c.toDataURL('image/jpeg', 0.8).split(',')[1];
  })()`;
  writeFileSync(outFile, Buffer.from(await evalIn(tab, js), 'base64'));
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
