// Makes verify-polder-wind.html and polder-wind-shot.mjs from the birds pass's page and shooter (one-off helper).
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('tools/verify/verify-polder-birds.html', 'utf8');
s = s.replace('Tulip Polder: birds and insects, before and after', 'Tulip Polder: wind and motion, before and after');
s = s.replace(/const SPOTS = \{[\s\S]*?\n  \};/, `const SPOTS = {
    'walk-entry-north': { cat: [50, 36, N], t: 20 },
    'walk-mill': { cat: [20, -12, W + 6], t: 20 },
    'walk-canal': { cat: [16, 2, W - 15], t: 20 },
    'walk-poplars': { cat: [44, -8, N - 20], t: 20 },
    'close-poplar': { eye: [36, 2.2, -24], look: [40, 5, -32], cat: [38, -26], t: 20 },
    'close-mill': { eye: [-20, 3, -8], look: [-36, 13, -18], cat: [-22, -9], t: 20 },
    'close-reeds': { eye: [12, 0.9, 0], look: [8, 0.8, -4], cat: [13, 1], t: 20 },
    'cat-canal': { eye: [18.5, 1.3, 6], look: [11, 0.9, 2], cat: [15.5, 4], t: 20 },
  };
  for (const k of [0, 1, 2, 3]) { SPOTS['strip-mill-' + k] = { ...SPOTS['walk-mill'], t: 20 + k }; SPOTS['strip-poplars-' + k] = { ...SPOTS['walk-poplars'], t: 20 + k }; }`);
writeFileSync('tools/verify/verify-polder-wind.html', s);
const j = readFileSync('tools/verify/polder-birds-shot.mjs', 'utf8').replace('verify-polder-birds.html', 'verify-polder-wind.html');
writeFileSync('tools/verify/polder-wind-shot.mjs', j);
