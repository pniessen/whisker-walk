// =============================================================================
// THE JUNGLE LODGE: THE FIRST VIEW (a beauty pass, 2026-12-22). What a child sees in the first ten seconds: the arrival lawn was bare olive grass up to a ring of five plain boulders with flat green lids.
// One thing changes, small and true to a wet forest floor: The shared nature kit's plants stand where the lawn meets the path and the ring: five ferns (a rosette of arching fronds, each leaflet
// on its rib, every rib from one root) and two small clumps of grass at the kit's own size, seeded and kept off the paths, the flagstones, the signpost, the pool, the ring and the cat's own landing spot (two
// kit draws, none of them casting). Moss cushions round the ring stones were tried and taken out again: they read as flat coloured gems.
// No collider, no light, no word, no sound, nothing that a job or a story reads. The kit's wind moves the plants; reduced motion holds its mid-breeze frame; LOW keeps about half, LITE none (the kit's own tiers).
// Lazy: called from the story stage's life (junglestagestory.js) ; nothing here is in the start-up chunk.
// =============================================================================
/** @typedef {import("three").Scene} Scene */
import { hash01 } from './hashmath.js';
import * as P from './jungleplan.js';

export const FV_SEED = 0x6a66;
export const FV_CAPS = Object.freeze({ ferns: 5, grass: 2 });
export const FV_MAX_TRIANGLES = 1500;
/** The wanted spots (before the seeded nudge): [kind, x, z]. */
const SPOTS = /** @type {ReadonlyArray<readonly ['fern' | 'grass', number, number]>} */ (Object.freeze([
  ['fern', -2.9, 29.8], ['fern', 2.9, 28.9], ['fern', 3.7, 26.2], ['fern', -4.8, 25.6], ['fern', 4.1, 28.0], ['grass', -3.9, 27.6], ['grass', -3.0, 31.4],
]));
const PATH = Object.freeze([[0, 28], [-6, 19], [10, -6]]);
const segDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ a, /** @type {number[]} */ b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (a[0] + dx * u), z - (a[1] + dz * u));
};
/** True where a plant may stand: off both path legs, the flagstones, the ring's stones, the signpost, the pool and the landing spot. Pure. */
export function fvClear(/** @type {number} */ x, /** @type {number} */ z) {
  if (segDist(x, z, PATH[0], PATH[1]) < 1.8 || segDist(x, z, PATH[1], PATH[2]) < 1.8) return false;
  if (Math.hypot(x - P.JUNGLE_SPAWN.x, z - P.JUNGLE_SPAWN.z) < 2.4) return false;
  if (Math.hypot(x - P.RING.x, z - (P.RING.z + 2.2)) < 2.6 && Math.abs(x - P.RING.x) < 2.3) return false; // the flagstone footing
  for (const s of P.RING_STONES) if (Math.hypot(x - s.x, z - s.z) < 1.5) return false;
  if (Math.hypot(x - P.SIGNPOST.x, z - P.SIGNPOST.z) < 1.8) return false;
  if (Math.hypot(x - P.MOSS_POOL.x, z - P.MOSS_POOL.z) < P.MOSS_POOL.r + 0.9) return false;
  for (const c of P.jungleColliders()) if (Math.hypot(x - c.x, z - c.z) < (c.r ?? 0.5) + 0.7) return false;
  return true;
}
/** The plants' places: seeded nudge on the wanted spots, dropped where not clear. Pure; the same every walk. */
export function firstViewPlan() {
  /** @type {{ kind: 'fern' | 'grass', x: number, z: number, y: number, yaw: number }[]} */ const out = [];
  SPOTS.forEach(([kind, x0, z0], i) => {
    const x = x0 + (hash01(i, 1, FV_SEED) - 0.5) * 0.5, z = z0 + (hash01(i, 2, FV_SEED) - 0.5) * 0.5;
    if (fvClear(x, z)) out.push({ kind, x, z, y: P.jungleY(x, z), yaw: hash01(i, 3, FV_SEED) * 6.283 });
  });
  return out;
}

/** The kit's plants as one small life: two instanced draws (ferns, grass), none casting. Returns { update, dispose, plan, stats }. */
export function createFirstView(/** @type {{ scene: Scene, tier?: import("./natureplantbase.js").PlantOptions["tier"], reducedMotion?: boolean }} */ ctx) {
  const plan = firstViewPlan();
  /** @type {{ object: import("three").Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void, stats?: { count: number, trianglesEach: number, draws: number } }[]} */ const parts = [];
  let gone = false;
  const base = { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, seed: FV_SEED };
  import('./natureplant.js').then(({ makeFern, makeGrassClump }) => {
    if (gone) return;
    const pick = (/** @type {string} */ kind) => plan.filter((p) => p.kind === kind).map((p) => ({ x: p.x, z: p.z, y: p.y, yaw: p.yaw, scale: 1 }));
    const ferns = makeFern({ ...base, placements: pick('fern'), frond: 0x3f8a3c });
    const grass = makeGrassClump({ ...base, placements: pick('grass'), blade: 0x6aa84a });
    for (const p of [ferns, grass]) { p.object.name = 'jungle:first-view'; p.object.traverse((o) => { o.castShadow = false; }); ctx.scene.add(p.object); parts.push(p); }
  }).catch(() => {});
  return {
    plan,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { gone = true; for (const p of parts) { ctx.scene.remove(p.object); p.dispose(); } parts.length = 0; },
    get parts() { return parts; },
  };
}
