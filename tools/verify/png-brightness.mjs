#!/usr/bin/env node
// A node twin of ~/tripq/brightness.py (for a machine with no Python imaging): compares <dir>/before/X with <dir>/after/X, prints each view's change in mean brightness (limit 2 %).
//   node tools/verify/png-brightness.mjs <pics-dir>
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file @returns {{ w: number, h: number, px: Uint8Array, ch: number }} */
function decode(file) {
  const buf = readFileSync(file);
  let pos = 8, w = 0, h = 0, ch = 4;
  const idat = /** @type {Buffer[]} */ ([]);
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('latin1', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ch = data[9] === 6 ? 4 : data[9] === 2 ? 3 : 1; }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = new Uint8Array(w * h * ch);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= ch ? px[row + i - ch] : 0, b = y ? px[row - stride + i] : 0, c = y && i >= ch ? px[row - stride + i - ch] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[row + i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  return { w, h, px, ch };
}
/** Mean luma (the image is a box-averaged whole, so equal to the mean of its pixels). @param {ReturnType<typeof decode>} im */
function mean(im) {
  let s = 0;
  for (let i = 0; i < im.w * im.h; i++) { const o = i * im.ch; s += im.ch === 1 ? im.px[o] : 0.299 * im.px[o] + 0.587 * im.px[o + 1] + 0.114 * im.px[o + 2]; }
  return s / (im.w * im.h);
}
const dir = process.argv[2];
let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).sort()) {
  const a = join(dir, 'after', name), b = join(dir, 'before', name);
  if (!name.endsWith('.png') || !existsSync(b)) continue;
  const m = [mean(decode(b)), mean(decode(a))], c = (100 * (m[1] - m[0])) / Math.max(m[0], 1), f = Math.abs(c) > 2;
  n++; if (f) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${f ? 'TOO MUCH' : 'ok      '} ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
