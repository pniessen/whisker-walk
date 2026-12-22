#!/usr/bin/env node
// Same measure as ~/tripq/brightness.py, in node (no python here): FOLDER/before/X against FOLDER/after/X, mean grey (ITU luma) over the whole picture,
// the change in percent; limit 2% for every view. Reads the PNGs Chrome writes (8-bit, not interlaced).   node tools/verify/reef-first-view-brightness.mjs FOLDER
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file); let p = 8; let w = 0; let h = 0; let ct = 0; const idat = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p); const t = b.toString('latin1', p + 4, p + 8);
    if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ct = b[p + 17]; if (b[p + 16] !== 8 || b[p + 20]) throw new Error('only 8-bit, not interlaced'); }
    if (t === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 0 ? 1 : 0; if (!bpp) throw new Error('colour type');
  const raw = inflateSync(Buffer.concat(idat)); const stride = w * bpp; let prev = Buffer.alloc(stride); let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0; const up = prev[i]; const c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c); const pb = Math.abs(a - c); const pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      row[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += bpp === 1 ? row[x] : 0.299 * row[x * bpp] + 0.587 * row[x * bpp + 1] + 0.114 * row[x * bpp + 2];
    prev = row;
  }
  return sum / (w * h);
}
const dir = process.argv[2]; let bad = 0; let n = 0;
for (const name of readdirSync(join(dir, 'after')).sort()) {
  const b = join(dir, 'before', name); if (!name.endsWith('.png') || !existsSync(b)) continue;
  const m0 = mean(b); const m1 = mean(join(dir, 'after', name)); const c = (100 * (m1 - m0)) / Math.max(m0, 1); n++; const f = Math.abs(c) > 2; if (f) bad++;
  console.log(`${(c >= 0 ? '+' : '') + c.toFixed(1).padStart(4)}%  ${f ? 'TOO MUCH' : 'ok      '} ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad > 0 || !n ? 1 : 0);
