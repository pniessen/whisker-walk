#!/usr/bin/env node
// Mean brightness (0..255, Rec. 709 luma) of PNG pictures, zlib only (8-bit, non-interlaced). For before/after pairs:
//   node tools/verify/png-mean.mjs <before-dir> <after-dir>   (same file names in both; prints each pair and the change in percent)
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file */
export function meanLuma(file) {
  const buf = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 3;
  const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ch = buf[o + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[y * stride + x - ch] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= ch && y ? px[(y - 1) * stride + x - ch] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = v & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < px.length; i += ch) sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  return sum / (w * h);
}

if (process.argv[1]?.endsWith('png-mean.mjs')) {
  const [before, after] = process.argv.slice(2);
  for (const f of readdirSync(before).filter((n) => n.endsWith('.png'))) {
    const a = meanLuma(join(before, f)), b = meanLuma(join(after, f));
    console.log(`${f}: before ${a.toFixed(2)} after ${b.toFixed(2)} change ${(((b - a) / a) * 100).toFixed(2)}%`);
  }
}
