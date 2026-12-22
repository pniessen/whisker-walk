#!/usr/bin/env node
// Mean brightness of PNG pictures (8-bit, not interlaced, as Chrome writes them): node tools/verify/pngmean.mjs before-dir after-dir [bottom-fraction]
// Prints each file's mean luma for the whole picture and for its lower part, and the change between the two folders.
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function decode(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let pos = 8, w = 0, h = 0, ch = 3;
  /** @type {Buffer[]} */ const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), d = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 1; }
    if (type === 'IDAT') idat.push(d);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? out[y * stride + x - ch] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      const p = Math.abs(a + b - c - a) <= Math.abs(a + b - c - b) && Math.abs(a + b - c - a) <= Math.abs(a + b - c - c) ? a : Math.abs(a + b - c - b) <= Math.abs(a + b - c - c) ? b : c;
      out[y * stride + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : p)) & 255;
    }
  }
  return { w, h, ch, data: out };
}
function mean(/** @type {ReturnType<typeof decode>} */ im, /** @type {number} */ y0) {
  let s = 0, n = 0;
  for (let y = Math.floor(im.h * y0); y < im.h; y++) for (let x = 0; x < im.w; x++) { const i = (y * im.w + x) * im.ch; s += 0.2126 * im.data[i] + 0.7152 * im.data[i + 1] + 0.0722 * im.data[i + 2]; n++; }
  return s / n;
}
const [a, b, frac = '0.5'] = process.argv.slice(2);
for (const f of readdirSync(a).filter((n) => n.endsWith('.png'))) {
  try {
    const A = decode(join(a, f)), B = decode(join(b, f));
    const m0 = mean(A, 0), m1 = mean(B, 0), l0 = mean(A, +frac), l1 = mean(B, +frac);
    console.log(`${f.padEnd(22)} whole ${m0.toFixed(1)} -> ${m1.toFixed(1)} (${(((m1 - m0) / m0) * 100).toFixed(2)}%)   lower ${l0.toFixed(1)} -> ${l1.toFixed(1)} (${(((l1 - l0) / l0) * 100).toFixed(2)}%)`);
  } catch (e) { console.log(f, 'skipped', String(e).slice(0, 80)); }
}
