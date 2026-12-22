#!/usr/bin/env node
// Mean brightness (0..255, Rec. 709 luma) of PNG pictures, for the "as bright as main within 2%" check of a beauty pass: node tools/verify/pngmean.mjs before/a.png after/a.png ...
// Reads 8-bit, non-interlaced RGB or RGBA PNGs only (what Chrome's screenshot makes). No dependency.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 4;
  /** @type {Buffer[]} */ const data = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), body = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); ch = body[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') data.push(body);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data)), stride = w * ch, out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[y * stride + x - ch] : 0, up = y ? out[(y - 1) * stride + x] : 0, c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      out[y * stride + x] = (row[x] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : paeth)) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += 0.2126 * out[i * ch] + 0.7152 * out[i * ch + 1] + 0.0722 * out[i * ch + 2];
  return sum / (w * h);
}
for (const f of process.argv.slice(2)) console.log(mean(f).toFixed(2), f);
