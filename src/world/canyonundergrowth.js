// Rock Canyon: the undergrowth. What really greens the foot of a sandstone wadi: dry tussocks of grass with the few wildflowers of the Levant's dry watercourses (purple knapweed, yellow
// chamomile, a pale rose-white one) in three drifts on the banks beside the walk, thickest under the walls where a little shade and seep water gather, and small maidenhair-green ferns in the
// damp round the spring and along the channel (ferns really grow in a wadi's seeps). Nothing grows on the path. Built from the nature kit (docs/nature-kit/plants.md): ONE makeMeadow (the
// tussocks and their flowers, kit size) and ONE makeFern (kit size or smaller), so two draw calls, no collider, no light. Spots are seeded (the kit's own stream and hash01; the ferns are data),
// kept off the paths, the water, the colliders, the story's spots and the animals. LOW draws about half, a LITE tier none. Part of the lazy stage (canyonlife.js owns it).
import { makeMeadow } from './natureplantmeadow.js';
import { makeFern } from './natureplantflora.js';
import { meadowPlacements } from './natureplantmeadow.js';
import * as P from './canyonplan.js';
import { stoneRoom } from './canyonstones.js';
import { CAMEL_CALF, FOX_KIT } from './rockcanyonlifeplan.js';

export const UNDERGROWTH = Object.freeze({
  seed: 0x6e4,
  count: 43, // tufts on HIGH (38 triangles each; with the ferns this stays under 2,500)
  maxTris: 2500,
  /** The three drifts, as rectangles of the floor: the arrival's south bank, the north bank under the first bend's wall, the south bank of the second bend. */
  drifts: Object.freeze([
    Object.freeze({ minX: -49, maxX: -39, minZ: 1.8, maxZ: 6 }),
    Object.freeze({ minX: -42, maxX: -31, minZ: -8, maxZ: -4.2 }),
    Object.freeze({ minX: -33, maxX: -23, minZ: 3.6, maxZ: 8 }),
  ]),
  /** The ferns, one by the spring and three along the channel's damp, as [x, z, scale] (kit size 0.5 m tall and 0.9 m across at 1; never above it). */
  ferns: Object.freeze([[-53.4, 3.3, 0.9], [-50.9, 2.7, 1], [-42.6, 5.2, 0.85], [-30.2, 2.7, 0.9]]),
});
const DRY_GREEN = 0x8d9a52; // dry-country grass: olive, not lawn
const WILD = Object.freeze([0x9a5fb0, 0xe8c33a, 0xf1e3da, 0x9a5fb0]); // knapweed, chamomile, a pale rose-white one
const FERN_GREEN = 0x6f9f4e; // a maidenhair's light green
const CALF_CLEAR = 3, KIT_CLEAR = 1.5;

/** Whether a tuft of the undergrowth may stand at (x, z): inside a drift, on the floor, off paths, water, colliders and story spots, clear of the calf and the trough. */
export function undergrowthRoom(/** @type {number} */ x, /** @type {number} */ z, r = 0.45) {
  if (!UNDERGROWTH.drifts.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ)) return false;
  if (Math.hypot(x - CAMEL_CALF.spot.x, z - CAMEL_CALF.spot.z) < CALF_CLEAR || Math.hypot(x - CAMEL_CALF.trough.x, z - CAMEL_CALF.trough.z) < CALF_CLEAR) return false;
  return stoneRoom(x, z, r, 0.5);
}
/** Whether a fern may stand at (x, z): clear of paths, colliders, story spots, the spring and channel (a stone's room) and the fox kit's start. */
export function fernRoom(/** @type {number} */ x, /** @type {number} */ z) {
  return Math.hypot(x - FOX_KIT.spot.x, z - FOX_KIT.spot.z) > KIT_CLEAR && stoneRoom(x, z, 0.4, 0.5);
}

/** The meadow's words, the same for the list of spots and the real thing. */
function meadowOptions() {
  return { area: { minX: -51, maxX: -18, minZ: -8, maxZ: 8 }, ok: (/** @type {number} */ x, /** @type {number} */ z) => undergrowthRoom(x, z), count: UNDERGROWTH.count, edge: 0.8, back: /** @type {[number, number]} */ ([0, 1]), colours: [...WILD], grass: DRY_GREEN, flowers: 0.7, height: 1, seed: UNDERGROWTH.seed, y: (/** @type {number} */ x, /** @type {number} */ z) => P.relief(x, z) - 0.04 };
}
/** The tufts, as the kit places them (seeded) inside the drifts, with the floor's height under each. */
export function tuftSpots() { return meadowPlacements(meadowOptions()); }
/** The ferns as placements (the ones whose spot is still clear; the plan's list is data). */
export function fernSpots() {
  return UNDERGROWTH.ferns.filter(([x, z]) => fernRoom(x, z)).map(([x, z, s], i) => ({ x, z, y: P.relief(x, z) - 0.03, scale: s, yaw: 1.1 + i * 2.1 }));
}

/**
 * Makes the undergrowth into `scene`. Null on a LITE tier. `tier` is quality.js's (or a test's { name, rung, bare }); `reducedMotion` holds the kit's one still frame.
 */
export function createUndergrowth(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ o) {
  if (!!o.tier && (o.tier.bare === true || (o.tier.rung ?? 0) >= 7)) return null;
  const low = !!o.tier && (o.tier.name === 'low' || (o.tier.rung ?? 0) >= 3);
  const tier = low ? 'low' : 'high', still = !!o.reducedMotion;
  const meadow = makeMeadow({ ...meadowOptions(), tier, reducedMotion: still });
  const ferns = makeFern({ placements: fernSpots(), frond: FERN_GREEN, colours: [FERN_GREEN], seed: UNDERGROWTH.seed + 5, tier, reducedMotion: still });
  meadow.object.name = 'canyon:meadow'; ferns.object.name = 'canyon:ferns';
  o.scene.add(meadow.object, ferns.object);
  const parts = [meadow, ferns];
  return {
    parts,
    triangles: () => parts.reduce((s, p) => s + p.stats.count * p.stats.trianglesEach, 0),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { o.scene.remove(p.object); p.dispose(); } },
  };
}
