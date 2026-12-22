// ALPINE VILLAGE: THE FIRST VIEW. The bare green meadow beside the arrival lane gets what a high mown meadow really carries: stands of tall tussock grass (the kit's grass clump at its natural size, scale 1.0 to 1.5, 0.35 to 0.5 m, in groups of two and three) with harebells
// (Campanula, the kit's 'bell' flower: it grows in exactly these dry mountain meadows, nodding blue-violet bells on thin stems) rising from the same root. Each stand shares one root, so every blade and every stem meets
// the ground. Two builder calls, two draws; LOW keeps about half (the kit's rule), LITE none. No collider, no light, no random number (hash01 of the place, a fixed search order); the wind
// moves the tips with the walk's clock and reduced motion holds the kit's still frame. Lazy stage (alpinestageb.js wraps the life slot with withFirstView); nothing runs at start-up.
import { makeGrassClump, makeFlowers } from './natureplant.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import { slopeY, pathGap, CHALETS, PASTURE, FOUNTAIN, ALPINEVILLAGE_SPAWN, slopeTrees, slopeRocks, CORNER_COLLIDERS } from './alpinevillageplan.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ x: number, z: number, y: number, yaw: number, scale: number }} Spot */

export const FIRST_VIEW_ZONE = Object.freeze({ minX: 2.0, maxX: 9, minZ: 29.6, maxZ: 37 }); // the meadow east of the arrival lane, in the first ten seconds' view
export const STANDS = 8; // eight clumps in three groups (three, three, two), the first group inside the phone's view of the lane
export const GROUPS = Object.freeze([{ x: 3.5, z: 33.2, n: 3 }, { x: 5.7, z: 35.2, n: 3 }, { x: 7.3, z: 32.4, n: 2 }]);
const FLOWER_STANDS = [1, 4]; // which clumps have a harebell spray at the root
const EDGE = 1.1; // metres a clump keeps from every path edge, so no blade crowds the lane
const APART = 0.5; // metres between two clumps of a group (they touch at the edges, like a real tussock stand)
const cellFree = (/** @type {number} */ x, /** @type {number} */ z) =>
  pathGap(x, z) >= EDGE
  && !CHALETS.some((c) => Math.abs(x - c.x) < c.w / 2 + 1 && Math.abs(z - c.z) < c.d / 2 + 1)
  && !(x > PASTURE.minX - 1 && x < PASTURE.maxX + 1 && z > PASTURE.minZ - 1 && z < PASTURE.maxZ + 1)
  && Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) > FOUNTAIN.r + 2
  && Math.hypot(x - ALPINEVILLAGE_SPAWN.x, z - ALPINEVILLAGE_SPAWN.z) > 1.8
  && !slopeTrees().some((t) => Math.hypot(x - t.x, z - t.z) < 1.6 + t.s)
  && !slopeRocks().some((r) => Math.hypot(x - r.x, z - r.z) < 1.2 + r.r)
  && !CORNER_COLLIDERS.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 0.6); // nor in the nature corners' log, stump or boulder

/** The clumps: each group's members are found by a fixed search around the group's centre with hash01, taking each spot that is clear of paths and solid things and APART from its group's earlier clumps. Pure; the same list every time. Scale 1.0 to 1.5 (the kit's natural size, 0.35 to 0.5 m). */
export function standPlan() {
  const out = /** @type {Spot[]} */ ([]);
  GROUPS.forEach((g, gi) => {
    const mine = /** @type {Spot[]} */ ([]);
    for (let i = 0; i < 150 && mine.length < g.n; i++) {
      const r = mine.length === 0 && i === 0 ? 0 : 0.5 + hash01(i, 11 + gi, 401) * 0.8, a = hash01(i, 13 + gi, 401) * 6.283;
      const x = g.x + r * Math.cos(a), z = g.z + r * Math.sin(a);
      if (!cellFree(x, z) || mine.some((s) => Math.hypot(s.x - x, s.z - z) < APART)) continue;
      mine.push({ x, z, y: slopeY(x, z), yaw: hash01(i, 17, 401 + gi) * 6.283, scale: 1 + hash01(i, 19, 401 + gi) * 0.5 });
    }
    out.push(...mine);
  });
  return out;
}

/** The harebell sprays: beside two clumps' roots (12 cm off), at the kit's natural size, so the bells nod out of the grass. */
export function sprayPlan() {
  const st = standPlan();
  return FLOWER_STANDS.map((k) => st[k]).filter(Boolean).map((s, i) => ({ x: s.x + 0.12 * Math.cos(s.yaw + i), z: s.z + 0.12 * Math.sin(s.yaw + i), y: slopeY(s.x + 0.12 * Math.cos(s.yaw + i), s.z + 0.12 * Math.sin(s.yaw + i)), yaw: s.yaw + 1.7, scale: 1 + 0.1 * hash01(s.x, s.z, 403) }));
}

/**
 * @template {{ dispose: () => void }} L
 * @param {L} life
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: TierLike }} ctx
 */
export function withFirstView(life, ctx) {
  const o = { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  // the grass uses the kit's lighter nine-blade build on HIGH (the budget), and on LOW only every other clump
  const stands = standPlan(), tn = tierName(ctx.tier), lowTier = tn !== 'high';
  const grass = makeGrassClump({ ...o, tier: tn === 'lite' ? 'lite' : 'low', placements: lowTier ? stands.filter((_, i) => i % 2 === 0) : stands, colours: [0x6f9c4a, 0x7ba452, 0x86a758], seed: 41, blade: 0x6f9c4a, dry: 0.35 });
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
