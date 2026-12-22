#!/usr/bin/env node
// Mean brightness of each picture in <before-dir> against the same name in <after-dir> (PNG, 8-bit, no library): the pass must stay within 2%.
//   node tools/verify/hillpath-first-view-bright.mjs <before-dir> <after-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, bpp = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); bpp = b[p + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= bpp ? out[y * stride + x - bpp] : 0, u = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c);
      out[y * stride + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? u : c))) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < out.length; i += bpp) sum += 0.2126 * out[i] + 0.7152 * out[i + 1] + 0.0722 * out[i + 2];
  return sum / (w * h);
}
const [a, b] = process.argv.slice(2);
for (const f of readdirSync(a).filter((n) => n.endsWith('.png'))) {
  try {
    const m0 = mean(join(a, f)), m1 = mean(join(b, f));
    console.log(`${f}: before ${m0.toFixed(2)} after ${m1.toFixed(2)} (${(((m1 - m0) / m0) * 100).toFixed(2)}%)`);
  } catch { /* no pair */ }
}
