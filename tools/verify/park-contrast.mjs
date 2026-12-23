#!/usr/bin/env node
// Colour distance between the path and the ground beside it (the same measure as ~/tripq/contrast.py: each the mean of a 40x40 square), and a picture's mean brightness. Plain node (no image library).
//   node tools/verify/park-contrast.mjs PICTURE.png PX,PY GX,GY [PX,PY GX,GY ...]     |     node tools/verify/park-contrast.mjs --bright DIR
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @param {string} file */
function decode(file) {
  const b = readFileSync(file);
  let p = 8, w = 0, h = 0, ch = 3;
  /** @type {Buffer[]} */ const idat = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8);
    if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ch = b[p + 17] === 6 ? 4 : 3; }
    if (t === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const raw = inflateSync(Buffer.concat(idat)), st = w * ch, out = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let i = 0; i < st; i++) {
      const x = raw[y * (st + 1) + 1 + i], a = i >= ch ? out[y * st + i - ch] : 0, u = y ? out[(y - 1) * st + i] : 0, c = i >= ch && y ? out[(y - 1) * st + i - ch] : 0;
      const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c);
      out[y * st + i] = (x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? u : c)) & 255;
    }
  }
  return { w, h, ch, d: out };
}
/** @param {ReturnType<typeof decode>} im @param {number} cx @param {number} cy */
function mean(im, cx, cy) {
  const s = [0, 0, 0]; let n = 0;
  for (let y = cy - 20; y < cy + 20; y++) for (let x = cx - 20; x < cx + 20; x++) { for (let q = 0; q < 3; q++) s[q] += im.d[(y * im.w + x) * im.ch + q]; n++; }
  return s.map((v) => v / n);
}
const args = process.argv.slice(2);
if (args[0] === '--bright') {
  for (const f of readdirSync(args[1]).filter((n) => n.endsWith('.png')).sort()) {
    const im = decode(join(args[1], f)); let s = 0;
    for (let i = 0; i < im.w * im.h; i++) s += 0.2126 * im.d[i * im.ch] + 0.7152 * im.d[i * im.ch + 1] + 0.0722 * im.d[i * im.ch + 2];
    console.log(f, (s / (im.w * im.h)).toFixed(1));
  }
} else {
  const im = decode(args[0]), pts = args.slice(1).map((s) => s.split(',').map(Number)), r = [];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const a = mean(im, pts[i][0], pts[i][1]), g = mean(im, pts[i + 1][0], pts[i + 1][1]);
    r.push(Math.hypot(a[0] - g[0], a[1] - g[1], a[2] - g[2])); console.log(`${pts[i]} against ${pts[i + 1]}: ${r[r.length - 1].toFixed(0)}`);
  }
  console.log(`mean ${(r.reduce((a, b) => a + b, 0) / r.length).toFixed(0)}`);
}
