#!/usr/bin/env node
// Same check as ~/tripq/brightness.py (mean brightness of each after/ picture against the before/ picture of the same name, limit 2%), for machines without Python.
//   node tools/verify/canyon-nature-corners-bright.mjs tools/verify/canyon-nature-corners-pics
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma (0..255) of an 8-bit RGB or RGBA, non-interlaced PNG. */
function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 3;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ch = data[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, cur = Buffer.alloc(stride);
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= ch ? cur[i - ch] : 0, b = prev[i], c = i >= ch ? prev[i - ch] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      cur[i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c))) & 255;
    }
    for (let i = 0; i < stride; i += ch) sum += 0.299 * cur[i] + 0.587 * cur[i + 1] + 0.114 * cur[i + 2];
    prev = Buffer.from(cur);
  }
  return sum / (w * h);
}

const dir = process.argv[2];
let bad = 0, n = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const before = join(dir, 'before', name);
  if (!existsSync(before)) continue;
  const m0 = meanLuma(before), m1 = meanLuma(join(dir, 'after', name)), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1)}%  ${over ? 'TOO MUCH' : 'ok'}  ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad > 0 || !n ? 1 : 0);
