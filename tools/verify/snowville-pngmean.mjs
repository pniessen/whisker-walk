#!/usr/bin/env node
// Same numbers as ~/tripq/contrast.py and brightness.py, in node (no python needed): a small PNG reader (8-bit, non-interlaced).
//   node tools/verify/snowville-pngmean.mjs contrast PICTURE PX,PY GX,GY ...   (colour distance between the means of two 40x40 squares, per pair)
//   node tools/verify/snowville-pngmean.mjs bright FOLDER                       (mean luminance of every PNG)
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function readPng(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ct = 0;
  const idat = /** @type {Buffer[]} */ ([]);
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ct = b[o + 17]; }
    if (type === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w * bpp + 1)], src = y * (w * bpp + 1) + 1;
    for (let i = 0; i < w * bpp; i++) {
      const a = i >= bpp ? px[y * w * bpp + i - bpp] : 0, up = y ? px[(y - 1) * w * bpp + i] : 0, c = i >= bpp && y ? px[(y - 1) * w * bpp + i - bpp] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      px[y * w * bpp + i] = (raw[src + i] + pred) & 255;
    }
  }
  return { w, h, bpp, px };
}
const meanAt = (/** @type {ReturnType<typeof readPng>} */ im, /** @type {number} */ cx, /** @type {number} */ cy) => {
  const s = [0, 0, 0]; let n = 0;
  for (let y = cy - 20; y < cy + 20; y++) for (let x = cx - 20; x < cx + 20; x++) { const k = (y * im.w + x) * im.bpp; s[0] += im.px[k]; s[1] += im.px[k + 1]; s[2] += im.px[k + 2]; n++; }
  return s.map((v) => v / n);
};
const [mode, target, ...rest] = process.argv.slice(2);
if (mode === 'contrast') {
  const im = readPng(target), pts = rest.map((s) => s.split(',').map(Number)), out = [];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const a = meanAt(im, pts[i][0], pts[i][1]), g = meanAt(im, pts[i + 1][0], pts[i + 1][1]);
    out.push(Math.hypot(a[0] - g[0], a[1] - g[1], a[2] - g[2]));
    console.log(`${pts[i]} against ${pts[i + 1]}: ${out.at(-1).toFixed(0)}`);
  }
  console.log(`mean ${(out.reduce((x, y) => x + y, 0) / out.length).toFixed(0)}`);
} else {
  for (const f of readdirSync(target).filter((n) => n.endsWith('.png')).sort()) {
    const im = readPng(`${target}/${f}`); let s = 0;
    for (let k = 0; k < im.px.length; k += im.bpp) s += 0.2126 * im.px[k] + 0.7152 * im.px[k + 1] + 0.0722 * im.px[k + 2];
    console.log(f, (s / (im.px.length / im.bpp)).toFixed(1));
  }
}
