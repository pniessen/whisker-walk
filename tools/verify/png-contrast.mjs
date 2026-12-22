#!/usr/bin/env node
// Path contrast and brightness of PNG pictures, in plain node (the same sums as ~/tripq/contrast.py and brightness.py, for machines where only node may run).
//   node tools/verify/png-contrast.mjs PICTURE PX,PY GX,GY [PX,PY GX,GY ...]   colour distance of two 40x40 squares, path against the ground beside it
//   node tools/verify/png-contrast.mjs --mean PICTURE [PICTURE ...]            the mean grey of each picture
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG into { w, h, px (RGBA) }. */
export function decode(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), body = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); ch = body[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(body);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = new Uint8Array(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? line[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = up; else if (f === 3) add = (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[i] = (line[i] + add) & 255;
    }
    for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; px[q] = line[x * ch]; px[q + 1] = line[x * ch + 1]; px[q + 2] = line[x * ch + 2]; px[q + 3] = 255; }
    prev = line;
  }
  return { w, h, px };
}
const mean = (/** @type {ReturnType<typeof decode>} */ im, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1) => {
  const s = [0, 0, 0]; let n = 0;
  for (let y = Math.max(0, y0); y < Math.min(im.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(im.w, x1); x++) { const q = (y * im.w + x) * 4; s[0] += im.px[q]; s[1] += im.px[q + 1]; s[2] += im.px[q + 2]; n++; }
  return s.map((v) => v / n);
};
const args = process.argv.slice(2);
if (args[0] === '--mean') {
  for (const f of args.slice(1)) { const im = decode(f), m = mean(im, 0, 0, im.w, im.h); console.log(`${f}: ${((m[0] + m[1] + m[2]) / 3).toFixed(2)}`); }
} else if (args.length) {
  const im = decode(args[0]), pts = args.slice(1).map((s) => s.split(',').map(Number)), r = [];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const [p, g] = [pts[i], pts[i + 1]].map(([x, y]) => mean(im, x - 20, y - 20, x + 20, y + 20));
    r.push(Math.hypot(p[0] - g[0], p[1] - g[1], p[2] - g[2]));
    console.log(`${pts[i]} against ${pts[i + 1]}: ${r[r.length - 1].toFixed(0)}`);
  }
  console.log(`mean ${(r.reduce((a, b) => a + b, 0) / r.length).toFixed(0)}`);
}
