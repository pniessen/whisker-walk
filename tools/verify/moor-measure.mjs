#!/usr/bin/env node
// Moor ground texture: the same two measures as ~/tripq/contrast.py and brightness.py, in node (no python here).
//   node tools/verify/moor-measure.mjs contrast PICTURE px,py gx,gy [px,py gx,gy ...]   colour distance path against ground, 40x40 means
//   node tools/verify/moor-measure.mjs brightness FOLDER                                  mean brightness change after against before (limit 2%)
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

function png(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, bpp = 3, idat = /** @type {Buffer[]} */ ([]);
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bpp = d[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[y * stride + x] = v & 255;
    }
  }
  return { w, h, bpp, px };
}
const mean = (/** @type {ReturnType<typeof png>} */ im, /** @type {number} */ cx, /** @type {number} */ cy) => {
  const s = [0, 0, 0]; let n = 0;
  for (let y = cy - 20; y < cy + 20; y++) for (let x = cx - 20; x < cx + 20; x++) { const i = (y * im.w + x) * im.bpp; s[0] += im.px[i]; s[1] += im.px[i + 1]; s[2] += im.px[i + 2]; n++; }
  return s.map((v) => v / n);
};
const [cmd, a, ...rest] = process.argv.slice(2);
if (cmd === 'contrast') {
  const im = png(a), pts = rest.map((s) => s.split(',').map(Number)), r = [];
  for (let i = 0; i < pts.length; i += 2) { const p = mean(im, ...pts[i]), g = mean(im, ...pts[i + 1]); r.push(Math.hypot(p[0] - g[0], p[1] - g[1], p[2] - g[2])); }
  console.log(r.map((v) => v.toFixed(0)).join(' '), 'mean', (r.reduce((s, v) => s + v, 0) / r.length).toFixed(0));
} else if (cmd === 'brightness') {
  const lum = (/** @type {string} */ f) => { const im = png(f); let s = 0; for (let i = 0; i < im.px.length; i += im.bpp) s += 0.299 * im.px[i] + 0.587 * im.px[i + 1] + 0.114 * im.px[i + 2]; return s / (im.px.length / im.bpp); };
  let bad = 0;
  for (const f of readdirSync(join(a, 'after')).filter((n) => n.endsWith('.png')).sort()) { const c = (100 * (lum(join(a, 'after', f)) - lum(join(a, 'before', f)))) / lum(join(a, 'before', f)); if (Math.abs(c) > 2) bad++; console.log(`${c >= 0 ? '+' : ''}${c.toFixed(1)}% ${Math.abs(c) > 2 ? 'TOO MUCH' : 'ok'} ${f}`); }
  console.log(`${bad} over 2%`);
}
