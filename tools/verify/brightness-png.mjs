#!/usr/bin/env node
// Same check as ~/tripq/brightness.py, without Python: node tools/verify/brightness-png.mjs <pics-folder>
// Compares <folder>/before/X.png with <folder>/after/X.png (same names): mean brightness (Rec. 601 luma of the full picture), limit 2% per view.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma of an 8-bit, non-interlaced RGB/RGBA PNG (what Chrome writes). */
function meanLuma(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 3;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; if (d[8] !== 8 || d[12] !== 0 || (d[9] !== 6 && d[9] !== 2)) throw new Error(`${file}: unsupported PNG`); }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[y * stride + x - ch] : 0, up = y ? out[(y - 1) * stride + x] : 0, c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      out[y * stride + x] = v & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < out.length; i += ch) sum += 0.299 * out[i] + 0.587 * out[i + 1] + 0.114 * out[i + 2];
  return sum / (w * h);
}

const dir = process.argv[2];
let n = 0, bad = 0;
for (const f of readdirSync(join(dir, 'after')).filter((x) => x.endsWith('.png')).sort()) {
  if (!existsSync(join(dir, 'before', f))) continue;
  const m0 = meanLuma(join(dir, 'before', f)), m1 = meanLuma(join(dir, 'after', f)), c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
  n++; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${f}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
