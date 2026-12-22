#!/usr/bin/env node
// Same check as ~/tripq/brightness.py (python is not available to this session): mean luma (ITU-R 601, as PIL's "L") of each before/ and after/ picture with the same name; limit 2%.
//   node tools/verify/redrockdesert-first-view-brightness.mjs tools/verify/redrockdesert-first-view-pics
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join, basename } from 'node:path';

function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let pos = 8, w = 0, h = 0, bpp = 3;
  /** @type {Buffer[]} */ const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bpp = data[9] === 6 ? 4 : 3; if (data[8] !== 8 || data[12] !== 0) throw new Error(`${file}: only 8-bit, non-interlaced PNG`); }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[y * stride + i - bpp] : 0, b = y ? out[(y - 1) * stride + i] : 0, c = i >= bpp && y ? out[(y - 1) * stride + i - bpp] : 0;
      let v = raw[src + i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + i] = v & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < h * w; i++) sum += 0.299 * out[i * bpp] + 0.587 * out[i * bpp + 1] + 0.114 * out[i * bpp + 2];
  return sum / (h * w);
}

const dir = process.argv[2];
let bad = 0, n = 0;
for (const name of readdirSync(join(dir, 'after')).filter((x) => x.endsWith('.png')).sort()) {
  if (!existsSync(join(dir, 'before', name))) continue;
  const b = meanLuma(join(dir, 'before', name)), a = meanLuma(join(dir, 'after', name)), c = (100 * (a - b)) / Math.max(b, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${basename(name)}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
