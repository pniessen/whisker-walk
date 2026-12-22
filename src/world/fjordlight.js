// Fjord Harbour, beauty pass: LIGHT AND COLOUR OF THE GROUND. The meadow had no shade at all: every spruce stood on bright turf as if on a plate, the houses had no dark at their feet, and no sun fell through a crown.
// This is painted into the ground's colour map (fjordgroundtex.js calls shadeGround for each texel), so it costs no triangle, no draw, no light and no shadow map, and moves nothing: reduced motion, LOW and LITE read it as is
// (LITE has no map at all, as before). The low blue-hour sun stands north-west (rig.js SUN_POSITION), so every shade falls a little south-east of what casts it.
//  - under each spruce (the plan's own list, fjordTreePlan): a soft round pool of cool shade, deepest at the trunk, over a floor of dark needle litter that thins to turf at the crown's edge, with small round sun flecks
//    that fall through the boughs (warm, only where the shade is), so the groves read as groves with light in them;
//  - at the foot of each house and the boathouse: a thin soft dark where wall meets ground, and a longer cool shade on the sun-away side. Nothing along the rock walls: no bands, no clouds on open ground.
// Pure function of (x, z): no THREE, no clock, no random number (an integer hash and the plan's seeded list), so the same walk gives the same light.
import * as P from './fjordharbourplan.js';

const sst = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function ih(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const COOL = Object.freeze([0.79, 0.84, 0.91]); // what shaded turf is multiplied by: darker, and blue-green, not grey
const LITTER = Object.freeze([62, 60, 54]); // spruce needles and bark flakes
const SUN_X = 0.25, SUN_Z = 0.18; // shade falls south-east: the pool's centre sits this fraction of its radius off the trunk

/** @type {{ x: number, z: number, R: number }[] | null} */ let trees = null;
/** Each spruce's pool: its trunk and a radius that grows with its age (scale 1 is a 5 m tree). */
const pools = () => (trees ??= P.fjordTreePlan().map((s) => ({ x: s.x, z: s.z, R: 2.1 * s.scale + 0.6 })));
/** @type {number[][] | null} */ let walls = null;
/** The houses' and the boathouse's footprints: [minX, maxX, minZ, maxZ, height]. */
const footprints = () => (walls ??= [
  ...P.HOUSES.map((h) => [h.x - h.w / 2, h.x + h.w / 2, h.z - h.w / 2, h.z + h.w / 2, 3]),
  [P.BOATHOUSE.x - P.BOATHOUSE.w / 2, P.BOATHOUSE.x + P.BOATHOUSE.w / 2, P.BOATHOUSE.z - P.BOATHOUSE.d / 2, P.BOATHOUSE.z + P.BOATHOUSE.d / 2, 3],
]);
const rectDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ r) => Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - z, 0, z - r[3]));

/** Shades and warms the ground colour `c` (0..255, three bytes of an array) at (x, z), in place. Quick: most texels are far from every spruce and house and return after a few comparisons. */
export function shadeGround(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ c) {
  let shade = 0, litter = 0, core = 0;
  for (const t of pools()) {
    const dx = x - t.x, dz = z - t.z;
    if (Math.abs(dx) > t.R * 1.5 || Math.abs(dz) > t.R * 1.5) continue;
    const u = Math.hypot(dx - t.R * SUN_X, dz - t.R * SUN_Z) / t.R, v = Math.hypot(dx, dz) / t.R;
    shade = Math.max(shade, 1 - sst(0.3, 1.0, u));
    litter = Math.max(litter, 1 - sst(0.25, 0.8, v));
    core = Math.max(core, 1 - sst(0.04, 0.2, v));
  }
  let wallShade = 0, foot = 0;
  if (z > 40) for (const r of footprints()) {
    if (x < r[0] - 4 || x > r[1] + 7 || z < r[2] - 4 || z > r[3] + 8) continue;
    foot = Math.max(foot, 1 - sst(0, 0.7, rectDist(x, z, r))); // where wall meets ground
    const long = Math.hypot(Math.max(r[0] + 1.6 - x, 0, x - (r[1] + 2.6)), Math.max(r[2] + 1.2 - z, 0, z - (r[3] + 3.4))); // the rectangle slid south-east, the way the low sun throws it
    wallShade = Math.max(wallShade, 1 - sst(0, 3.4, long));
  }
  if (shade <= 0 && foot <= 0 && wallShade <= 0) return c;
  if (litter > 0) { const m = litter * 0.28; c[0] += (LITTER[0] - c[0]) * m; c[1] += (LITTER[1] - c[1]) * m; c[2] += (LITTER[2] - c[2]) * m; }
  if (shade > 0) { // sun flecks: round dapples one to two paces apart, warm, only inside the shade
    const gx = x / 1.1, gz = z / 1.1, cx = Math.floor(gx), cz = Math.floor(gz), h = ih(cx, cz, 61);
    const fleck = h > 0.55 ? 1 - sst(0.25, 0.95, Math.hypot(gx - cx - 0.2 - 0.6 * ((h * 7.3) % 1), gz - cz - 0.2 - 0.6 * ((h * 13.1) % 1)) / (0.28 + 0.14 * ((h * 29.7) % 1))) : 0;
    const s = shade * (1 - 0.85 * fleck);
    c[0] *= 1 - s * (1 - COOL[0]); c[1] *= 1 - s * (1 - COOL[1]); c[2] *= 1 - s * (1 - COOL[2]);
    c[0] *= 1 - 0.22 * core; c[1] *= 1 - 0.22 * core; c[2] *= 1 - 0.2 * core;
    if (fleck > 0) { const w = fleck * shade * 0.5; c[0] *= 1 + 0.3 * w; c[1] *= 1 + 0.22 * w; c[2] *= 1 + 0.1 * w; }
  }
  const w = Math.max(wallShade * 0.6, foot * 0.75);
  if (w > 0) { c[0] *= 1 - w * 0.28; c[1] *= 1 - w * 0.23; c[2] *= 1 - w * 0.17; }
  return c;
}
