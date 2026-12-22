#!/usr/bin/env node
// Mean brightness of each before/after PNG pair (same file names), and the change in percent. Stand-in for ~/tripq/brightness.py where Python may not run.
//   node tools/verify/pngbright.mjs <pics-folder>
import { readdirSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ct = b[p + 17]; }
    if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0, o = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[o++], row = Buffer.from(raw.subarray(o, o + stride)); o += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0, c = i >= bpp ? prev[i - bpp] : 0, u = prev[i];
      const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c);
      row[i] = (row[i] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? u : c))) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.299 * row[x * bpp] + 0.587 * row[x * bpp + 1] + 0.114 * row[x * bpp + 2];
    prev = row;
  }
  return sum / (w * h);
}
const dir = process.argv[2];
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png')).sort()) {
  const a = mean(join(dir, 'before', f)), z = mean(join(dir, 'after', f)), pct = ((z - a) / a) * 100;
  if (Math.abs(pct) > 2) over++;
  console.log(`${f}: before ${a.toFixed(2)} after ${z.toFixed(2)} change ${pct.toFixed(2)}%`);
}
console.log(`${over} over 2%`);
