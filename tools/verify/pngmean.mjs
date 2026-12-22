#!/usr/bin/env node
// Mean brightness of each PNG that is in both <dir>/before and <dir>/after, and the change in percent (the same check as ~/tripq/brightness.py, for a machine without Python rights).
//   node tools/verify/pngmean.mjs tools/verify/bamboo-first-view-pics
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

/** @param {string} file */
function mean(file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0, p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++], row = Buffer.from(raw.subarray(p, p + stride)); p += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      row[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.299 * row[x * bpp] + 0.587 * row[x * bpp + 1] + 0.114 * row[x * bpp + 2];
    prev = row;
  }
  return sum / (w * h);
}

const dir = process.argv[2];
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png'))) {
  let a, b;
  try { a = mean(join(dir, 'before', f)); b = mean(join(dir, 'after', f)); } catch { continue; }
  const pct = ((b - a) / a) * 100;
  if (Math.abs(pct) > 2) over++;
  console.log(`${f}: before ${a.toFixed(1)} after ${b.toFixed(1)} change ${pct.toFixed(2)}%`);
}
console.log(`${over} over 2%`);
