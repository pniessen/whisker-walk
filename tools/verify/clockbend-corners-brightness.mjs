#!/usr/bin/env node
// Same check as ~/tripq/brightness.py, in Node (no python on the build VM): compares <folder>/before/X.png with <folder>/after/X.png and prints each view's change in mean brightness (Rec. 601 luma).
//   node tools/verify/clockbend-corners-brightness.mjs tools/verify/clockbend-nature-corners-pics
// Limit: 2% for every view. Reads 8-bit, non-interlaced PNGs (what Chrome's screenshot writes).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join, resolve } from 'node:path';

function decode(/** @type {Buffer} */ buf) {
  let o = 8, w = 0, h = 0, ct = 0;
  const idat = /** @type {Buffer[]} */ ([]);
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), data = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8 || data[12] !== 0) throw new Error('only 8-bit, non-interlaced PNG'); }
    if (type === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 0 ? 1 : 0;
  if (!bpp) throw new Error(`colour type ${ct} not handled`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = v & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) { const k = i * bpp; sum += bpp === 1 ? px[k] : 0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]; }
  return sum / (w * h);
}

const dir = resolve(process.argv[2] ?? 'tools/verify/clockbend-nature-corners-pics');
let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  if (!existsSync(join(dir, 'before', name))) continue;
  const b = decode(readFileSync(join(dir, 'before', name))), a = decode(readFileSync(join(dir, 'after', name)));
  const c = (100 * (a - b)) / Math.max(b, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '}  ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS: before/ and after/ need the same file names');
process.exit(bad > 0 || !n ? 1 : 0);
