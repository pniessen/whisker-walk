// =============================================================================
// THE LANTERN NIGHT MARKET (beauty pass: undergrowth). Built from the shared nature kit (docs/nature-kit/plants.md): the green that gets into a town's damp, shaded corners. Weed grass and small wildflowers (daisy, clover and
// chamomile-white and buttercup-yellow, the kit's meadow) come up along the foot of the tenement walls where the lane's sweeping stops, in a few drifts that thicken toward the wall and thin toward the lane; a few ferns
// (the kit's rosette) sit in the wettest, most shaded foot of the wall, beside the gutters. TRUE TO PLACE: a warm, damp East or Southeast Asian lane town: wall-foot weeds, ferns in the shade and small hardy flowers are what
// really grows in the margins of a cobbled lane. No shrub, vine, willow or tree (the kit's are being remade), no fallen leaf, nothing in a lane, nothing in front of a stall, nothing between the gate and Kumquat's stall.
// Two draw calls at most (one meadow, one fern group), 2,500 triangles at most. Seeded only (the kit's streams and hash01): no random number, no clock read of its own (the walk's clock drives the wind); no collider, no light.
// Reduced motion holds one still frame; LOW draws about half, LITE none. Part of the lazy stage (nightmarketlife.js): the kit is imported here, never at start-up.
// =============================================================================

import * as P from './nightmarketplan.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFern } from './natureplantflora.js';
import { hash01 } from './hashmath.js';

export const UNDERGROWTH = Object.freeze({ seed: 53, ferns: 4, maxTris: 2500, keepOffPaths: 0.3, stallClear: 1.3, poiClear: 3.2 });
const MEADOW = Object.freeze({ count: 140, flowers: 0.8, height: 1, edge: 0.3, seed: 53, colours: [0xf4f1e6, 0xf2d23c, 0xf4f1e6, 0xe8c4d8] });
/** The drifts: each a rectangle along a wall foot (x0, x1, z0, z1) that the margin test then trims. Chosen where the lanes' margins are widest and the stalls leave them free. */
export const DRIFTS = Object.freeze([
  Object.freeze({ minX: -4, maxX: 4, minZ: 9.5, maxZ: 26 }), // the gate lane's margins, between the stalls (the arrival view)
  Object.freeze({ minX: -22, maxX: 6, minZ: 0, maxZ: 11 }), // the main lane west of the noodle row and the lantern square's edges
  Object.freeze({ minX: -20, maxX: -9, minZ: -27, maxZ: -9 }), // the steam lane's margins
]);

const BLOCKS = P.BLOCKS.filter((b) => b.h === undefined || b.h >= 2);
const stallLike = P.STALLS.map((s) => [s.x, s.z]);
const POIS = [...P.NIGHTMARKET_POIS.map((p) => [p.x, p.z]), [-14, 4]]; // the spawn, the lantern tree and Kumquat's stall, the story points
const solids = P.nightMarketColliders().slice(0, -P.wallCircles().length); // the gate, stalls, tree, tanks, bench and doors (the walls are tested by the blocks themselves)

/** True where a plant may stand: in the walkable box, in the lane's margin and not on a lane, flat ground, off every block, stall, collider and story point. */
export function growsAt(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.NIGHTMARKET_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  const gap = P.pathGap(x, z);
  if (gap < UNDERGROWTH.keepOffPaths || gap > 2.6) return false;
  if (Math.abs(P.NIGHTMARKET_GROUND.y(x, z)) > 0.001 || Math.abs(P.NIGHTMARKET_GROUND.y(x + 0.6, z + 0.6)) > 0.001) return false; // the stairs' ramp, the roof and the temple step are not ours
  for (const b of BLOCKS) if (x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3) return false;
  for (const [sx, sz] of stallLike) if (Math.hypot(x - sx, z - sz) < UNDERGROWTH.stallClear) return false;
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.35) return false;
  for (const [px, pz] of POIS) if (Math.hypot(x - px, z - pz) < UNDERGROWTH.poiClear) return false;
  return true;
}

