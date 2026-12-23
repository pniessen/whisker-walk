// Scottish Highlands: the heather carpet. Thousands of small upright sprigs (one instanced mesh, one draw, the nature kit's wind and push): a few thin dark woody stems a tuft, each
// topped by a slim spike of purple bells. Dense and tall in the middle of a drift, thinning and lower to its ragged edge, in two sizes and three close shades of purple; the ground under
// a drift is painted dark olive-brown to plum (scottishhighlandsground.js), so from afar a drift reads as a purple band and from the cat's height as a carpet she wades through.
// Thick enough to walk through: no collider, and never on a trail or in the water (the caller's room test, floraRoom).
import { assemble } from './natureplantbase.js';
import { createMesher, rgb, lerp3, byHeight } from './natureplantgeo.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, z: number, rx: number, rz: number }} HeatherDrift */
/** @typedef {import('./natureplantbase.js').Placement} Placement */
export const CARPET_PURPLE = Object.freeze([0x8a5a8c, 0x7c4f80, 0x96639a]); // three close shades
const STEP = 0.3; // metres between tufts on the carpet's jittered grid

/** How far inside a drift (x, z) lies: 0 at its middle, 1 on its edge, more outside (the nearest drift's), with a ragged edge. */
export function driftDepth(/** @type {readonly HeatherDrift[]} */ drifts, /** @type {number} */ x, /** @type {number} */ z) {
  let best = 9;
  for (const d of drifts) {
    const u = (x - d.x) / d.rx, v = (z - d.z) / d.rz;
    if (Math.abs(u) < 1.6 && Math.abs(v) < 1.6) best = Math.min(best, Math.hypot(u, v));
  }
  return best + (Math.sin(x * 1.7 + z * 0.6) * Math.cos(z * 1.3 - x * 0.4)) * 0.12;
}

/** The ground painter's field: about metres outside the nearest drift's edge (negative inside). */
export const driftGap = (/** @type {readonly HeatherDrift[]} */ drifts, /** @type {number} */ x, /** @type {number} */ z) => (driftDepth(drifts, x, z) - 1) * 3.5;

/** The tufts: a jittered grid over the drifts, kept by a chance that falls from the middle to the edge, taller in the middle; `edge` adds a few small tufts round each trail-edge clump. */
export function carpetPlacements(/** @type {readonly HeatherDrift[]} */ drifts, /** @type {readonly { x: number, z: number }[]} */ edge, /** @type {(x: number, z: number) => boolean} */ room) {
  /** @type {Placement[]} */ const out = [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const d of drifts) { x0 = Math.min(x0, d.x - d.rx * 1.2); x1 = Math.max(x1, d.x + d.rx * 1.2); z0 = Math.min(z0, d.z - d.rz * 1.2); z1 = Math.max(z1, d.z + d.rz * 1.2); }
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ e, /** @type {number} */ salt) => {
    const tall = hash01(x, z, salt + 3) < 0.32, s = (0.55 + 0.65 * Math.pow(Math.max(0, 1 - e), 0.7)) * (tall ? 1.3 : 0.8) * (0.85 + 0.3 * hash01(x, z, salt + 4));
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: hash01(x, z, salt + 5) * 6.283, scale: s, colour: CARPET_PURPLE[Math.floor(hash01(x, z, salt + 6) * 3) % 3] });
  };
  for (let gx = x0; gx < x1; gx += STEP) for (let gz = z0; gz < z1; gz += STEP) {
    const x = gx + (hash01(gx, gz, 1) - 0.5) * STEP * 0.9, z = gz + (hash01(gx, gz, 2) - 0.5) * STEP * 0.9, e = driftDepth(drifts, x, z);
    if (e > 1 || hash01(x, z, 7) > 1 - 0.8 * Math.pow(e, 2.4) || !room(x, z)) continue; // thins out to the ragged edge
    add(x, z, e, 10);
  }
  for (const c of edge) for (let k = 0; k < 4; k++) {
    const a = hash01(c.x, c.z, k + 20) * 6.283, r = 0.15 + 0.35 * hash01(c.x, c.z, k + 30), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    if (room(x, z)) add(x, z, 0.75, 40);
  }
  return out;
}

/** One tuft: five thin dark woody stems leaning out a little, each with a slim crossed spike of bells on its upper half (the bells take the instance's purple); 15 triangles. */
export function tuftGeometry() {
  const m = createMesher(), H = 0.26, bend = byHeight(H);
  const root = rgb(0x2a2418), wood = rgb(0x4a4428);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + hash01(i, 1, 3) * 0.6, r = 0.02 + 0.04 * hash01(i, 2, 3), h = H * (0.7 + 0.3 * hash01(i, 3, 3)), lean = 0.03 + 0.05 * hash01(i, 4, 3);
    const cx = Math.cos(a), cz = Math.sin(a), bx = cx * r, bz = cz * r, tx = cx * (r + lean), tz = cz * (r + lean), w = 0.008;
    m.tint = 0;
    m.tri([bx - cz * w, 0, bz + cx * w], [bx + cz * w, 0, bz - cx * w], [tx, h, tz], root, root, wood, bend);
    const f = (/** @type {number} */ t) => /** @type {[number, number, number]} */ ([bx + (tx - bx) * t, h * t, bz + (tz - bz) * t]);
    const lo = f(0.45), mid = f(0.72), top = f(1.08), ww = 0.032;
    m.tint = 1;
    const dim = lerp3(rgb(0xffffff), wood, 0.45), bell = rgb(0xffffff), tip = rgb(0xffffff, 1.18);
    m.tri(lo, [mid[0] + cx * ww, mid[1], mid[2] + cz * ww], top, dim, bell, tip, bend);
    m.tri(lo, [mid[0] - cx * ww, mid[1], mid[2] - cz * ww], top, dim, bell, tip, bend);
  }
  return m.build();
}

/** The carpet as the kit's plant part ({ object, update, dispose, stats }); drawn near the cat only (`near` metres), LOW keeps about half, LITE none. */
export function makeHeatherCarpet(/** @type {{ placements: Placement[], tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean, near?: number }} */ o) {
  return assemble({ kind: 'heather-carpet', geometry: tuftGeometry(), amp: 0.07, push: 0.12, reach: 0.6, placements: o.placements, seed: 81, tier: o.tier, reducedMotion: o.reducedMotion, near: o.near ?? 16 });
}
