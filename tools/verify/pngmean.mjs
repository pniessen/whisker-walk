#!/usr/bin/env node
// Mean brightness (0-255, Rec. 709 on the stored values) of each PNG given; prints a "before after change" line for pairs of dirs.
//   node tools/verify/pngmean.mjs <before-dir> <after-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ct = b[p + 17]; }
    if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pr = f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? (() => { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; })() : 0;
      row[i] = (row[i] + pr) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * row[x * bpp] + 0.7152 * row[x * bpp + 1] + 0.0722 * row[x * bpp + 2];
    prev = row;
  }
  return sum / (w * h);
}
const [a, b] = process.argv.slice(2);
for (const f of readdirSync(a).filter((n) => n.endsWith('.png'))) {
  try { const m1 = mean(join(a, f)), m2 = mean(join(b, f)); console.log(`${f}: ${m1.toFixed(2)} -> ${m2.toFixed(2)} (${(((m2 - m1) / m1) * 100).toFixed(2)}%)`); } catch (e) { console.log(`${f}: skipped`); }
}
