#!/usr/bin/env node
// Mean brightness of matching before/after pictures (8-bit PNG, no interlace), the same measure as ~/tripq/brightness.py, for machines without Python.
//   node tools/verify/brightness.mjs tools/verify/<pics-folder>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const data = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ct = b[o + 17]; }
    if (type === 'IDAT') data.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(data)), stride = w * bpp;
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
    for (let x = 0; x < w; x++) sum += 0.299 * line[x * bpp] + 0.587 * line[x * bpp + 1] + 0.114 * line[x * bpp + 2];
    prev = line;
  }
  return sum / (w * h);
}

const dir = process.argv[2];
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png')).sort()) {
  const a = mean(join(dir, 'before', f)), c = mean(join(dir, 'after', f)), d = ((c - a) / a) * 100;
  if (Math.abs(d) > 2) over++;
  console.log(`${f.padEnd(34)} before ${a.toFixed(1)}  after ${c.toFixed(1)}  ${d >= 0 ? '+' : ''}${d.toFixed(2)}%${Math.abs(d) > 2 ? '  OVER 2%' : ''}`);
}
console.log(`${over} over 2%`);
