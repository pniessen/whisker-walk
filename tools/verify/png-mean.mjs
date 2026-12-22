// Mean brightness (0-255) of the lower 60% of PNG screenshots (8-bit RGB/RGBA, no interlace), to compare a before and an after picture: node tools/verify/png-mean.mjs a.png b.png
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function mean(file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ch = b[o + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, img = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? img[row + x - ch] : 0, up = y ? img[row - stride + x] : 0, c = x >= ch && y ? img[row - stride + x - ch] : 0;
      const p = Math.abs(a + up - c - a) <= Math.abs(a + up - c - up) && Math.abs(a + up - c - a) <= Math.abs(a + up - c - c) ? a : Math.abs(a + up - c - up) <= Math.abs(a + up - c - c) ? up : c;
      img[row + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : p)) & 255;
    }
  }
  let sum = 0, n = 0;
  for (let y = Math.floor(h * 0.4); y < h; y++) for (let x = 0; x < w; x++) { const i = y * stride + x * ch; sum += (img[i] + img[i + 1] + img[i + 2]) / 3; n++; }
  return sum / n;
}
for (const f of process.argv.slice(2)) console.log(f.split('/').slice(-2).join('/'), mean(f).toFixed(1));
