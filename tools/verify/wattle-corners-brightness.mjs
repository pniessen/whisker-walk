#!/usr/bin/env node
// Mean brightness of each picture in <pics>/before/<size>/ against <pics>/after/<size>/ (same names): prints each pair and how many are over 2% apart. (A node stand-in for ~/tripq/brightness.py.)
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const data = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ct = b[o + 17]; }
    if (type === 'IDAT') data.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data)), bpp = ct === 6 ? 4 : 3, stride = w * bpp;
  const prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= bpp ? cur[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = x;
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let i = 0; i < stride; i += bpp) sum += 0.2126 * cur[i] + 0.7152 * cur[i + 1] + 0.0722 * cur[i + 2];
    cur.copy(prev);
  }
  return sum / (w * h);
}

const root = process.argv[2];
let over = 0;
for (const size of readdirSync(join(root, 'before'))) {
  for (const n of readdirSync(join(root, 'before', size)).filter((x) => x.endsWith('.png'))) {
    let a, b;
    try { a = mean(join(root, 'before', size, n)); b = mean(join(root, 'after', size, n)); } catch { continue; }
    const pct = ((b - a) / a) * 100;
    if (Math.abs(pct) > 2) over++;
    console.log(`${size}/${n}: before ${a.toFixed(2)} after ${b.toFixed(2)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`);
  }
}
console.log(`over 2%: ${over}`);
