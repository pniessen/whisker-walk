#!/usr/bin/env node
// Mean brightness (0 to 255) of PNG pictures, for the "within 2 % of main" check: node tools/verify/mean-brightness.mjs a.png b.png ...
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

for (const file of process.argv.slice(2)) {
  const buf = readFileSync(file);
  let pos = 8, w = 0, h = 0, ch = 4;
  const parts = /** @type {Buffer[]} */ ([]);
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ch = data[9] === 2 ? 3 : 4; }
    if (type === 'IDAT') parts.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = w * ch, prev = Buffer.alloc(stride), row = Buffer.alloc(stride);
  let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? row[i - ch] : 0, b = prev[i], c = i >= ch ? prev[i - ch] : 0, s = src[i] ?? 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      row[i] = (s + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * row[x * ch] + 0.7152 * row[x * ch + 1] + 0.0722 * row[x * ch + 2];
    row.copy(prev);
  }
  console.log(`${(sum / (w * h)).toFixed(2)}  ${file}`);
}
