// Mean brightness of PNG files (8-bit RGB/RGBA, no deps): node tools/verify/png-mean.mjs a.png b.png ...
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

for (const f of process.argv.slice(2)) {
  const b = readFileSync(f);
  let o = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (o < b.length) {
    const n = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8);
    if (t === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ch = b[o + 17] === 6 ? 4 : 3; }
    if (t === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + n));
    o += 12 + n;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const st = w * ch;
  let prev = Buffer.alloc(st), sum = 0;
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (st + 1)], row = Buffer.from(raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)));
    for (let i = 0; i < st; i++) {
      const a = i >= ch ? row[i - ch] : 0, u = prev[i], c = i >= ch ? prev[i - ch] : 0;
      const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
      row[i] = (row[i] + (ft === 0 ? 0 : ft === 1 ? a : ft === 2 ? u : ft === 3 ? (a + u) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? u : c)) & 255;
    }
    for (let x = 0; x < w; x++) sum += (row[x * ch] + row[x * ch + 1] + row[x * ch + 2]) / 3;
    prev = row;
  }
  console.log(f.split('/').slice(-2).join('/'), (sum / (w * h)).toFixed(2));
}
