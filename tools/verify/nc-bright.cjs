// mean brightness of each before/after pair (a stand-in for ~/tripq/brightness.py, which this machine may not run): node nc-bright.cjs <pics-folder>
const fs = require('fs'), zlib = require('zlib'), path = require('path');
function mean(file) {
  const b = fs.readFileSync(file); let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8); if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ct = b[p + 17]; } if (t === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp; let prev = Buffer.alloc(stride), sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) sum += 0.2126 * line[x * bpp] + 0.7152 * line[x * bpp + 1] + 0.0722 * line[x * bpp + 2];
    prev = line;
  }
  return sum / (w * h);
}
const dir = process.argv[2]; let over = 0;
for (const f of fs.readdirSync(path.join(dir, 'before')).filter((n) => n.endsWith('.png')).sort()) {
  const a = path.join(dir, 'after', f); if (!fs.existsSync(a)) continue;
  const m0 = mean(path.join(dir, 'before', f)), m1 = mean(a), d = ((m1 - m0) / m0) * 100;
  if (Math.abs(d) > 2) over++;
  console.log(`${f}: before ${m0.toFixed(1)} after ${m1.toFixed(1)} change ${d.toFixed(2)}%`);
}
console.log(`${over} over 2%`);
