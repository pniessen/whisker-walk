// A contact sheet of up to six pictures (3 across, at most 1200 px wide), drawn by the headless browser itself (no image tools on the VM).
//   node tools/verify/switchon-skychute/sheet.mjs out-name a.png b.png ...   (names inside tools/verify/switchon-skychute-pics)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open, PICS } from './lib.mjs';
const [name, ...files] = process.argv.slice(2);
const cells = files.slice(0, 6).map((f) => `<figure><img src="data:image/png;base64,${readFileSync(join(PICS, f)).toString('base64')}"><figcaption>${f.replace(/[<>&]/g, '')}</figcaption></figure>`).join('');
const rows = Math.ceil(Math.min(files.length, 6) / 3);
const p = await open({ url: 'about:blank', pads: 0, size: { w: 1200, h: rows * 270 } });
try {
  const html = `<style>body{margin:0;background:#222;display:grid;grid-template-columns:repeat(3,400px)}figure{margin:0;position:relative}img{width:400px;height:250px;object-fit:contain;display:block}figcaption{color:#fff;font:12px sans-serif;height:20px}</style>${cells}`;
  await p.ev(`document.open(); document.write(${JSON.stringify(html)}); document.close(); new Promise((r) => setTimeout(r, 800))`);
  const r = await p.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  writeFileSync(join(PICS, `${name}.jpg`), Buffer.from(r.data, 'base64'));
} finally { await p.close(); }
