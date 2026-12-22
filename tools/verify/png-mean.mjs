#!/usr/bin/env node
// Mean brightness (0 to 255, Rec. 709 luma of the sRGB bytes) of PNG pictures, to hold a before/after pair within 2 percent. 8-bit RGB or RGBA, non-interlaced (what Chrome writes).
//   node tools/verify/png-mean.mjs a.png b.png ...
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

for (const file of process.argv.slice(2)) {
  const buf = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ch = buf[o + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? line[i - ch] : 0, b = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      line[i] = (line[i] + add) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * line[x * ch] + 0.7152 * line[x * ch + 1] + 0.0722 * line[x * ch + 2];
    prev = line;
  }
  console.log(`${(sum / (w * h)).toFixed(2)}  ${file}`);
}
