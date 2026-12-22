#!/usr/bin/env node
// Mean brightness of each before/after picture pair (same names), and how many differ by more than 2%.
//   node tools/verify/dunes-light-bright.mjs <pics-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 4;
  const parts = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; } else if (type === 'IDAT') parts.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = w * ch, prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.299 * cur[x * ch] + 0.587 * cur[x * ch + 1] + 0.114 * cur[x * ch + 2];
    cur.copy(prev);
  }
  return sum / (w * h);
}
const dir = process.argv[2];
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png')).sort()) {
  const a = mean(join(dir, 'before', f)), c = mean(join(dir, 'after', f)), pct = ((c - a) / a) * 100;
  if (Math.abs(pct) > 2) over++;
  console.log(`${f.padEnd(34)} before ${a.toFixed(2)} after ${c.toFixed(2)} change ${pct.toFixed(2)}%`);
}
console.log(`${over} over 2%`);
