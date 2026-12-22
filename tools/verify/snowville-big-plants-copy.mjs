// Lays the phone and LOW pictures of the big-plants pass beside the others under the same names (node tools/verify/snowville-big-plants-copy.mjs). The pictures are gitignored.
import { copyFileSync, existsSync } from 'node:fs';
const D = 'tools/verify/snowville-big-plants-pics';
for (const n of ['arrival', 'lane', 'square']) {
  copyFileSync(`${D}/before-phone/${n}.png`, `${D}/before/phone-${n}.png`);
  copyFileSync(`${D}/after-phone/${n}.png`, `${D}/after/phone-${n}.png`);
}
for (const n of ['arrival', 'square', 'wood']) if (existsSync(`${D}/after-low/${n}.png`)) copyFileSync(`${D}/after-low/${n}.png`, `${D}/after/low-${n}.png`);
