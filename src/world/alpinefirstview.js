// ALPINE VILLAGE: THE FIRST VIEW. The bare green meadow beside the arrival lane gets what a high mown meadow really carries: stands of tall tussock grass (the kit's grass clump, up to 1.1 m, above a child's knee) with harebells
// (Campanula, the kit's 'bell' flower: it grows in exactly these dry mountain meadows, nodding blue-violet bells on thin stems) rising from the same root. Each stand shares one root, so every blade and every stem meets
// the ground. Two builder calls, two draws, 1,330 triangles on HIGH; LOW keeps about half (the kit's rule), LITE none. No collider, no light, no random number (hash01 of the place, a fixed search order); the wind
// moves the tips with the walk's clock and reduced motion holds the kit's still frame. Lazy stage (alpinestageb.js wraps the life slot with withFirstView); nothing runs at start-up.
import { makeGrassClump, makeFlowers } from './natureplant.js';
import { hash01 } from './hashmath.js';
import { slopeY, pathGap, CHALETS, PASTURE, FOUNTAIN, ALPINEVILLAGE_SPAWN, slopeTrees, slopeRocks } from './alpinevillageplan.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ x: number, z: number, y: number, yaw: number, scale: number }} Spot */

export const FIRST_VIEW_ZONE = Object.freeze({ minX: 2.4, maxX: 9, minZ: 29.6, maxZ: 37 }); // the meadow east of the arrival lane, in the first ten seconds' view
export const STANDS = 5; // each: one tussock and, on two of them, a harebell spray from the same root
const FLOWER_STANDS = 2;
const EDGE = 1.3; // metres a stand keeps from every path edge, so no blade crowds the lane
const APART = 2.2; // metres between two stands
const cellFree = (/** @type {number} */ x, /** @type {number} */ z) =>
  pathGap(x, z) >= EDGE
  && !CHALETS.some((c) => Math.abs(x - c.x) < c.w / 2 + 1 && Math.abs(z - c.z) < c.d / 2 + 1)
  && !(x > PASTURE.minX - 1 && x < PASTURE.maxX + 1 && z > PASTURE.minZ - 1 && z < PASTURE.maxZ + 1)
  && Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) > FOUNTAIN.r + 2
  && Math.hypot(x - ALPINEVILLAGE_SPAWN.x, z - ALPINEVILLAGE_SPAWN.z) > 1.8
  && !slopeTrees().some((t) => Math.hypot(x - t.x, z - t.z) < 1.6 + t.s)
  && !slopeRocks().some((r) => Math.hypot(x - r.x, z - r.z) < 1.2 + r.r);

/** The stands: a fixed search over the zone with hash01, taking each spot that is clear of paths and solid things and 2.4 m from the stands before it. Pure; the same list every time. */
export function standPlan() {
  const Z = FIRST_VIEW_ZONE, out = /** @type {Spot[]} */ ([]);
  for (let i = 0; i < 240 && out.length < STANDS; i++) {
    const x = Z.minX + hash01(i, 11, 401) * (Z.maxX - Z.minX), z = Z.minZ + hash01(i, 13, 401) * (Z.maxZ - Z.minZ);
    if (!cellFree(x, z) || out.some((s) => Math.hypot(s.x - x, s.z - z) < APART)) continue;
    out.push({ x, z, y: slopeY(x, z), yaw: hash01(i, 17, 401) * 6.283, scale: 2.6 + hash01(i, 19, 401) * 0.8 });
  }
  return out;
}

/** The harebell sprays: beside the first two stands' roots (10 to 25 cm off), a little smaller than the tussock is tall, so the bells nod out of the grass. */
export function sprayPlan() {
  return standPlan().slice(0, FLOWER_STANDS).map((s, i) => ({ x: s.x + 0.12 * Math.cos(s.yaw + i), z: s.z + 0.12 * Math.sin(s.yaw + i), y: slopeY(s.x + 0.12 * Math.cos(s.yaw + i), s.z + 0.12 * Math.sin(s.yaw + i)), yaw: s.yaw + 1.7, scale: 1.5 + 0.3 * hash01(s.x, s.z, 403) }));
}

/**
 * @template {{ dispose: () => void }} L
 * @param {L} life
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: TierLike }} ctx
 */
export function withFirstView(life, ctx) {
  const o = { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const grass = makeGrassClump({ ...o, placements: standPlan(), colours: [0x6f9c4a, 0x7ba452, 0x86a758], seed: 41, blade: 0x6f9c4a, dry: 0.35 });
  const bells = makeFlowers({ ...o, placements: sprayPlan(), colours: [0x7f8fd8, 0x9a88d2, 0x8fa4e0], seed: 43, head: 'bell' });
  const parts = [grass, bells];
  for (const p of parts) ctx.scene.add(p.object);
  const inner = /** @type {{ update?: (dt: number, t: number, cat: CatSpot) => void, dispose: () => void }} */ (/** @type {unknown} */ (life));
  return /** @type {L & { firstView: typeof parts }} */ (/** @type {unknown} */ ({
    ...life,
    firstView: parts,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {CatSpot} */ cat) {
      inner.update?.(dt, t, cat);
      for (const p of parts) p.update(t, cat);
    },
    dispose() {
      for (const p of parts) { ctx.scene.remove(p.object); p.dispose(); }
      inner.dispose();
    },
  }));
}
