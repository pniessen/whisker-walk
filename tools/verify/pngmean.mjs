#!/usr/bin/env node
// Mean brightness of PNG pictures (8-bit, not interlaced), and the difference between a before folder and an after folder with the same file names.
//   node tools/verify/pngmean.mjs <before-dir> <after-dir>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file @returns {number} mean of 0.2126 R + 0.7152 G + 0.0722 B, 0..255 */
export function meanBrightness(file) {
  const buf = readFileSync(file);
  let pos = 8, w = 0, h = 0, ch = 3;
  /** @type {Buffer[]} */ const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('latin1', pos + 4, pos + 8), body = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); ch = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0; }
    if (type === 'IDAT') idat.push(body);
    pos += 12 + len;
  }
  if (!ch) throw new Error(`${file}: only RGB or RGBA`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= ch ? out[y * stride + i - ch] : 0, b = y ? out[(y - 1) * stride + i] : 0, c = y && i >= ch ? out[(y - 1) * stride + i - ch] : 0;
      const pr = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (() => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })();
      out[y * stride + i] = (x + pr) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < h * w; i++) sum += 0.2126 * out[i * ch] + 0.7152 * out[i * ch + 1] + 0.0722 * out[i * ch + 2];
  return sum / (h * w);
}

if (process.argv[1]?.endsWith('pngmean.mjs')) {
  const [bd, ad] = process.argv.slice(2);
  for (const n of readdirSync(bd).filter((f) => f.endsWith('.png') && readdirSync(ad).includes(f))) {
    const b = meanBrightness(join(bd, n)), a = meanBrightness(join(ad, n));
    console.log(`${n}: before ${b.toFixed(2)} after ${a.toFixed(2)} (${(((a - b) / b) * 100).toFixed(2)}%)`);
  }
}
