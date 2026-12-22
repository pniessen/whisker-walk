#!/usr/bin/env node
// pic-brightness.mjs FOLDER: the same measure as ~/tripq/brightness.py (mean brightness of FOLDER/after/X against FOLDER/before/X, limit 2%), with no Python: a small PNG reader (8-bit, not interlaced).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

/** Mean luma (0..255) of a PNG file. */
function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let pos = 8; let w = 0; let h = 0; let ch = 3; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos); const type = buf.toString('ascii', pos + 4, pos + 8); const body = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); ch = body[9] === 6 ? 4 : body[9] === 2 ? 3 : body[9] === 0 ? 1 : 0; if (body[8] !== 8 || body[12] !== 0 || !ch) throw new Error(`${file}: unsupported PNG`); }
    if (type === 'IDAT') idat.push(body);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)); const stride = w * ch; let prev = Buffer.alloc(stride); let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? line[i - ch] : 0; const b = prev[i]; const c = i >= ch ? prev[i - ch] : 0;
      const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
      line[i] = (line[i] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
    for (let x = 0; x < w; x++) sum += ch >= 3 ? 0.299 * line[x * ch] + 0.587 * line[x * ch + 1] + 0.114 * line[x * ch + 2] : line[x * ch];
    prev = line;
  }
  return sum / (w * h);
}

const dir = process.argv[2]; let n = 0; let bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const b = join(dir, 'before', name); if (!existsSync(b)) continue;
  const m0 = meanLuma(b); const m1 = meanLuma(join(dir, 'after', name)); const c = (100 * (m1 - m0)) / Math.max(m0, 1); n++;
  const over = Math.abs(c) > 2; if (over) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad > 0 || !n ? 1 : 0);
