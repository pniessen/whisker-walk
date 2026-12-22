// Same job as ~/tripq/brightness.py, for a machine without Python imaging: mean brightness of each before/ and after/ picture of the same name, limit 2%.
//   node tools/verify/woods-brightness.mjs tools/verify/woods-nature-corners-pics
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** Mean luma (0-255, Pillow's L weights) of an 8-bit non-interlaced PNG. */
function meanLuma(/** @type {string} */ file) {
  const buf = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 3;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ch = data[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, img = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? img[y * stride + x - ch] : 0, b = y ? img[(y - 1) * stride + x] : 0, c = x >= ch && y ? img[(y - 1) * stride + x - ch] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      img[y * stride + x] = (v + pred) & 255;
    }
  }
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += 0.299 * img[i * ch] + 0.587 * img[i * ch + 1] + 0.114 * img[i * ch + 2];
  return sum / (w * h);
}

const dir = process.argv[2];
let n = 0, bad = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  if (!existsSync(join(dir, 'before', name))) continue;
  const b = meanLuma(join(dir, 'before', name)), a = meanLuma(join(dir, 'after', name)), c = (100 * (a - b)) / Math.max(b, 1);
  n++; if (Math.abs(c) > 2) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1).padStart(4)}%  ${Math.abs(c) > 2 ? 'TOO MUCH' : 'ok      '} ${name}`);
}
console.log(n ? `${n} views, ${bad} over 2%` : 'NO MATCHING PAIRS');
process.exit(bad || !n ? 1 : 0);
