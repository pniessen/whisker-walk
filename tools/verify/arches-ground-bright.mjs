#!/usr/bin/env node
// Mean brightness of two folders of same-named PNGs (whole picture, and its lower half = mostly ground): the HQ rule is "as bright as main, within 2%".
//   node tools/verify/arches-ground-bright.mjs <before-dir> <after-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file */
function decode(file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, bpp = 3;
  /** @type {Buffer[]} */ const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bpp = d[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= bpp ? out[y * stride + i - bpp] : 0, u = y ? out[(y - 1) * stride + i] : 0, c = y && i >= bpp ? out[(y - 1) * stride + i - bpp] : 0;
      const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c);
      out[y * stride + i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? u : c))) & 255;
    }
  }
  return { w, h, bpp, data: out };
}
/** @param {ReturnType<typeof decode>} im @param {number} y0 */
const luma = (im, y0) => { let s = 0, n = 0; for (let y = y0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const i = (y * im.w + x) * im.bpp; s += 0.2126 * im.data[i] + 0.7152 * im.data[i + 1] + 0.0722 * im.data[i + 2]; n++; } return s / n; };
const [A, B] = process.argv.slice(2);
for (const f of readdirSync(A).filter((n) => n.endsWith('.png'))) {
  const a = decode(join(A, f)), b = decode(join(B, f));
  const all = luma(b, 0) / luma(a, 0) - 1, low = luma(b, a.h >> 1) / luma(a, a.h >> 1) - 1;
  console.log(`${f.padEnd(28)} whole ${(all * 100).toFixed(1).padStart(6)}%   lower half ${(low * 100).toFixed(1).padStart(6)}%`);
}
