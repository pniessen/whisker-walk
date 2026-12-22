#!/usr/bin/env node
// Compares same-named PNGs of two folders: mean brightness of each and the mean per-pixel difference (8-bit, non-interlaced PNGs only, as Chrome writes them).
//   node tools/verify/pngdiff.mjs <before-dir> <after-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function decode(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 3;
  const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; } else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? px[y * stride + x - ch] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = x >= ch && y ? px[(y - 1) * stride + x - ch] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      px[y * stride + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? up : c)) & 255;
    }
  }
  return { w, h, ch, px };
}
const [da, db] = process.argv.slice(2);
for (const f of readdirSync(da).filter((n) => n.endsWith('.png') && readdirSync(db).includes(n))) {
  const A = decode(join(da, f)), B = decode(join(db, f));
  let la = 0, lb = 0, diff = 0;
  const n = A.w * A.h;
  for (let i = 0; i < n; i++) {
    const ya = 0.2126 * A.px[i * A.ch] + 0.7152 * A.px[i * A.ch + 1] + 0.0722 * A.px[i * A.ch + 2], yb = 0.2126 * B.px[i * B.ch] + 0.7152 * B.px[i * B.ch + 1] + 0.0722 * B.px[i * B.ch + 2];
    la += ya; lb += yb; diff += Math.abs(ya - yb);
  }
  console.log(`${f}: brightness ${(la / n).toFixed(1)} -> ${(lb / n).toFixed(1)} (${(((lb - la) / la) * 100).toFixed(1)}%), mean difference ${(diff / n).toFixed(2)} of 255`);
}
