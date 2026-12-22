// Same check as ~/tripq/brightness.py (mean luma change before/ -> after/, limit 2%), for machines without Python. node tools/verify/jungle-nature-corners-brightness.mjs <pics-folder>
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function meanLuma(file) {
  const b = readFileSync(file); let p = 8; let w = 0, h = 0, ct = 0; const idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p); const type = b.toString('ascii', p + 4, p + 8); const d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error('unsupported png ' + file);
  const raw = inflateSync(Buffer.concat(idat)); const stride = w * bpp; let prev = Buffer.alloc(stride); let sum = 0; let o = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[o++]; const row = Buffer.from(raw.subarray(o, o + stride)); o += stride;
    for (let i = 0; i < stride; i++) { const a = i >= bpp ? row[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0; let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1; else if (f === 4) { const pp = a + u - c, pa = Math.abs(pp - a), pb = Math.abs(pp - u), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } row[i] = v & 255; }
    for (let x = 0; x < w; x++) sum += 0.299 * row[x * bpp] + 0.587 * row[x * bpp + 1] + 0.114 * row[x * bpp + 2];
    prev = row;
  }
  return sum / (w * h);
}
const dir = process.argv[2]; let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const a = join(dir, 'after', name), b = join(dir, 'before', name); if (!existsSync(b)) continue;
  const m0 = meanLuma(b), m1 = meanLuma(a); const c = (100 * (m1 - m0)) / Math.max(m0, 1); n++; const f = Math.abs(c) > 2; if (f) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1)}%  ${f ? 'TOO MUCH' : 'ok'}  ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
