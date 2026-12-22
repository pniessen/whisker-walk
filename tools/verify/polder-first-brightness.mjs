// Mean brightness of each before/after picture pair (node tools/verify/polder-first-brightness.mjs <pics-dir>); stands in for ~/tripq/brightness.py where python is not allowed. Prints the change in percent and counts pairs over 2%.
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

/** @param {string} file */
function mean(file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, bpp = 4;
  /** @type {Buffer[]} */ const data = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); bpp = b[p + 17] === 2 ? 3 : 4; }
    if (type === 'IDAT') data.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data)), stride = w * bpp, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], o = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? px[y * stride + i - bpp] : 0, up = y ? px[(y - 1) * stride + i] : 0, c = i >= bpp && y ? px[(y - 1) * stride + i - bpp] : 0;
      let v = raw[o + i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[y * stride + i] = v & 255;
    }
  }
  let s = 0;
  for (let i = 0; i < px.length; i += bpp) s += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  return s / (w * h);
}
const dir = process.argv[2] ?? 'tools/verify/polder-first-view-r2-pics';
let over = 0;
for (const f of readdirSync(`${dir}/before`).filter((n) => n.endsWith('.png'))) {
  const a = mean(`${dir}/before/${f}`), c = mean(`${dir}/after/${f}`), d = ((c - a) / a) * 100;
  if (Math.abs(d) > 2) over++;
  console.log(`${f}: before ${a.toFixed(1)} after ${c.toFixed(1)} change ${d.toFixed(2)}%`);
}
console.log(`over 2%: ${over}`);
