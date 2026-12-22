// Same check as ~/tripq/brightness.py (mean luma of before/ vs after/, same names, limit 2%), for machines without python. Plain 8-bit PNGs only.
//   node tools/verify/brightness-node.mjs <pics-folder>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';
function luma(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= bpp ? px[y * stride + x - bpp] : 0, u = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let r = v;
      if (f === 1) r = v + a; else if (f === 2) r = v + u; else if (f === 3) r = v + ((a + u) >> 1);
      else if (f === 4) { const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? u : c); }
      px[y * stride + x] = r & 255;
    }
  }
  let s = 0;
  for (let i = 0; i < w * h; i++) s += 0.299 * px[i * bpp] + 0.587 * px[i * bpp + 1] + 0.114 * px[i * bpp + 2];
  return s / (w * h);
}
const dir = process.argv[2];
let n = 0, bad = 0;
for (const f of readdirSync(join(dir, 'after')).filter((x) => x.endsWith('.png')).sort()) {
  const a = luma(join(dir, 'before', f)), c = luma(join(dir, 'after', f)), pct = (100 * (c - a)) / Math.max(a, 1);
  n++; if (Math.abs(pct) > 2) bad++;
  console.log(`${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%  ${Math.abs(pct) > 2 ? 'TOO MUCH' : 'ok'}  ${f}`);
}
console.log(`${n} views, ${bad} over 2%`);
