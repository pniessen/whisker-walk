// The Reef's one integer hash (it used to be copied into reefcritters.js, reefdivers.js and reefseals.js, each of which now re-exports it).
// A whole number and a salt to a number from 0 to 1, by integer arithmetic only (the same on every device).
/** @param {number} n @param {number} salt */
export function hash01(n, salt) {
  let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul((salt | 0) + 0x7f4a7c15, 0x85ebca6b)) | 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
