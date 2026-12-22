// node tools/verify/imgbright.mjs FOLDER : the same check as ~/tripq/brightness.py (mean grey of FOLDER/before/X against FOLDER/after/X, limit 2%), for machines
// where python is not allowed. Reads 8-bit PNGs (Chrome screenshots) with node's zlib; mean of the Rec.601 grey over a 4x-thinned grid.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

function decode(file) {
  const b = readFileSync(file);
  let o = 8; let w = 0; let h = 0; let ch = 3; const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o); const type = b.toString('ascii', o + 4, o + 8); const d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 0; if (d[8] !== 8 || d[12] || !ch) throw new Error('unsupported PNG'); }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)); const stride = w * ch; const out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[y * stride + x - ch] : 0; const up = y ? out[(y - 1) * stride + x] : 0; const c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      const v = raw[src + x];
      const p = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : (() => { const pp = a + up - c; const pa = Math.abs(pp - a); const pb = Math.abs(pp - up); const pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; })();
      out[y * stride + x] = (v + p) & 255;
    }
  }
  return { w, h, ch, px: out };
}
const mean = ({ w, h, ch, px }) => { let s = 0; let n = 0; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const i = (y * w + x) * ch; s += ch >= 3 ? 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] : px[i]; n++; } return s / n; };
const dir = process.argv[2]; let bad = 0; let n = 0;
for (const f of readdirSync(join(dir, 'after')).filter((x) => x.endsWith('.png')).sort()) {
  const bf = join(dir, 'before', f); if (!existsSync(bf)) continue;
  const m0 = mean(decode(bf)); const m1 = mean(decode(join(dir, 'after', f))); const c = (100 * (m1 - m0)) / Math.max(m0, 1);
  n++; const over = Math.abs(c) > 2; if (over) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(2)}%  ${over ? 'TOO MUCH' : 'ok'}  ${f}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