/** True inside one of the drifts. */
const inDrift = (/** @type {number} */ x, /** @type {number} */ z) => DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ);
/** True within 0.9 m of a wall block's face: the foot of the wall, where weeds really root. */
export const atWallFoot = (/** @type {number} */ x, /** @type {number} */ z) => BLOCKS.some((b) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)) <= 0.9);
/** Where the meadow may stand: a margin spot inside a drift, at a wall's foot. */
const meadowOk = (/** @type {number} */ x, /** @type {number} */ z) => inDrift(x, z) && growsAt(x, z) && atWallFoot(x, z) && wallRings.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.15);
const wallRings = P.wallCircles(); // the walls' own colliders: a tuft stands clear of them
const AREA = Object.freeze({ minX: -22, maxX: 6, minZ: -27, maxZ: 26 }); // the box round the drifts

/** The wettest, most shaded spots for ferns: wall-foot cells of the drifts, ranked by hash01, in two close groups of two (a rosette never stands alone), the groups at least 9 m apart. */
export function fernPlan() {
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */
  const cells = [];
  for (const d of DRIFTS) for (let x = d.minX; x <= d.maxX; x += 0.5) for (let z = d.minZ; z <= d.maxZ; z += 0.5) {
    const g = P.pathGap(x, z);
    if (g > 0.5 && g < 1.5 && [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].every(([dx, dz]) => growsAt(x + dx, z + dz))) cells.push({ x, z, scale: 0.9 + hash01(x, z, 61) * 0.1, yaw: hash01(x, z, 62) * Math.PI * 2 });
  }
  cells.sort((p, q) => hash01(p.x, p.z, 63) - hash01(q.x, q.z, 63));
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */
  const out = [];
  for (const c of cells) {
    if (out.length >= UNDERGROWTH.ferns) break;
    if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 9)) continue;
    out.push(c, { x: c.x + 0.7, z: c.z + (hash01(c.x, c.z, 64) - 0.5) * 0.6, scale: c.scale * 0.92, yaw: c.yaw + 2 });
  }
  return out;
}

/** Every tuft the meadow stands (for the tests and the pictures): the kit's own scatter, with the same options the build uses. */
export function meadowTufts() {
  return meadowPlacements({ area: AREA, ok: meadowOk, ...MEADOW });
}

/** @param {{ bare?: boolean, rung?: number, name?: string } | null | undefined} tier */
const qualityOf = (tier) => (tier && (tier.bare === true || (tier.rung ?? 0) >= 6) ? 'lite' : tier?.name === 'low' || (tier?.rung ?? 0) >= 3 ? 'low' : 'high');

/** Builds the pass: { group, update(t, cat), dispose(), info() }. `ctx.tier` is the life's own tier ({ bare, rung, name }). LITE builds nothing. */
export function createNightmarketUndergrowth(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const quality = qualityOf(ctx.tier ?? null), still = !!ctx.reducedMotion;
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void, stats?: { count: number, trianglesEach: number } }[]} */
  const parts = [];
  if (quality !== 'lite') {
    parts.push(makeMeadow({ area: AREA, ok: meadowOk, ...MEADOW, colours: [...MEADOW.colours], tier: quality, reducedMotion: still }));
    const f = fernPlan();
    if (f.length) parts.push(makeFern({ placements: f, frond: 0x3f7a3c, seed: UNDERGROWTH.seed, tier: quality, reducedMotion: still }));
  }
  for (const p of parts) { p.object.name ||= 'nightmarket:undergrowth'; ctx.scene.add(p.object); }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat ?? null); },
    info: () => ({ drawCalls: parts.length, triangles: parts.reduce((n, p) => n + ((p.stats?.count ?? 0) * (p.stats?.trianglesEach ?? 0)), 0) }),
    dispose() { for (const p of parts) { ctx.scene.remove(p.object); p.dispose(); } },
  };
}
