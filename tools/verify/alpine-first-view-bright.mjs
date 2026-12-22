#!/usr/bin/env node
// Mean brightness of every before/after pair of pictures (same file names), read straight from the PNGs (8-bit RGB/RGBA, no library).
//   node tools/verify/alpine-first-view-bright.mjs tools/verify/alpine-first-view-pics
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file mean of 0.2126 R + 0.7152 G + 0.0722 B over all pixels, 0..255 */
function mean(file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, bpp = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); bpp = b[o + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? px[y * stride + i - bpp] : 0, up = y ? px[(y - 1) * stride + i] : 0, c = i >= bpp && y ? px[(y - 1) * stride + i - bpp] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      px[y * stride + i] = (raw[src + i] + pred) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < px.length; i += bpp) sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  return sum / (w * h);
}

const dir = process.argv[2] ?? 'tools/verify/alpine-first-view-pics';
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png')).sort()) {
  const a = mean(join(dir, 'before', f)), c = mean(join(dir, 'after', f)), pct = ((c - a) / a) * 100;
  if (Math.abs(pct) > 2) over++;
  console.log(`${f.padEnd(28)} before ${a.toFixed(2)}  after ${c.toFixed(2)}  ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`);
}
console.log(`${over} over 2%`);
