#!/usr/bin/env node
// Mean brightness of each before/after picture pair (8-bit PNG from Chrome), and the change in percent.
//   node tools/verify/gorge-first-view-bright.mjs tools/verify/gorge-first-view-pics
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); ch = buf[p + 17] === 2 ? 3 : 4; }
    if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= ch ? out[row + i - ch] : 0, b = y ? out[row - stride + i] : 0, c = i >= ch && y ? out[row - stride + i - ch] : 0;
      let v = x;
      if (f === 1) v = x + a; else if (f === 2) v = x + b; else if (f === 3) v = x + ((a + b) >> 1);
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      out[row + i] = v & 255;
    }
  }
  let s = 0;
  for (let i = 0; i < out.length; i += ch) s += 0.2126 * out[i] + 0.7152 * out[i + 1] + 0.0722 * out[i + 2];
  return s / (w * h);
}

const dir = process.argv[2] ?? 'tools/verify/gorge-first-view-pics';
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png'))) {
  const a = mean(join(dir, 'before', f)), b = mean(join(dir, 'after', f)), d = ((b - a) / a) * 100;
  if (Math.abs(d) > 2) over++;
  console.log(`${f}: before ${a.toFixed(2)} after ${b.toFixed(2)} change ${d.toFixed(2)}%`);
}
console.log(`${over} over 2%`);
