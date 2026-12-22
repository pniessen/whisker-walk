#!/usr/bin/env node
// Mean brightness (0..255, Rec. 709 luma) of PNG pictures: node tools/verify/png-mean.mjs a.png b.png ... Used to check that an "after" view is within 2% of its "before".
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function mean(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let p = 8, w = 0, h = 0, bpp = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bpp = data[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], a = i >= bpp ? px[y * stride + i - bpp] : 0, b = y ? px[(y - 1) * stride + i] : 0, c = i >= bpp && y ? px[(y - 1) * stride + i - bpp] : 0;
      const pr = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (() => { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })();
      px[y * stride + i] = (x + pr) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += 0.2126 * px[i * bpp] + 0.7152 * px[i * bpp + 1] + 0.0722 * px[i * bpp + 2];
  return sum / (w * h);
}
for (const f of process.argv.slice(2)) console.log(`${mean(f).toFixed(2)}  ${f}`);
