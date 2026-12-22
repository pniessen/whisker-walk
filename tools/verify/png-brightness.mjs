#!/usr/bin/env node
// Mean brightness (Rec.709 luma of sRGB values, 0..255) of PNG pictures, to compare before and after:
//   node tools/verify/png-brightness.mjs <before-dir> <after-dir>   (same file names in both)
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function luma(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0; /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), pos = 0, sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[pos++], cur = Buffer.from(raw.subarray(pos, pos + stride)); pos += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = cur[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * cur[x * bpp] + 0.7152 * cur[x * bpp + 1] + 0.0722 * cur[x * bpp + 2];
    prev = cur;
  }
  return sum / (w * h);
}

const [a, b] = process.argv.slice(2);
for (const f of readdirSync(a).filter((n) => n.endsWith('.png'))) {
  try { const x = luma(join(a, f)), y = luma(join(b, f)); console.log(`${f}  before ${x.toFixed(1)}  after ${y.toFixed(1)}  ${(((y - x) / x) * 100).toFixed(1)}%`); } catch (e) { console.log(f, 'n/a'); }
}
