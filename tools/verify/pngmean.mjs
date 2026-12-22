#!/usr/bin/env node
// Mean brightness of each before/after PNG pair of a folder (same file names), as the percentage change; prints the number over 2%.
//   node tools/verify/pngmean.mjs <pics-folder>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file */
function mean(file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ch = b[o + 17] === 2 ? 3 : 4; }
    if (type === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? px[y * stride + x - ch] : 0, up = y ? px[(y - 1) * stride + x] : 0, ul = y && x >= ch ? px[(y - 1) * stride + x - ch] : 0;
      const p = a + up - ul, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - ul);
      px[y * stride + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? up : ul)) & 255;
    }
  }
  let s = 0;
  for (let i = 0; i < px.length; i += ch) s += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  return s / (w * h);
}
const dir = process.argv[2];
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png'))) {
  const a = mean(join(dir, 'before', f)), c = mean(join(dir, 'after', f)), d = ((c - a) / a) * 100;
  if (Math.abs(d) > 2) over++;
  console.log(`${f}: before ${a.toFixed(2)} after ${c.toFixed(2)} change ${d.toFixed(2)}%`);
}
console.log(`over 2%: ${over}`);
