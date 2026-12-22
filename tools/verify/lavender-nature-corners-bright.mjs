// Same check as ~/tripq/brightness.py, in Node (no python on the helper machine): node tools/verify/lavender-nature-corners-bright.mjs <pics-folder>
// Compares <folder>/before/X with <folder>/after/X (same names): the change in mean brightness (luma) of each view; the limit is 2% for every view.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join, basename } from 'node:path';

/** Mean luma (0..255) of an 8-bit RGB or RGBA, non-interlaced PNG. */
function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let p = 8, w = 0, h = 0, depth = 0, type = 0;
  /** @type {Buffer[]} */ const data = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('latin1', p + 4, p + 8), body = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; type = body[9]; }
    if (kind === 'IDAT') data.push(body);
    p += 12 + len;
  }
  if (depth !== 8 || (type !== 2 && type !== 6)) throw new Error(`${file}: only 8-bit RGB or RGBA`);
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(data)), out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + x] = v & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += 0.299 * out[i * bpp] + 0.587 * out[i * bpp + 1] + 0.114 * out[i * bpp + 2];
  return sum / (w * h);
}

const dir = process.argv[2];
let bad = 0, n = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  const before = join(dir, 'before', name);
  if (!existsSync(before)) continue;
  const [m0, m1] = [meanLuma(before), meanLuma(join(dir, 'after', name))], c = (100 * (m1 - m0)) / Math.max(m0, 1), over = Math.abs(c) > 2;
  n += 1; bad += over ? 1 : 0;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${over ? 'TOO MUCH' : 'ok      '} ${basename(name)}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS: before/ and after/ need the same file names');
process.exit(bad > 0 || !n ? 1 : 0);
