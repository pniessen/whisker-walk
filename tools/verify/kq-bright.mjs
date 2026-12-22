// Mean brightness of before/after pictures (no libraries): node tools/verify/kq-bright.mjs <pics-dir>
import { readdirSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
function mean(file) {
  const b = readFileSync(file); let o = 8, w = 0, h = 0, ch = 4; const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 2 ? 3 : 4; } else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), st = w * ch; let prev = Buffer.alloc(st), s = 0, p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++], row = Buffer.from(raw.subarray(p, p + st)); p += st;
    for (let i = 0; i < st; i++) {
      const a = i >= ch ? row[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
      row[i] = (row[i] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? up : c))) & 255;
    }
    for (let x = 0; x < w; x++) s += (row[x * ch] + row[x * ch + 1] + row[x * ch + 2]) / 3;
    prev = row;
  }
  return s / (w * h);
}
const dir = process.argv[2];
for (const n of readdirSync(`${dir}/after`).filter((x) => x.endsWith('.png'))) {
  const a = mean(`${dir}/before/${n}`), c = mean(`${dir}/after/${n}`);
  console.log(n.padEnd(34), a.toFixed(1), c.toFixed(1), `${((c / a - 1) * 100).toFixed(2)}%`);
}
