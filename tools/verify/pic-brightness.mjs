#!/usr/bin/env node
// Mean brightness of each picture in <folder>/after against the same name in <folder>/before (the same numbers as ~/tripq/brightness.py: luma 0.299 R + 0.587 G + 0.114 B over the whole picture).
//   node tools/verify/pic-brightness.mjs tools/verify/dunes-light-and-color-pics [limit-percent]
// Prints each view's change and "N views, M over 2%". Reads 8-bit PNGs of the kind Chrome writes (no interlace). Pictures are gitignored.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

/** Mean luma of a PNG file. */
function meanLuma(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 2 ? 3 : d[9] === 6 ? 4 : d[9] === 0 ? 1 : 0; if (d[8] !== 8 || d[12] !== 0 || !ch) throw new Error('unsupported PNG'); }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? line[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += ch >= 3 ? 0.299 * line[x * ch] + 0.587 * line[x * ch + 1] + 0.114 * line[x * ch + 2] : line[x * ch];
    prev = line;
  }
  return sum / (w * h);
}

const [dir, limit = '2'] = process.argv.slice(2);
let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const before = join(dir, 'before', name);
  if (!existsSync(before)) continue;
  const m0 = meanLuma(before), m1 = meanLuma(join(dir, 'after', name)), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > Number(limit);
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1)}%  ${over ? 'TOO MUCH' : 'ok'.padEnd(9)} ${name}`);
}
console.log(n ? `${n} views, ${bad} over ${limit}%` : 'NO MATCHING PAIRS: before/ and after/ need the same file names');
process.exit(bad > 0 || !n ? 1 : 0);
