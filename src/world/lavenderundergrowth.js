// LAVENDER VALLEY beauty pass "undergrowth": the lawns beside the arrival track and the valley-floor lane were bare green (a few lone tufts). Three drifts of the nature kit's meadow now fill them, the kind of dry
// roadside grass and flowers that grow in the sun-baked hill country of the south: straw and green grass with red poppies, blue cornflowers and yellow buttercups through it (one draw call), and ox-eye daisies in
// the thick of each drift (one more). Seeded by the kit's own streams and hash01 only; clear of the paths (0.9 m), the spawn pad, the drawn lavender rows, the stream, every collider and the first view's own pieces;
// all on the flat valley floor. No collider, no light, no text. The kit draws the wind and parts for the cat; reduced motion holds its one still frame. LOW draws about half, LITE none.
// Part of the lazy stage (lavenderstageb.js wraps the life slot with addUndergrowth); nothing here runs at start-up.
import { makeMeadow, makeFlowers, meadowPlacements } from './natureplant.js';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { farLevel } from './lavenderfar.js';
import { rowClear } from './lavenderland.js';
import { firstViewSites } from './lavenderfirst.js';

/** @typedef {Parameters<typeof farLevel>[0]} Tier */
export const MAX_TRIANGLES = 2500;
export const SEED = 23;
const FLOWER_COLOURS = [0xc8321f, 0x4f72c9, 0xf0d030]; // poppy, cornflower, buttercup
/** The three drifts: centre and radius (m), then how many tufts. By the arrival, along the lane's north side, and by the foot of the first ramp. */
export const DRIFTS = Object.freeze([
  Object.freeze({ x: 38, z: 38, r: 4.4, count: 0 }),
  Object.freeze({ x: 25, z: 36.5, r: 4.2, count: 0 }),
  Object.freeze({ x: 11, z: 29, r: 3.6, count: 0 }),
]);

/** Whether a drift may grow at (x, z). Pure. */
export function makeOk() {
  const ground = P.createLavenderGround(), sol = P.lavenderColliders(), sp = P.LAVENDER_SPAWN, B = P.LAVENDER_BOUNDS;
  const first = firstViewSites().filter((o) => o.kind === 'lavender' || o.kind === 'flowers');
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    if (x > B.maxX - 2 || z > B.maxZ - 1.5 || P.terraceAt(x, z)?.id !== 'T1' || ground.y(x, z) !== 0 || Math.abs(x) < P.BED_HW + 1) return false;
    if (Math.hypot(x - sp.x, z - sp.z) < 3.8 || P.pathGap(x, z) < 0.9 || P.inStream(x, z)) return false;
    if (P.CROSSINGS.some((c) => Math.abs(c.x - x) < 2.4 && z < c.z + P.RAMP_RUN + 1.5)) return false;
    if (!DRIFTS.some((d) => Math.hypot(x - d.x, z - d.z) < d.r)) return false;
    if (sol.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9)) return false;
    if (first.some((o) => Math.hypot(x - o.x, z - o.z) < 0.7)) return false;
    return !onRowNear(x, z, ground, sol);
  };
}

/** True within 1.5 m of a drawn lavender row (the valley floor's rows, lavenderland.js: z0 = minZ + 2.4 + k * 3.6, a gentle curve; the same line lavenderfirst.js keeps off). */
function onRowNear(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {{ x: number, z: number, r: number }[]} */ sol) {
  const t = P.TERRACES[0];
  for (let k = 0, z0 = t.minZ + 2.4; z0 < t.maxZ - 1.5; k++, z0 += P.ROW_PITCH * 3) {
    const rz = z0 + (1.1 + 0.8 * hash01(k, t.y, 18)) * Math.sin(x * 0.06 + hash01(k, t.y, 17) * 6);
    if (Math.abs(z - rz) < 1.5 && rowClear(x, rz, ground, sol)) return true; // only where a row is really drawn
  }
  return false;
}

/** The meadow as the kit is called: one area holding the three drifts, the drifts' own ok, the count of tufts wanted. */
export const meadowOptions = () => ({ area: { minX: 5, maxX: 44.5, minZ: 23, maxZ: 44.5 }, ok: makeOk(), count: 105, edge: 0.5, back: /** @type {[number, number]} */ ([-1, -1]), flowers: 0.7, colours: FLOWER_COLOURS, seed: SEED });

/** The meadow's spots, then the daisies' (every fifth tuft, nudged, at most four). Pure, the same every walk. */
export function undergrowthSpots() {
  const o = meadowOptions(), tufts = meadowPlacements(o);
  const daisies = tufts.filter((_, i) => i % 5 === 2).map((t, i) => ({ x: t.x + 0.45, z: t.z - 0.3, scale: 1.0 + 0.2 * (i % 3) })).filter((p) => o.ok(p.x, p.z)).slice(0, 4);
  return { tufts, daisies };
}

/** Adds the drifts to the valley's life. `undergrowth` on the result holds the level and the counts. */
export function addUndergrowth(/** @type {Record<string, any> & { update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} */ life, /** @type {{ scene?: import('three').Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }[]} */ const parts = [];
  const state = { level, tufts: 0, daisies: 0 };
  if (scene && level !== 'lite') {
    const { tufts, daisies } = undergrowthSpots();
    const reducedMotion = still, tier = level;
    const combined = makeMeadow({ ...meadowOptions(), tier, reducedMotion });
    const daisy = makeFlowers({ head: 'daisy', placements: daisies, seed: SEED, tier, reducedMotion });
    for (const p of [combined, daisy]) { p.object.name = 'lavender:undergrowth'; p.object.userData.noCast = true; scene.add(p.object); parts.push(p); }
    state.tufts = tufts.length; state.daisies = daisies.length;
  }
  const update = life.update, dispose = life.dispose;
  let T = 7.3;
  return Object.assign(life, {
    undergrowth: state,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      update(dt, t, cat);
      if (!still) T += Math.min(dt, 0.1);
      for (const p of parts) p.update(T, cat);
    },
    dispose() { for (const p of parts.splice(0)) { scene?.remove(p.object); p.dispose(); } dispose(); },
  });
}
