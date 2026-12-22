#!/usr/bin/env node
// Same as ~/tripq/contrast.py without Python: node tools/verify/pines-contrast.mjs PICTURE PX,PY GX,GY [...]: the colour distance between the path (P) and the ground beside it (G), each the mean of a 40x40 square.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function decode(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, bpp = 3;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); bpp = b[p + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i];
      const a = i >= bpp ? out[y * stride + i - bpp] : 0, u = y ? out[(y - 1) * stride + i] : 0, c = i >= bpp && y ? out[(y - 1) * stride + i - bpp] : 0;
      const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      out[y * stride + i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : paeth)) & 255;
    }
  }
  return { w, h, bpp, data: out };
}
const [file, ...pts] = process.argv.slice(2);
const im = decode(file);
const mean = (/** @type {number} */ cx, /** @type {number} */ cy) => {
  const s = [0, 0, 0]; let n = 0;
  for (let y = cy - 20; y < cy + 20; y++) for (let x = cx - 20; x < cx + 20; x++) { for (let k = 0; k < 3; k++) s[k] += im.data[(y * im.w + x) * im.bpp + k]; n++; }
  return s.map((v) => v / n);
};
const xy = pts.map((s) => s.split(',').map(Number));
const r = [];
for (let i = 0; i + 1 < xy.length; i += 2) {
  const a = mean(xy[i][0], xy[i][1]), g = mean(xy[i + 1][0], xy[i + 1][1]);
  r.push(Math.hypot(a[0] - g[0], a[1] - g[1], a[2] - g[2]));
  console.log(`${xy[i]} against ${xy[i + 1]}: ${r[r.length - 1].toFixed(0)}`);
}
console.log(`mean ${(r.reduce((s, v) => s + v, 0) / r.length).toFixed(0)}`);
