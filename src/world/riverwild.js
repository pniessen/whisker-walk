// The River's wild animals (beauty pass): two otters on the bank by the stepping stones and two pond turtles sunning on the bank by the log bridge, the
// nature kit's own bodies (natureanimals.js, docs/nature-kit/animals.md). Otters and turtles truly live on a slow river with reedbeds; each sits on dry grass
// 2.1 to 3.8 m from the path's middle (so about 1 to 2 m from its edge), low, in a coat that stands out from the green. Nothing here is solid, nothing is a
// job spot, and it draws no random number at run time: the places come from a seeded stream, the motion from the walk's clock. Lazy: river.js imports this
// module only inside its life hook (a dynamic import), never at start-up.
import { mulberry32 } from '../rng.js';
import { segDist } from '../segdist.js';
import { makeAnimals, animalTier } from './natureanimals.js';
import { RIVER_PATHS, RIVER_WATERS, RIVER_KEEP_CLEAR, RIVER_DECKS, RIVER_FALLEN_LOG, riverTrees } from './river.js';
import { waterGap } from './builder.js';

/** @typedef {{ x: number, z: number, r: number }} Block */
/** @typedef {{ kind: string, x: number, z: number, yaw: number, scale: number, look?: Record<string, unknown> }} WildPlace */
/** Where each animal looks for its spot (a seeded search round the point), the way it faces, and its coat. */
const HOMES = Object.freeze([
  { kind: 'otter', x: 31.3, z: -6.1, face: -0.9, scale: 1.8, look: { colours: [0x6e4a30, 0xcaa886] } },
  { kind: 'otter', x: 25.3, z: -5.4, face: 0.9, scale: 1.7, look: { colours: [0x6e4a30, 0xcaa886] } },
  { kind: 'turtle', x: -24.8, z: -25.6, face: 0.5, scale: 3, look: { colours: [0x7d6a34, 0xd8c070] } },
]);
/** The kit's seed for this place: the same animals every walk. */
export const WILD_SEED = 29;
export const WILD_ZONE = Object.freeze({ minX: -32, maxX: 36, minZ: -30, maxZ: 2 });
const RING = Object.freeze({ near: 2.1, far: 3.8, water: 1.4, keep: 2, tree: 2.8, deck: 1.3 });

/** @type {{ x: number, z: number }[] | null} */
let trees = null;
const allTrees = () => (trees ??= (({ willows, alders, pines }) => [...willows, ...alders, ...pines])(riverTrees()));
const pathGap = (/** @type {number} */ x, /** @type {number} */ z) => RIVER_PATHS.reduce((m, s) => Math.min(m, segDist(x, z, ...s)), 99);

/** Whether an animal may stand (or step) here: dry, off the paths and decks, clear of finds, trees, the fallen log and every collider. */
export function riverWildFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {Block[]} */ blocked = []) {
  if (x < -48 || x > 48 || z < -48 || z > 48) return false;
  if (pathGap(x, z) < RING.near - 0.2) return false;
  if (RIVER_WATERS.some((w) => waterGap({ ...w, decks: [] }, x, z) < RING.water)) return false;
  if (RIVER_KEEP_CLEAR.some(([px, pz]) => Math.hypot(x - px, z - pz) < RING.keep)) return false;
  if (segDist(x, z, ...RIVER_FALLEN_LOG) < 2) return false;
  if (RIVER_DECKS.some((r) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ)) < RING.deck)) return false;
  if (allTrees().some((p) => Math.hypot(x - p.x, z - p.z) < RING.tree)) return false;
  return !blocked.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
}

/** The animals' places: a seeded search round each home for a spot 2.4 to 3.8 m from the path that is dry, clear and off every collider. Pure: the same every call. */
export function riverWildPlaces(/** @type {Block[]} */ blocked = []) {
  const rnd = mulberry32(WILD_SEED);
  const out = /** @type {WildPlace[]} */ ([]);
  for (const h of HOMES) {
    let best = /** @type {{ x: number, z: number } | null} */ (null);
    for (let i = 0; i < 90 && !best; i++) {
      const a = rnd() * Math.PI * 2, r = i < 1 ? 0 : 0.25 + rnd() * 1.6;
      const x = Math.round((h.x + Math.cos(a) * r) * 100) / 100, z = Math.round((h.z + Math.sin(a) * r) * 100) / 100, d = pathGap(x, z);
      if (d >= RING.near && d <= RING.far && riverWildFree(x, z, blocked) && out.every((o) => Math.hypot(o.x - x, o.z - z) > 2.5)) best = { x, z };
    }
    if (best) out.push({ kind: h.kind, x: best.x, z: best.z, yaw: h.face, scale: h.scale, look: h.look });
  }
  return out;
}

/** The group for one walk: the kit's `{ object, update(t, cat), dispose(), info }`. `rung` is the game's quality rung; reduced motion holds one still frame. */
export function createRiverWild(/** @type {{ scene: import('three').Scene, colliders?: Block[], reducedMotion?: boolean, rung?: number, bare?: boolean }} */ ctx) {
  const blocked = ctx.colliders ?? [];
  const wild = makeAnimals({
    animals: riverWildPlaces(blocked), seed: WILD_SEED, quality: ctx.bare ? 'lite' : animalTier(ctx.rung ?? 0), reducedMotion: !!ctx.reducedMotion,
    ok: (x, z) => riverWildFree(x, z, blocked), name: 'river:wild',
  });
  Object.assign(wild.object.userData, { noCast: true, noMerge: true, noContactShadow: true });
  ctx.scene.add(wild.object);
  return wild;
}
