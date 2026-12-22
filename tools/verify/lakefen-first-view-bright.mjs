#!/usr/bin/env node
// Mean brightness of matching before/after pictures (a stand-in for ~/tripq/brightness.py where python is not allowed). node tools/verify/lakefen-first-view-bright.mjs <pics-dir> [before-dir after-dir ...]
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0;
  /** @type {Buffer[]} */ const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8), data = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; } else if (type === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  const prev = new Uint8Array(stride), cur = new Uint8Array(stride);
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
    for (let x = 0; x < w; x++) sum += 0.2126 * cur[x * bpp] + 0.7152 * cur[x * bpp + 1] + 0.0722 * cur[x * bpp + 2];
    prev.set(cur);
  }
  return sum / (w * h);
}

const dir = process.argv[2], pairs = [['before', 'after'], ['before-phone', 'after-phone']];
let over = 0;
for (const [b, a] of pairs) {
  for (const f of readdirSync(join(dir, b)).filter((n) => n.endsWith('.png'))) {
    const mb = mean(join(dir, b, f)), ma = mean(join(dir, a, f)), d = ((ma - mb) / mb) * 100;
    if (Math.abs(d) > 2) over++;
    console.log(`${a}/${f}: before ${mb.toFixed(2)} after ${ma.toFixed(2)} change ${d.toFixed(2)}%`);
  }
}
console.log(`over 2%: ${over}`);
