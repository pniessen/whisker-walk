// One wind direction for the whole lawn and the plant kit (a unit vector in xz). Its own module so a lazy world stage can read it
// without pulling in grass.js and everything grass.js imports (about 12 kB of each stage's size limit).
export const WIND_DIR = Object.freeze([0.8, 0.6]);
