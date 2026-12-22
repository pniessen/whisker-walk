// node tools/verify/png-mean.mjs file.png [x0 y0 x1 y1]: the mean colour (and luminance) of a PNG, or of a box in it. 8-bit, not interlaced.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function decode(path) {
  const b = readFileSync(path);
  let o = 8, w = 0, h = 0, ch = 4; const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 1; }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[y * stride + x - ch] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = x >= ch && y ? px[(y - 1) * stride + x - ch] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      px[y * stride + x] = (src[x] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : paeth)) & 255;
    }
  }
  return { w, h, ch, px };
}

export function mean({ w, h, ch, px }, x0 = 0, y0 = 0, x1 = w, y1 = h) {
  let r = 0, g = 0, bl = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * ch; r += px[i]; g += px[i + 1]; bl += px[i + 2]; n++; }
  return [r / n, g / n, bl / n].map((v) => Math.round(v * 10) / 10);
}

if (process.argv[1]?.endsWith('png-mean.mjs')) {
  const [file, ...box] = process.argv.slice(2);
  const m = mean(decode(file), ...box.map(Number));
  console.log(m.join(' '), 'lum', Math.round((0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) * 10) / 10);
}
