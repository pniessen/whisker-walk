#!/usr/bin/env node
// The mean brightness of each picture in <pics-dir>/before and /after, and the change (headless Chrome canvas).
//   node tools/verify/picture-brightness.mjs <pics-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const [dir] = process.argv.slice(2);
const names = readdirSync(join(dir, 'before')).filter((f) => f.endsWith('.png'));
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 400, h: 300 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  await tab.send('Runtime.enable');
  const lum = async (/** @type {string} */ f) => evalIn(tab, `(async()=>{const i=new Image();i.src='data:image/png;base64,${readFileSync(f).toString('base64')}';await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let s=0;for(let k=0;k<d.length;k+=4)s+=0.2126*d[k]+0.7152*d[k+1]+0.0722*d[k+2];return s/(d.length/4)})()`);
  for (const n of names) {
    const a = await lum(join(dir, 'before', n)), b = await lum(join(dir, 'after', n));
    console.log(`${n.padEnd(20)} before ${a.toFixed(1)} after ${b.toFixed(1)} change ${(((b - a) / a) * 100).toFixed(2)}%`);
  }
  tab.close();
} finally {
  await chrome.stop();
}
process.exit(0);
