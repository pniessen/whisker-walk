// CLOCKBEND beauty pass "undergrowth": the park's grass was one flat green. Here the banks beside the paths grow what truly grows on a London park's rough edges, from the shared nature kit
// (docs/nature-kit/plants.md): a wild-grass meadow (makeMeadow: tufts of seeding grass with ox-eye daisy white, buttercup yellow and knapweed pink threaded through) in drifts that thicken where the
// grass is left long: in the strip between the river wall and the north walk (the bank the arrival looks across at), along both sides of the keep lawn's path and the pond's path, and round the swan
// pond's kerb; and a few clumps of buttercups (makeFlowers 'open', every stalk from one root) in the damp of the same banks. Nothing stands on a path, a kerb, a trunk, a bench, a lamp or the keep.
// Two instanced meshes (draw calls), no light, no collider, seeded by the nature kit (same seed, same plants), no random number and no clock of its own (the walk's time comes in through
// tickUndergrowth). LOW keeps the kit's half, LITE draws none of this, reduced motion holds the kit's still frame. Lazy: clockbendstageb.js draws it, clockbendlife.js ticks it.
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const MEADOW_SEED = 41, BUTTERCUP_SEED = 43, MEADOW_COUNT = 50, BUTTERCUP_CLUMPS = 2;
/** The meadow's wild flowers: ox-eye white, buttercup yellow, knapweed pink-violet. */
export const FLOWER_COLOURS = [0xf4f1e6, 0xf0cf3a, 0xb06ab8];
const GRASS = 0x6f9650;
/** Where the meadow may grow (a box round the north bank, the pond and the keep lawn) and where it must not. */
export const AREA = Object.freeze({ minX: -11, maxX: 14, minZ: -27, maxZ: -10.4 });
const BANK = Object.freeze({ minZ: -12.5, maxZ: -10.6 }); // the strip between the walk's paving and the river wall
const POND = Object.freeze({ minX: P.WATERS[1].minX - 0.3, maxX: P.WATERS[1].maxX + 0.3, minZ: P.WATERS[1].minZ - 0.3, maxZ: P.WATERS[1].maxZ + 0.3 }); // the water and its kerb
const TREES = P.parkTrees().map((t) => /** @type {[number, number, number]} */ ([t.x, t.z, 0.4 * t.s + 0.9]));
const SOLID_CIRCLES = [...TREES, [P.KEEP.x, P.KEEP.z, P.KEEP.r + 1], ...P.LAMPS.map((l) => /** @type {[number, number, number]} */ ([l.x, l.z, 0.9])), ...P.parkBenches().map((b) => /** @type {[number, number, number]} */ ([b.x, b.z, 1.2]))];
/** How far (x, z) lies outside the pond's kerb (0 on it). */
const pondGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(POND.minX - x, 0, x - POND.maxX), Math.max(POND.minZ - z, 0, z - POND.maxZ));

/** True where a tuft may stand: on the north bank's strip, or on the lawns a step or three from a path, or round the pond's kerb; never on a path, the kerb, a trunk, a lamp, a bench or the keep. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.CLOCKBEND_BOUNDS;
  if (x < B.minX + 1.5 || x > B.maxX - 1.5 || z < B.minZ + 1.5 || z > B.maxZ - 1.5) return false;
  if (SOLID_CIRCLES.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return false;
  const gap = P.pathGap(x, z);
  if (gap < 0.6) return false;
  const pg = pondGap(x, z);
  if (pg < 0.7) return false; // water, kerb and the step in front of it
  if (z >= BANK.minZ && z <= BANK.maxZ) return true; // the bank under the river wall
  if (!P.LAWNS.some((l) => x > l.minX + 0.8 && x < l.maxX - 0.8 && z > l.minZ + 0.8 && z < l.maxZ - 0.8)) return false;
  return gap < 3.4 || pg < 3.2;
}

/** The meadow's options (shared by the picture, the tests and the build). */
export function meadowOptions(/** @type {'high' | 'low' | 'lite'} */ tier = 'high', reducedMotion = false) {
  return { area: AREA, ok: undergrowthOk, count: MEADOW_COUNT, edge: 0.6, flowers: 0.7, colours: FLOWER_COLOURS, grass: GRASS, back: /** @type {[number, number]} */ ([0, -1]), seed: MEADOW_SEED, tier, reducedMotion };
}

/** The buttercup clumps, pure: every clump is three plants round one root, each on a seeded spot of the meadow's own ground (the meadow's tufts around them keep it from looking sown). */
export function buttercupPlan() {
  const spots = meadowPlacements(meadowOptions()).filter((p, i) => i % 3 === 1 && undergrowthOk(p.x, p.z));
  const out = /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ ([]);
  for (const s of spots.slice(0, BUTTERCUP_CLUMPS)) {
    for (let k = 0; k < 3; k++) {
      const a = hash01(s.x, s.z, 60 + k) * 6.283, r = 0.12 + 0.12 * k;
      const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
      if (undergrowthOk(x, z)) out.push({ x, z, scale: 0.85 + 0.3 * hash01(x, z, 64), yaw: hash01(x, z, 65) * 6.283 });
    }
  }
  return out;
}

/** @type {Plant[]} */ let live = [];
/** Builds the undergrowth into `scene` (nothing on LITE). Returns the two plants' stats for the tests and the picture sheet. */
export function drawUndergrowth(/** @type {import('three').Scene} */ scene, /** @type {'high' | 'low' | 'lite'} */ tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  if (tier === 'lite') return [];
  const made = [
    makeMeadow(meadowOptions(tier, reducedMotion)),
    makeFlowers({ head: 'open', placements: buttercupPlan(), colours: [0xf0cf3a], seed: BUTTERCUP_SEED, tier, reducedMotion }),
  ];
  for (const p of made) { scene.add(p.object); live.push(p); }
  return made.map((p) => p.stats);
}

/** The walk's clock and the cat's spot, once a frame (clockbendlife.js calls it). */
export function tickUndergrowth(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of live) p.update(t, cat ?? undefined); }

/** Triangles the live undergrowth draws now (a test and the picture sheet read it). */
export function undergrowthTriangles() { return live.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0); }
