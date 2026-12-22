#!/usr/bin/env node
// Measures pictures without python: a small PNG reader (8-bit, not interlaced: what Chrome's screenshots are).
//   node tools/verify/pngmeasure.mjs bright <pics-folder>            mean brightness change, after against before, same file names (limit 2%)
//   node tools/verify/pngmeasure.mjs contrast <png> px,py gx,gy ...   colour distance, path square against the ground beside it (40 x 40 means, as ~/tripq/contrast.py)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

/** @returns {{ w: number, h: number, px: Uint8Array, ch: number }} */
function read(/** @type {string} */ file) {
  const b = readFileSync(file);
  let o = 8, w = 0, h = 0, ch = 3;
  /** @type {Buffer[]} */ const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3; } else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, px = new Uint8Array(w * h * ch);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? px[dst + i - ch] : 0, up = y ? px[dst - stride + i] : 0, c = i >= ch && y ? px[dst - stride + i - ch] : 0;
      let v = raw[src + i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[dst + i] = v & 255;
    }
  }
  return { w, h, px, ch };
}
const mean = (/** @type {ReturnType<typeof read>} */ im, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1) => {
  const m = [0, 0, 0]; let n = 0;
  for (let y = Math.max(0, y0); y < Math.min(im.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(im.w, x1); x++) { for (let k = 0; k < 3; k++) m[k] += im.px[(y * im.w + x) * im.ch + k]; n++; }
  return m.map((v) => v / Math.max(1, n));
};
const [mode, a, ...rest] = process.argv.slice(2);
if (mode === 'bright') {
  let bad = 0, n = 0;
  for (const f of readdirSync(join(a, 'after')).filter((x) => x.endsWith('.png')).sort()) {
    if (!existsSync(join(a, 'before', f))) continue;
    const lum = (/** @type {string} */ p) => { const im = read(p), m = mean(im, 0, 0, im.w, im.h); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
    const b = lum(join(a, 'before', f)), c = lum(join(a, 'after', f)), pct = (100 * (c - b)) / Math.max(1, b);
    n++; if (Math.abs(pct) > 2) bad++;
    console.log(`${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%  ${Math.abs(pct) > 2 ? 'TOO MUCH' : 'ok'}  ${f}`);
  }
  console.log(`${n} views, ${bad} over 2%`);
} else if (mode === 'contrast') {
  const im = read(a), pts = rest.map((s) => s.split(',').map(Number)), out = [];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const [p, g] = [pts[i], pts[i + 1]].map(([x, y]) => mean(im, x - 20, y - 20, x + 20, y + 20));
    out.push(Math.hypot(p[0] - g[0], p[1] - g[1], p[2] - g[2]));
    console.log(`${pts[i]} against ${pts[i + 1]}: ${out.at(-1)?.toFixed(0)}`);
  }
  console.log(`mean ${(out.reduce((s, v) => s + v, 0) / out.length).toFixed(0)}`);
}
