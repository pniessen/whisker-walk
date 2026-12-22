// Mean brightness of a PNG (8-bit, non-interlaced), whole picture or a box: node tools/verify/png-mean.mjs a.png [x0 y0 x1 y1]
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function decode(/** @type {string} */ file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[y * stride + x - ch] : 0, up = y ? out[(y - 1) * stride + x] : 0, c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
      const pr = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? up : c);
      out[y * stride + x] = (row[x] + pr) & 255;
    }
  }
  return { w, h, ch, out };
}

if (process.argv[1].endsWith('png-mean.mjs')) {
  const [file, ...box] = process.argv.slice(2);
  const { w, h, ch, out } = decode(file);
  const [x0, y0, x1, y1] = box.length ? box.map(Number) : [0, 0, w, h];
  let s = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * ch; s += 0.2126 * out[i] + 0.7152 * out[i + 1] + 0.0722 * out[i + 2]; n++; }
  console.log((s / n).toFixed(2));
}
