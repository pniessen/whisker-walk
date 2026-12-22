#!/usr/bin/env node
// Compares FOLDER/before/X.png with FOLDER/after/X.png (same names): prints each pair's change in mean brightness (the HQ limit is 2%), and writes FOLDER/diff/X.png, the change times 6 on grey.
//   node tools/verify/pngdiff.mjs tools/verify/lakefen-light-and-color-pics
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { inflateSync, deflateSync, crc32 } from 'node:zlib';
import { join } from 'node:path';

function decode(/** @type {Buffer} */ buf) {
  let p = 8, w = 0, h = 0, ch = 4;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ch = data[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? out[y * stride + x - ch] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      out[y * stride + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  return { w, h, ch, px: out };
}
function encode(/** @type {number} */ w, /** @type {number} */ h, /** @type {Buffer} */ rgb) {
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (/** @type {string} */ t, /** @type {Buffer} */ d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const dir = process.argv[2];
mkdirSync(join(dir, 'diff'), { recursive: true });
let bad = 0, n = 0;
for (const name of readdirSync(join(dir, 'after')).filter((f) => f.endsWith('.png')).sort()) {
  let A, B;
  try { A = decode(readFileSync(join(dir, 'before', name))); B = decode(readFileSync(join(dir, 'after', name))); } catch { continue; }
  const lum = (/** @type {ReturnType<typeof decode>} */ I, /** @type {number} */ i) => 0.299 * I.px[i * I.ch] + 0.587 * I.px[i * I.ch + 1] + 0.114 * I.px[i * I.ch + 2];
  let sa = 0, sb = 0;
  const out = Buffer.alloc(A.w * A.h * 3);
  for (let i = 0; i < A.w * A.h; i++) {
    sa += lum(A, i); sb += lum(B, i);
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.max(0, Math.min(255, 128 + (B.px[i * B.ch + k] - A.px[i * A.ch + k]) * 6));
  }
  const c = (100 * (sb - sa)) / Math.max(sa, 1);
  n++; if (Math.abs(c) > 2) bad++;
  console.log(`${c >= 0 ? '+' : ''}${c.toFixed(2)}%  ${Math.abs(c) > 2 ? 'TOO MUCH' : 'ok'}  ${name}`);
  writeFileSync(join(dir, 'diff', name), encode(A.w, A.h, out));
}
console.log(`${n} views, ${bad} over 2%`);
