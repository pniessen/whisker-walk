#!/usr/bin/env node
// Mean brightness of 8-bit PNGs (no dependencies): node tools/verify/png-mean.mjs before-dir after-dir
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file */
function mean(file) {
  const buf = readFileSync(file);
  let off = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(off + 8); h = buf.readUInt32BE(off + 12); ct = buf[off + 17]; }
    if (type === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, stride = w * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      row[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * row[x * bpp] + 0.7152 * row[x * bpp + 1] + 0.0722 * row[x * bpp + 2];
    prev = row;
  }
  return sum / (w * h);
}
const [a, b] = process.argv.slice(2);
for (const f of readdirSync(a).filter((n) => n.endsWith('.png'))) {
  const m1 = mean(join(a, f)), m2 = mean(join(b, f));
  console.log(`${f}: ${m1.toFixed(2)} -> ${m2.toFixed(2)} (${(((m2 - m1) / m1) * 100).toFixed(2)}%)`);
}
