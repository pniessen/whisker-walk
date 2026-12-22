#!/usr/bin/env node
// brightness-pairs.mjs FOLDER: the same measure as ~/tripq/brightness.py, in node: compares FOLDER/before/X with FOLDER/after/X (same names), mean luma, limit 2% a view.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma (0-255) of an 8-bit RGB or RGBA PNG, as Chrome writes it. */
function meanLuma(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1;
      else if (f === 4) { const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.299 * line[x * bpp] + 0.587 * line[x * bpp + 1] + 0.114 * line[x * bpp + 2];
    prev = line;
  }
  return sum / (w * h);
}

const dir = process.argv[2] ?? '.';
let bad = 0, n = 0;
for (const f of readdirSync(join(dir, 'after')).sort()) {
  if (!f.endsWith('.png') || !existsSync(join(dir, 'before', f))) continue;
  const c = (100 * (meanLuma(join(dir, 'after', f)) - meanLuma(join(dir, 'before', f)))) / Math.max(meanLuma(join(dir, 'before', f)), 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(5)}%  ${over ? 'TOO MUCH' : 'ok      '} ${f}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
