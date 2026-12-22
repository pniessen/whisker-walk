// =============================================================================
// THE TREEHOUSE VILLAGE: UNDERGROWTH (beauty pass, 2026-12-22). The glade floor was a flat green lawn with a few thin blade tufts. Where the arrival's stepping-stone track runs between two
// banks, two tight drifts of the shared nature kit's meadow (docs/nature-kit/plants.md) now fill them: a west bank at the foot of the Bakery's stair side and an east bank by the track, grass tufts at kit size with
// straw-and-green seed heads, and through them the kit's low open flowers: buttercups and wood anemones, true to an oak glade (primroses and anemones flower under oaks, buttercups in its sunny gaps).
// Nothing stands on the track, a stone, a deck, a collider, the post box, a find, a job spot or the spawn. Seeded (hash01), no clock of its own (the walk's clock moves the plants), no light, no collider.
// Two draw calls (the meadow, the flowers). LOW draws about half (the kit's own rule, not halved again), LITE none; reduced motion holds the kit's still frame.
// =============================================================================
import { makeMeadow, makeFlowers, tierName } from './natureplant.js';
import { hash01 } from './hashmath.js';
import * as P from './treehouseplan.js';
import { TRACK } from './treehousebeauty.js';

/** @typedef {import('./natureplantbase.js').PlantResult} PlantResult */
/** The two banks: an ellipse each (centre, half-widths). */
export const DRIFTS = Object.freeze([
  Object.freeze({ x: -4.9, z: 21.0, rx: 2.6, rz: 3.4 }), // west of the track, in front of the Bakery stair
  Object.freeze({ x: 3.0, z: 19.8, rx: 2.3, rz: 2.6 }), // east of the track, beside the way to the post box
]);
export const MEADOW_COUNT = 50; // grass tufts (38 triangles each on HIGH)
export const FLOWER_COUNT = 6; // open flowers (90 triangles each on HIGH)
const GRASS = 0x6c9448; // the glade floor's own green (TREE_LOOK.floor 0x5f8a45), a shade lighter and yellower
const MEADOW_FLOWERS = [0xf4f1e6, 0xf2d23c, 0xe9e3c9]; // white, buttercup, cream
const BLOOMS = [0xf2d23c, 0xf6f2e8, 0xf2d23c, 0xf6f2e8, 0xe8c4d0]; // buttercup, wood anemone (white), a touch of pink on the anemones
const SEED = 41;

/** Things a plant keeps clear of: [x, z, radius]. */
const KEEP_CLEAR = () => [
  ...P.treehouseColliders().map((c) => [c.x, c.z, c.r + 0.8]),
  ...P.TREEHOUSE_POIS.map((p) => [p.x, p.z, 1.4]),
  [P.ANCHORS.postBox.x, P.ANCHORS.postBox.z, 2.6], [P.TREEHOUSE_SPAWN.x, P.TREEHOUSE_SPAWN.z, 1.9],
  [-9, 18.2, 1.8], [3.2, 15, 1.6], // the job's child (src/jobs/places/treehousedata.js KID_FOOT, KID_OUT)
];
/** True where a plant may stand: inside a bank, 1.5 m off the track and its stones, off every collider, spot and raised strip. */
export function groundOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (!DRIFTS.some((d) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 < 1)) return false;
  if (TRACK.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 1.55)) return false;
  if (P.TREEHOUSE_GROUND.y(x, z) > 0.01) return false;
  return !KEEP_CLEAR().some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
}

/** The open flowers' places: little groups of two or three at the banks' edges and round the foot of the seeded centre, each on ground `groundOk` allows. */
export function flowerSpots() {
  /** @type {{ x: number, z: number, scale: number, colour: number }[]} */ const out = [];
  for (let i = 0; i < 400 && out.length < FLOWER_COUNT; i++) {
    const d = DRIFTS[i % DRIFTS.length], k = Math.floor(i / DRIFTS.length);
    const group = k % 4, gx = d.x + (hash01(group, i % 2, SEED + 1) - 0.5) * d.rx * 1.3, gz = d.z + (hash01(group, i % 2, SEED + 2) - 0.5) * d.rz * 1.3; // four centres a bank
    const x = gx + (hash01(k, i, SEED + 3) - 0.5) * 0.9, z = gz + (hash01(k, i, SEED + 4) - 0.5) * 0.9;
    if (!groundOk(x, z) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.3)) continue;
    const bloom = BLOOMS[Math.floor(hash01(group, i % 2, SEED + 5) * BLOOMS.length) % BLOOMS.length]; // a group keeps one colour
    out.push({ x, z, scale: 0.9 + hash01(x, z, SEED + 6) * 0.25, colour: bloom });
  }
  return out;
}

/**
 * Builds the undergrowth into `scene`. Returns { update(t, cat), dispose(), triangles() }; LITE builds nothing.
 * @param {{ scene: import('three').Scene, tier?: unknown, reducedMotion?: boolean }} o
 */
export function drawUndergrowth(o) {
  /** @type {PlantResult[]} */ const parts = [];
  const tier = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (o.tier));
  if (tier !== 'lite') {
    const area = { minX: Math.min(...DRIFTS.map((d) => d.x - d.rx)), maxX: Math.max(...DRIFTS.map((d) => d.x + d.rx)), minZ: Math.min(...DRIFTS.map((d) => d.z - d.rz)), maxZ: Math.max(...DRIFTS.map((d) => d.z + d.rz)) };
    parts.push(makeMeadow({ area, ok: groundOk, count: MEADOW_COUNT, edge: 1.0, flowers: 0.45, colours: MEADOW_FLOWERS, grass: GRASS, back: [0, -1], seed: SEED, tier, reducedMotion: o.reducedMotion }));
    parts.push(makeFlowers({ head: 'open', placements: flowerSpots(), colours: BLOOMS, seed: SEED + 7, tier, reducedMotion: o.reducedMotion }));
    for (const p of parts) o.scene.add(p.object);
  }
  return {
    ready: Promise.resolve(), // (the pictures' page and the tests wait on it)
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts.splice(0)) { o.scene.remove(p.object); p.dispose(); } },
    triangles() { return parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0); },
    draws() { return parts.filter((p) => p.stats.count > 0).length; },
  };
}
