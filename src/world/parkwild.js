// =============================================================================
// CITY PARK beauty pass: WILD ANIMALS (the shared nature kit, natureanimals.js). Two rabbits and a hedgehog on the lawn beside the south walk, where a child
// walking up from the gate sees them: rabbits and hedgehogs really live in a town park's lawns and hedge-feet. The kit's bodies unchanged (one joined skin
// each, ears, scut, spines), 2 to 3 m off the walk, brown on green, below the cat's height. They look up when she comes near and go a little way off
// calmly (the kit does the motion); under reduced motion they hold one pleasant still frame. ONE mesh, ONE draw call, about 2,300 triangles at the high tier,
// half on LOW, none on LITE. No collider, no light. The kit is loaded lazily (a dynamic import from the park's life, never at start-up).
// Same seed, same animals; no Math.random.
// =============================================================================
import * as THREE from 'three';

export const WILD_SEED = 41;
/** The animals' places: [kind, x, z, yaw, scale]. Beside the south walk (x 0, z 20 to 67), clear of the lamps, puddle, box, bench, oak and billboard. */
export const WILD_PLACES = Object.freeze([
  Object.freeze({ kind: 'rabbit', x: -2.5, z: 40.5, yaw: 1.0, scale: 1.25 }),
  Object.freeze({ kind: 'hedgehog', x: 2.7, z: 37.2, yaw: -1.2, scale: 1.6 }),
  Object.freeze({ kind: 'rabbit', x: -2.6, z: 35.2, yaw: 2.2, scale: 1.25 }),
]);
/** What they keep clear of: [x, z, r] (the pond, fountain, picnic, oak, bench, wall steps, billboard, box, puddle, lamps, tree feet). */
export const WILD_AVOID = Object.freeze([
  [-14, 2, 8.5], [0, 20, 4.5], [0, 24, 3.4], [4.5, 27.3, 2], [3, 26, 1.8], [4.7, 25, 1.6], [6.4, 26, 1.6], [6.5, 27.9, 1.6], [6, 38, 3.2], [5, 33, 1.5],
  [2, 32, 1.6], [-10, 26, 2], [10, 18, 2], [2, 40, 1], [12, 36, 2], [-6, 34, 2.8],
].map((a) => Object.freeze(a)));
const HALF_WALK = 1.5, MARGIN = 0.7;

/** Distance from a point to a segment. */
const segDist = (/** @type {number} */ px, /** @type {number} */ pz, /** @type {readonly number[]} */ s) => {
  const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - s[0]) * dx + (pz - s[1]) * dz) / l2)) : 0;
  return Math.hypot(px - (s[0] + t * dx), pz - (s[1] + t * dz));
};

/** Where an animal may stand or step: inside the lawn, off every walk (the south walk runs on past z 48 to z 67), off every avoided thing. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly (readonly number[])[]} */ paths) {
  if (Math.abs(x) > 40 || z < -45 || z > 52) return false;
  if (paths.some((s, i) => segDist(x, z, i === 0 ? [s[0], s[1] + 19, s[2], s[3]] : s) < HALF_WALK + MARGIN)) return false;
  return !WILD_AVOID.some((a) => Math.hypot(x - a[0], z - a[1]) < a[2]);
}

/** The tier for the walk's quality record (the kit's own rule, restated so the kit need not be loaded to say 'lite'). */
export function wildQuality(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier?.bare) return 'lite';
  const rung = tier?.rung ?? 0, kit = rung >= 6 ? 'lite' : rung >= 3 ? 'low' : 'high';
  return tier?.name === 'low' && kit === 'high' ? 'low' : kit;
}

/**
 * Adds the animals to the scene (the kit arrives lazily) and returns { update(t, cat), dispose(), get wild() }.
 * @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} ctx
 * @param {readonly (readonly number[])[]} paths the park's walks, [x1, z1, x2, z2]
 */
export function createParkWild(ctx, paths) {
  const quality = !ctx?.scene ? 'lite' : wildQuality(ctx.tier); // (a bare life() with no scene draws nothing)
  /** @type {{ object: THREE.Object3D, update: (t: number, cat: { x: number, z: number } | null) => void, dispose: () => void, info: { count: number, triangles: number, drawCalls: number }, animals: unknown[] } | null} */
  let wild = null;
  let gone = false;
  if (quality !== 'lite') {
    import('./natureanimals.js').then((kit) => {
      if (gone) return;
      const made = kit.makeAnimals({ animals: WILD_PLACES.map((p) => ({ ...p })), seed: WILD_SEED, quality, reducedMotion: !!ctx.reducedMotion, ok: (x, z) => wildFree(x, z, paths), name: 'park:wild' });
      wild = made;
      ctx.scene.add(made.object);
    }, () => {});
  }
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { wild?.update(t, cat ?? null); },
    get wild() { return wild; },
    dispose() { gone = true; if (wild) { ctx.scene.remove(wild.object); wild.dispose(); wild = null; } },
  };
}
