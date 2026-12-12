// How much of each picture is clipped to near white: node tools/verify/treehouse-glow-white.mjs bakery bakeryclose ... (reads treehouse-glow-pics/{before,after}; 8-bit RGB(A) PNG, no dependency)
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

function white(file) {
  const b = readFileSync(file); const w = b.readUInt32BE(16); const h = b.readUInt32BE(20); const ch = b[25] === 6 ? 4 : 3;
  const idat = []; for (let at = 8; at < b.length; at += 12 + b.readUInt32BE(at)) if (b.toString('latin1', at + 4, at + 8) === 'IDAT') idat.push(b.subarray(at + 8, at + 8 + b.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(idat)); const n = w * ch; let prev = Buffer.alloc(n); let count = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (n + 1)]; const row = Buffer.from(raw.subarray(y * (n + 1) + 1, (y + 1) * (n + 1)));
    for (let i = 0; i < n; i++) {
      const a = i >= ch ? row[i - ch] : 0; const u = prev[i]; const c = i >= ch ? prev[i - ch] : 0; const p = a + u - c;
      const paeth = Math.abs(p - a) <= Math.abs(p - u) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - u) <= Math.abs(p - c) ? u : c;
      row[i] = (row[i] + [0, a, u, (a + u) >> 1, paeth][f]) & 255;
    }
    // the play area only: the HUD's cards and the map along the top are left out
    if (y >= 200 && y < 660) for (let i = 0; i < n; i += ch) if (row[i] >= 245 && row[i + 1] >= 245 && row[i + 2] >= 240) count++;
    prev = row;
  }
  return (100 * count) / (w * 460);
}
for (const name of process.argv.slice(2)) console.log(name, ['before', 'after'].map((t) => `${t} ${white(`tools/verify/treehouse-glow-pics/${t}/${name}.png`).toFixed(2)}%`).join('  '));
