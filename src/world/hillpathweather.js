// THE LONG HILL: WEATHER (beauty pass, "water and weather"). There is no water on this hill, so the weather does the work (docs/nature-kit/water.md): one kit builder, one draw call.
//   leaves   makeDrift 'leaf': bamboo leaves (pale green, straw and tan; bamboo sheds its old leaves all year) come off the two groves, tumble down on the hill wind, lie on the earth and are blown along it
// Why: a Japanese hill village in the morning has bamboo leaves on its paths. The kit's builder holds one ground height, but this hill climbs, so after every update each leaf is lifted by its own place's
// ground height (terrainY): the leaves lie on the slope. A leaf is 13.5 cm (size 0.5), the size of a real bamboo leaf. (Round one also had low mist banks; HQ took them out after the pictures.)
// Seeded placement only (the kit's own seeded streams); the kit's clock-driven motion; reduced motion holds the kit's still frame, every leaf lying on the ground (nothing hangs in mid-air); LOW draws half,
// LITE none. Nothing solid, no light, no collider, no glowing dots. Part of the lazy stage (hillpathstageb.js wraps the life slot with addWeather); nothing runs at start-up.
import { makeDrift } from './naturewater.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** 'lite' (bare or rung 7 and over), 'low' (name low, no shadows, rung 3 and over: half), else 'high'. */
export function weatherLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const LEAF_SIZE = 0.5; // the kit's leaf is 0.27 m: 13.5 cm, the size of a real bamboo leaf scattered on a path
const LEAF_COLOURS = Object.freeze([0x9bb36a, 0xb7b26e, 0xc9b87a, 0x86a95e, 0xa8975a]); // fresh green, straw, tan, old olive
const BAMBOO_SOURCES = Object.freeze([
  { x: 17, z: 38, r: 4.6, height: 4.0 }, // the visible grove beside the path
  { x: P.HIDDEN_GROVE.x, z: P.HIDDEN_GROVE.z, r: 3.2, height: 3.8 }, // the hidden grove
  { x: 13, z: 36, r: 2, height: 4.2 }, // the visible grove's west edge, upwind of the path
  { x: 13, z: 42, r: 2, height: 4.2 }, // and its south-west corner, over the first bend
]);
const WIND = Object.freeze({ x: -0.55, z: 0.25 }); // down the hill toward the path, from the groves (the kit gives each leaf its own gusts)

/** The weather's plan: the leaves' sources. Pure data; the same every time. */
export function weatherPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, leaves: [] };
  return { level, leaves: BAMBOO_SOURCES.map((s) => ({ ...s })) };
}

/** Lifts each piece (`per` vertices in a row) by its own place's ground height, minus the one height the kit drew it at. Allocates nothing. */
function followGround(/** @type {import('three').Object3D} */ object, /** @type {number} */ per, /** @type {number} */ base, /** @type {(i: number, x: number, z: number) => number} */ lift) {
  const pos = /** @type {import('three').Mesh} */ (object).geometry.attributes.position, arr = /** @type {Float32Array} */ (pos.array), n = Math.floor(pos.count / per);
  for (let i = 0; i < n; i++) {
    const v = i * per, dy = lift(i, arr[v * 3], arr[v * 3 + 2]) - base;
    for (let k = v; k < v + per; k++) arr[k * 3 + 1] += dy;
  }
  pos.needsUpdate = true;
}

/** Adds the leaves to a life object (hillpathlife.js's) by chaining update and dispose onto it and keeping every other member. LITE adds nothing. */
export function addWeather(/** @type {{ group: import('three').Group, update?: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const level = weatherLevel(ctx?.tier);
  if (!ctx?.scene || level === 'lite') return life;
  const plan = weatherPlan(level), still = !!ctx.reducedMotion, base = { seed: 23, tier: level, reducedMotion: still };
  const GROUND = 0.012;
  const leaves = makeDrift({ ...base, kind: 'leaf', sources: plan.leaves, count: 60, colors: [...LEAF_COLOURS], size: LEAF_SIZE, wind: { ...WIND }, ground: GROUND });
  const lay = () => followGround(leaves.object, 10, GROUND, (_i, x, z) => terrainY(x, z));
  leaves.object.traverse((/** @type {import('three').Object3D} */ m) => { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); });
  ctx.scene.add(leaves.object);
  lay();
  let T = 0, done = false;
  return {
    ...life,
    leaves,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update?.(dt, t, cat);
      if (still) return; // a still frame is laid once, above
      T += Math.min(dt, 0.1);
      leaves.update(T, cat);
      lay();
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      ctx.scene.remove(leaves.object);
      leaves.dispose();
    },
  };
}
