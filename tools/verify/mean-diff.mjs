// node tools/verify/mean-diff.mjs <dir-before> <dir-after>: mean brightness per same-named PNG, and the change in percent. A minimal 8-bit PNG reader (no package).
import { readdirSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
const [a, b] = process.argv.slice(2);
function mean(/** @type {string} */ f) {
  const buf = readFileSync(f);
  let o = 8, w = 0, h = 0, ch = 4;
  /** @type {Buffer[]} */ const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ch = buf[o + 17] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i], l = i >= ch ? px[y * stride + i - ch] : 0, u = y ? px[(y - 1) * stride + i] : 0, ul = y && i >= ch ? px[(y - 1) * stride + i - ch] : 0;
      let v = x;
      if (ft === 1) v = x + l; else if (ft === 2) v = x + u; else if (ft === 3) v = x + ((l + u) >> 1);
      else if (ft === 4) { const p = l + u - ul, pa = Math.abs(p - l), pb = Math.abs(p - u), pc = Math.abs(p - ul); v = x + (pa <= pb && pa <= pc ? l : pb <= pc ? u : ul); }
      px[y * stride + i] = v & 255;
    }
  }
  let s = 0;
  for (let i = 0; i < px.length; i += ch) s += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  return s / (w * h);
}
for (const f of readdirSync(a).filter((n) => n.endsWith('.png'))) {
  const m0 = mean(`${a}/${f}`), m1 = mean(`${b}/${f}`);
  console.log(f, m0.toFixed(1), m1.toFixed(1), `${(((m1 - m0) / m0) * 100).toFixed(2)}%`);
}
