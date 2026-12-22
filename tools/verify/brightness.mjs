#!/usr/bin/env node
// Mean brightness of each before/after picture pair (same names), as scripts like ~/tripq/brightness.py do, for machines without Python's PIL. Limit: 2% per view.
//   node tools/verify/brightness.mjs tools/verify/<folder>-pics
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma (0..255) of an 8-bit RGB or RGBA PNG. */
function meanLuma(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; if (d[8] !== 8 || (d[9] !== 6 && d[9] !== 2)) throw new Error('only 8-bit RGB/RGBA'); }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? row[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = up; else if (f === 3) p = (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); p = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      row[i] = (row[i] + p) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.299 * row[x * ch] + 0.587 * row[x * ch + 1] + 0.114 * row[x * ch + 2];
    prev = row;
  }
  return sum / (w * h);
}

const dir = process.argv[2];
let bad = 0, n = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  if (!existsSync(join(dir, 'before', name))) continue;
  const m0 = meanLuma(join(dir, 'before', name)), m1 = meanLuma(join(dir, 'after', name)), c = (100 * (m1 - m0)) / Math.max(m0, 1);
  n++; if (Math.abs(c) > 2) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1)}%  ${Math.abs(c) > 2 ? 'TOO MUCH' : 'ok'}  ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad > 0 || !n ? 1 : 0);
