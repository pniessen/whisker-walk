// Tiny helper for the picture passes: how much of the picture changed between two PNGs, and how bright each is.
//   node tools/verify/pngdiff.mjs a.png b.png      -> mean brightness of each, and the share of pixels that differ by more than 24 (of 255)
//   node tools/verify/pngdiff.mjs a.png            -> mean brightness only
// (8-bit RGB or RGBA PNGs, not interlaced: what Chrome writes. No packages.)
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function readPng(file) {
  const b = readFileSync(file);
  let p = 8; let w = 0; let h = 0; let ct = 0; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p); const type = b.toString('latin1', p + 4, p + 8); const d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3; const raw = inflateSync(Buffer.concat(idat)); const px = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w * bpp + 1)]; const row = raw.subarray(y * (w * bpp + 1) + 1, (y + 1) * (w * bpp + 1));
    for (let x = 0; x < w * bpp; x++) {
      const a = x >= bpp ? px[y * w * bpp + x - bpp] : 0; const up = y ? px[(y - 1) * w * bpp + x] : 0; const c = x >= bpp && y ? px[(y - 1) * w * bpp + x - bpp] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c); const pb = Math.abs(a - c); const pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[y * w * bpp + x] = v & 255;
    }
  }
  return { w, h, bpp, px };
}
const bright = (i) => { let s = 0; for (let k = 0; k < i.w * i.h; k++) s += (i.px[k * i.bpp] + i.px[k * i.bpp + 1] + i.px[k * i.bpp + 2]) / 3; return s / (i.w * i.h); };
const [fa, fb] = process.argv.slice(2);
if (fa) {
  const a = readPng(fa); console.log('brightness', fa, bright(a).toFixed(2));
  if (fb) {
    const b = readPng(fb); console.log('brightness', fb, bright(b).toFixed(2));
    let n = 0; for (let k = 0; k < a.w * a.h; k++) { let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.px[k * a.bpp + c] - b.px[k * b.bpp + c])); if (d > 24) n++; }
    console.log('pixels that differ', ((100 * n) / (a.w * a.h)).toFixed(2) + '%');
  }
}
