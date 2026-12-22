// Same job as ~/tripq/brightness.py (python is not allowed on the VM): mean brightness of before/X against after/X, limit 2%. node tools/verify/castlehill-brightness.mjs FOLDER
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma (0..255) of an 8-bit non-interlaced PNG. @param {string} file */
function mean(file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ct = b[p + 17]; }
    if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.299 * line[x * bpp] + 0.587 * line[x * bpp + 1] + 0.114 * line[x * bpp + 2];
    prev = line;
  }
  return sum / (w * h);
}

const d = process.argv[2];
let bad = 0, n = 0;
for (const f of readdirSync(join(d, 'after')).sort()) {
  if (!f.endsWith('.png') || !existsSync(join(d, 'before', f))) continue;
  const m0 = mean(join(d, 'before', f)), m1 = mean(join(d, 'after', f)), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${f}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad > 0 || !n ? 1 : 0);
