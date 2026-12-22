#!/usr/bin/env node
// Same check as ~/tripq/brightness.py (that one needs python, which this machine's job rules refuse): FOLDER/before/X against FOLDER/after/X, change in mean brightness (Pillow's 'L': 299/587/114), limit 2%.
//   node tools/verify/pngbright.mjs tools/verify/castlehill-light-and-color-pics
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file the mean luma of an 8-bit, non-interlaced PNG (RGB or RGBA) */
function meanLuma(file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4, bd = 8;
  const idat = /** @type {Buffer[]} */ ([]);
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 0; if (bd !== 8 || !ch || d[12]) throw new Error(`${file}: only 8-bit RGB(A) without interlace`); }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, img = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? img[y * stride + x - ch] : 0, up = y ? img[(y - 1) * stride + x] : 0, c = x >= ch && y ? img[(y - 1) * stride + x - ch] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      img[y * stride + x] = (raw[src + x] + pred) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += (img[i * ch] * 299 + img[i * ch + 1] * 587 + img[i * ch + 2] * 114) / 1000;
  return sum / (w * h);
}

const dir = process.argv[2];
let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const a = join(dir, 'after', name), b = join(dir, 'before', name);
  if (!existsSync(b)) continue;
  const m0 = meanLuma(b), m1 = meanLuma(a), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS: before/ and after/ need the same file names');
process.exit(bad || !n ? 1 : 0);
