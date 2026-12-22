#!/usr/bin/env node
// Same check as ~/tripq/brightness.py (mean brightness of each before/after pair within 2%), for a machine where python is not allowed: node tools/verify/paris-light-and-color-bright.mjs <pics-folder>
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma (0..255) of an 8-bit non-interlaced PNG. */
function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = /** @type {Buffer[]} */ ([]);
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0, n = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      line[i] = (line[i] + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0)) & 255;
    }
    for (let x = 0; x < w; x++) { sum += 0.299 * line[x * bpp] + 0.587 * line[x * bpp + 1] + 0.114 * line[x * bpp + 2]; n++; }
    prev = line;
  }
  return sum / n;
}

const dir = process.argv[2] ?? 'tools/verify/paris-light-and-color-pics';
let bad = 0, n = 0;
for (const f of readdirSync(join(dir, 'after')).filter((x) => x.endsWith('.png')).sort()) {
  if (!existsSync(join(dir, 'before', f))) continue;
  const b = meanLuma(join(dir, 'before', f)), a = meanLuma(join(dir, 'after', f)), c = (100 * (a - b)) / Math.max(b, 1);
  n++; if (Math.abs(c) > 2) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${Math.abs(c) > 2 ? 'TOO MUCH' : 'ok      '} ${f}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad > 0 || !n ? 1 : 0);
