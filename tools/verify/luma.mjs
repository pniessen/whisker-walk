#!/usr/bin/env node
// Mean brightness of the lower 60% of 8-bit PNG pictures (the ground), to compare a before and an after:  node tools/verify/luma.mjs a.png b.png ...
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

for (const f of process.argv.slice(2)) {
  const b = readFileSync(f);
  let w = 0, h = 0, ch = 3;
  /** @type {Buffer[]} */ const idat = [];
  for (let p = 8; p < b.length;) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; } else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, img = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], o = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? img[o + x - ch] : 0, up = y ? img[o - stride + x] : 0, ul = y && x >= ch ? img[o - stride + x - ch] : 0;
      const pa = Math.abs(up - ul), pb = Math.abs(a - ul), pc = Math.abs(a + up - 2 * ul);
      img[o + x] = (v + (ft === 0 ? 0 : ft === 1 ? a : ft === 2 ? up : ft === 3 ? (a + up) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? up : ul))) & 255;
    }
  }
  let sum = 0, n = 0;
  for (let y = Math.floor(h * 0.4); y < h; y++) for (let x = 0; x < w; x++) { const i = y * stride + x * ch; sum += 0.2126 * img[i] + 0.7152 * img[i + 1] + 0.0722 * img[i + 2]; n++; }
  console.log(`${f}: ${(sum / n).toFixed(1)}`);
}
