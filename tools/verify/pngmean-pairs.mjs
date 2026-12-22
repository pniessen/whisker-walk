#!/usr/bin/env node
// Mean brightness of every before/after PNG pair in a pictures folder (same file names), as the percent change; prints "0 over 2%" when none moved more than 2%.
//   node tools/verify/pngmean-pairs.mjs tools/verify/<world>-<theme>-pics
// A small stand-in for ~/tripq/brightness.py on machines where Python is not allowed: it decodes 8-bit, non-interlaced PNGs (what Chrome writes) with zlib alone.
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean of (r + g + b) / 3 over every pixel, 0..255. */
function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12] !== 0) throw new Error('only 8-bit non-interlaced'); }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0;
  if (!bpp) throw new Error('colour type');
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = up; else if (f === 3) add = (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[i] = (line[i] + add) & 255;
    }
    for (let x = 0; x < w; x++) sum += (line[x * bpp] + line[x * bpp + 1] + line[x * bpp + 2]) / 3;
    prev = line;
  }
  return sum / (w * h);
}

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/verify/pngmean-pairs.mjs <pics-folder>'); process.exit(2); }
let over = 0;
for (const n of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  let a, b;
  try { a = mean(join(dir, 'before', n)); b = mean(join(dir, 'after', n)); } catch { console.log(`${n}: no matching before picture`); continue; }
  const pct = ((b - a) / a) * 100;
  if (Math.abs(pct) > 2) over++;
  console.log(`${n}: before ${a.toFixed(1)}, after ${b.toFixed(1)}, ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%${Math.abs(pct) > 2 ? '  OVER 2%' : ''}`);
}
console.log(`${over} over 2%`);
