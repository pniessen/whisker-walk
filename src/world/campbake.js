// The position hash the camp's geometry builders share (camp.js, camprock.js).

// A position hash in [0, 1): the same corner always moves the same way, so the
// two copies of a vertex on a seam stay together. A millimetre grid and integer
// maths, so it is the same on every device.
export function hash01(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, salt = 0) {
  let h = Math.imul(Math.round(x * 1000) | 0, 0x27d4eb2d)
    ^ Math.imul(Math.round(y * 1000) | 0, 0x165667b1)
    ^ Math.imul(Math.round(z * 1000) | 0, 0x1b873593)
    ^ Math.imul(salt | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
