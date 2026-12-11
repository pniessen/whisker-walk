// Where the board may roll in one built area, by its kind of ground (spots.js SKATE_GROUND): the flat strips (streets and pavements; the lawn is not one), the whole of it
// (the Market's cobbles, the Docks' stone), or the trodden paths (the Fairground). Never water or a puddle, never through a collider, a person or another cat, never out of the
// map. Pure over the data it is given.
import { wetAt } from '../render/pawprints.js';

// The pavements stand a hand's breadth off the streets (the kerb): that gap is hard ground too.
export const KERB_GAP = 0.12;
// Her radius against colliders: a copy of playermove.js's CAT_RADIUS, for the same reason as boardsim.js's PATH_GRADE (held equal by the same test).
export const BOARD_RADIUS = 0.35;

/** @typedef {{ x: number, z: number, ux: number, uz: number, halfW: number, halfL: number }} Strip as render/pawprints.js groundStrips reads them */
/** @typedef {{ x: number, z: number, r: number }} Circle */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Box */
/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw?: number }} Oval a puddle that is only drawn: radii along its own x and z, turned by `yaw` as world/marketcobbles.js cbLoc turns it */
/** @typedef {{ colliders: Circle[], bounds: Box, boardWet?: readonly Oval[], waters?: import('../types/render.js').Water[], puddles?: import('../types/render.js').Disc[], ground?: unknown }} SkateArea */

const onStrip = (/** @type {Strip} */ s, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = x - s.x;
  const dz = z - s.z;
  return Math.abs(dx * s.ux + dz * s.uz) <= s.halfL + KERB_GAP && Math.abs(-dx * s.uz + dz * s.ux) <= s.halfW + KERB_GAP;
};

const inOval = (/** @type {Oval} */ o, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = x - o.x;
  const dz = z - o.z;
  const c = Math.cos(o.yaw ?? 0);
  const s = Math.sin(o.yaw ?? 0);
  return ((c * dx + s * dz) / o.rx) ** 2 + ((c * dz - s * dx) / o.rz) ** 2 < 1;
};

/** On a trodden path: within its half width of the segment, round at both ends, as it is drawn (world/trails.js), so the plaza (a short, very wide one) is a disc. */
const onTrail = (/** @type {Strip} */ s, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = x - s.x;
  const dz = z - s.z;
  return Math.hypot(Math.max(0, Math.abs(dx * s.ux + dz * s.uz) - s.halfL), -dx * s.uz + dz * s.ux) <= s.halfW;
};

/** The first time the move (x0, z0) -> (x1, z1) meets the circle of radius R: how far along it, or null. A move that starts inside is only blocked going further in. */
function meet(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ dx, /** @type {number} */ dz, /** @type {Circle} */ c, /** @type {number} */ R) {
  const fx = x0 - c.x;
  const fz = z0 - c.z;
  const a = dx * dx + dz * dz;
  const b = fx * dx + fz * dz;
  const cc = fx * fx + fz * fz - R * R;
  if (a <= 0 || b >= 0) return null; // not moving, or moving away
  if (cc <= 0) return 0;
  const disc = b * b - a * cc;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / a;
  return t <= 1 ? Math.max(0, t) : null;
}

/** @param {{ area: SkateArea, strips: (Strip & { path?: boolean })[], kind?: import('./spots.js').SkateGround, circles?: () => Circle[], ground?: { gradient: (x: number, z: number, out: { x: number, z: number }) => unknown } }} o
 * `circles`: the movers right now (people, other cats) */
export function createBoardWorld({ area, strips, kind = 'strips', circles = () => [], ground }) {
  const grad = { x: 0, z: 0 };
  const trails = kind === 'trails' ? strips.filter((s) => s.path) : [];
  const hard = kind === 'open' ? () => true : kind === 'trails' ? (/** @type {number} */ x, /** @type {number} */ z) => trails.some((s) => onTrail(s, x, z)) : (/** @type {number} */ x, /** @type {number} */ z) => strips.some((s) => onStrip(s, x, z));
  const rideable = (/** @type {number} */ x, /** @type {number} */ z) => hard(x, z) && !wetAt(area, x, z) && !area.boardWet?.some((o) => inOval(o, x, z));
  /** @returns {import('./boardsim.js').Hit | null} */
  function blocked(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    let u = 2;
    let nx = 0;
    let nz = 0;
    const hit = (/** @type {Circle} */ c) => {
      const t = meet(x0, z0, dx, dz, c, c.r + BOARD_RADIUS);
      if (t === null || t >= u) return;
      u = t;
      const ox = x0 + dx * t - c.x;
      const oz = z0 + dz * t - c.z;
      const l = Math.hypot(ox, oz) || 1;
      nx = ox / l;
      nz = oz / l;
    };
    area.colliders.forEach(hit);
    circles().forEach(hit);
    const b = area.bounds;
    const wall = (/** @type {number} */ t, /** @type {number} */ wx, /** @type {number} */ wz) => { if (t >= 0 && t < u) { u = t; nx = wx; nz = wz; } };
    if (x1 < b.minX) wall((b.minX - x0) / dx, 1, 0);
    if (x1 > b.maxX) wall((b.maxX - x0) / dx, -1, 0);
    if (z1 < b.minZ) wall((b.minZ - z0) / dz, 0, 1);
    if (z1 > b.maxZ) wall((b.maxZ - z0) / dz, 0, -1);
    if (u > 1) return null;
    const back = Math.max(0, u - 1e-3); // a hair short of it
    return { x: x0 + dx * back, z: z0 + dz * back, nx, nz, u };
  }
  function slope(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ heading) {
    if (!ground) return 0;
    ground.gradient(x, z, grad);
    return grad.x * Math.sin(heading) + grad.z * Math.cos(heading);
  }
  return { rideable, blocked, slope };
}
