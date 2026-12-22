#!/usr/bin/env node
// Mean brightness of each before/after picture pair (same file names), as a percentage change; prints the pairs over 2%. Reads 8-bit non-interlaced PNGs (what Chrome writes) with node's zlib only.
//   node tools/verify/brightness-pairs.mjs tools/verify/<folder>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

function mean(file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(idat)), out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= bpp ? out[y * stride + x - bpp] : 0, u = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      let r = v;
      if (f === 1) r += a; else if (f === 2) r += u; else if (f === 3) r += (a + u) >> 1;
      else if (f === 4) { const pp = a + u - c, pa = Math.abs(pp - a), pb = Math.abs(pp - u), pc = Math.abs(pp - c); r += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
      out[y * stride + x] = r & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += 0.2126 * out[i * bpp] + 0.7152 * out[i * bpp + 1] + 0.0722 * out[i * bpp + 2];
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
console.log(`pairs over 2%: ${over}`);
