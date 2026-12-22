// Mean brightness of each before/after picture pair (8-bit PNG), percent difference. Usage: node tools/verify/savanna-brightness.mjs <pics-folder>
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function mean(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ch = b[o + 17] === 2 ? 3 : 4; }
    if (type === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch;
  let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? line[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
      line[i] = (line[i] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? up : c))) & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * line[x * ch] + 0.7152 * line[x * ch + 1] + 0.0722 * line[x * ch + 2];
    prev = line;
  }
  return sum / (w * h);
}
const dir = process.argv[2];
let over = 0;
for (const f of readdirSync(join(dir, 'before')).filter((n) => n.endsWith('.png'))) {
  const a = mean(join(dir, 'before', f)), c = mean(join(dir, 'after', f)), d = ((c - a) / a) * 100;
  if (Math.abs(d) > 2) over++;
  console.log(`${f}: before ${a.toFixed(1)} after ${c.toFixed(1)} change ${d.toFixed(2)}%`);
}
console.log(`views over 2%: ${over}`);
