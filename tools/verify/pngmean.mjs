#!/usr/bin/env node
// Mean brightness (Rec. 709 luma, 0..255) of each PNG pair in <dir>/before and <dir>/after, and the change in percent.
//   node tools/verify/pngmean.mjs tools/verify/paris-first-view-pics
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG and returns its mean luma. */
function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let w = 0, h = 0, ct = 2;
  /** @type {Buffer[]} */ const idat = [];
  for (let p = 8; p < buf.length;) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pr = f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (() => { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })() : 0;
      line[i] = (line[i] + pr) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * line[x * bpp] + 0.7152 * line[x * bpp + 1] + 0.0722 * line[x * bpp + 2];
    prev = line;
  }
  return sum / (w * h);
}

const dir = process.argv[2] ?? 'tools/verify/paris-first-view-pics';
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png'))) {
  const a = meanLuma(join(dir, 'before', f)), b = meanLuma(join(dir, 'after', f));
  console.log(`${f.padEnd(40)} before ${a.toFixed(2)} after ${b.toFixed(2)} change ${(((b - a) / a) * 100).toFixed(2)}%`);
}
