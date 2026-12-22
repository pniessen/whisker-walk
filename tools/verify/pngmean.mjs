#!/usr/bin/env node
// Stand-in for ~/tripq/brightness.py where Python is not allowed: compares <folder>/before/X with <folder>/after/X (same names) and prints each view's change in
// mean brightness (Rec. 601 luma over the whole picture); limit 2% a view. Reads 8-bit RGB/RGBA, non-interlaced PNGs (what Chrome's screenshot writes).
//   node tools/verify/pngmean.mjs tools/verify/park-nature-corners-pics
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file */
function lumaMean(file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 4;
  const idat = /** @type {Buffer[]} */ ([]);
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), data = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ch = data[9] === 6 ? 4 : data[9] === 2 ? 3 : 0; if (data[8] !== 8 || data[12] !== 0 || !ch) throw new Error(`${file}: unsupported PNG`); }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? out[row + x - ch] : 0, up = y ? out[row - stride + x] : 0, c = x >= ch && y ? out[row - stride + x - ch] : 0;
      let r = v;
      if (f === 1) r = v + a; else if (f === 2) r = v + up; else if (f === 3) r = v + ((a + up) >> 1);
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c); }
      out[row + x] = r & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += 0.299 * out[i * ch] + 0.587 * out[i * ch + 1] + 0.114 * out[i * ch + 2];
  return sum / (w * h);
}

const dir = process.argv[2];
let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const before = join(dir, 'before', name);
  if (!existsSync(before)) continue;
  const m0 = lumaMean(before), m1 = lumaMean(join(dir, 'after', name)), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(2)}%  ${over ? 'TOO MUCH' : 'ok'}  ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS: before/ and after/ need the same file names');
process.exit(bad > 0 || !n ? 1 : 0);
