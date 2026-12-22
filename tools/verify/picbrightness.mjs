#!/usr/bin/env node
// picbrightness.mjs FOLDER: the same check as HQ's brightness.py (compares FOLDER/before/X with FOLDER/after/X, same names; every view within 2% in mean brightness), in plain node
// because python is not allowed on the cloud VM. Reads 8-bit, non-interlaced PNGs (what Chrome's captureScreenshot writes). Luma as PIL's "L": (299 R + 587 G + 114 B) / 1000.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

/** Mean luma (0-255) of a PNG file. */
export function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let o = 8, w = 0, h = 0, depth = 0, type = 0;
  const parts = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), kind = buf.toString('latin1', o + 4, o + 8), body = buf.subarray(o + 8, o + 8 + len);
    if (kind === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; type = body[9]; if (body[12]) throw new Error('interlaced PNG'); }
    if (kind === 'IDAT') parts.push(body);
    o += 12 + len;
  }
  if (depth !== 8 || (type !== 2 && type !== 6)) throw new Error(`unsupported PNG (depth ${depth}, type ${type})`);
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(parts)), cur = new Uint8Array(stride), prev = new Uint8Array(stride);
  let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += (299 * cur[x * bpp] + 587 * cur[x * bpp + 1] + 114 * cur[x * bpp + 2]) / 1000;
    prev.set(cur);
  }
  return sum / (w * h);
}

if (process.argv[1]?.endsWith('picbrightness.mjs')) {
  const dir = process.argv[2];
  let n = 0, bad = 0;
  for (const name of readdirSync(join(dir, 'after')).sort()) {
    const a = join(dir, 'after', name), b = join(dir, 'before', name);
    if (!/\.png$/i.test(name) || !existsSync(b)) continue;
    const m0 = meanLuma(b), m1 = meanLuma(a), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
    n++; bad += over ? 1 : 0;
    console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${name}`);
  }
  console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS: before/ and after/ need the same file names');
  process.exit(bad > 0 || !n ? 1 : 0);
}
