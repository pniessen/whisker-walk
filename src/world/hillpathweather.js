// THE LONG HILL: WEATHER (beauty pass, "water and weather"). There is no water on this hill, so the weather does the work (docs/nature-kit/water.md): two kit builders, two draw calls.
//   leaves   makeDrift 'leaf': bamboo leaves (pale green, straw and tan; bamboo sheds its old leaves all year) come off the two groves, tumble down on the hill wind, lie on the earth and are blown along it
//   mist     makeMist: six low banks of morning mist lying where cool air gathers: the yard at the foot, the hollows beside the climb and the hidden grove
// Why: a Japanese hill village in the morning has mist in its hollows and bamboo leaves on its paths. The kit's builders hold one ground height, but this hill climbs, so after every update each leaf and each
// mist patch is lifted by its own place's ground height (terrainY): the leaves lie on the slope and the mist sits on its hollow. A leaf is 13.5 cm (size 0.5), a mist bank about 6 m across and 0.85 m high.
// Seeded placement only (hash01 and the kit's own seeded streams), centres off the paths and every collider, clear of the spawn and the bench; the kit's clock-driven motion; reduced motion holds the kit's
// still frame; LOW draws half, LITE none. Nothing solid, no light, no collider, no glowing dots. Part of the lazy stage (hillpathstageb.js wraps the life slot with addWeather); nothing runs at start-up.
import { makeDrift, makeMist, MIST_MAX } from './naturewater.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** 'lite' (bare or rung 7 and over), 'low' (name low, no shadows, rung 3 and over: half), else 'high'. */
export function weatherLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const LEAF_SIZE = 0.5; // the kit's leaf is 0.27 m: 13.5 cm, the size of a real bamboo leaf scattered on a path
const LEAF_COLOURS = Object.freeze([0x9bb36a, 0xb7b26e, 0xc9b87a, 0x86a95e, 0xa8975a]); // fresh green, straw, tan, old olive
const MIST_COLOUR = 0xf0f4ee; // a warm white, a little green from the hill
const BAMBOO_SOURCES = Object.freeze([
  { x: 17, z: 38, r: 4.6, height: 4.0 }, // the visible grove beside the path
  { x: P.HIDDEN_GROVE.x, z: P.HIDDEN_GROVE.z, r: 3.2, height: 3.8 }, // the hidden grove
  { x: 13, z: 36, r: 2, height: 4.2 }, // the visible grove's west edge, upwind of the path
  { x: 13, z: 42, r: 2, height: 4.2 }, // and its south-west corner, over the first bend
]);
const WIND = Object.freeze({ x: -0.55, z: 0.25 }); // down the hill toward the path, from the groves (the kit gives each leaf its own gusts)
const B = P.HILLPATH_BOUNDS;
const MIST_R = 3.2; // a bank 6 m across: wider than the kit page's advice (1.5 to 2.5 m), kept to six, low and soft-edged so the see-through area stays small

/** Where a mist bank's centre may be: inside the hill, off every path by most of its radius, off the colliders, the spawn, the bench and the job spots. */
export function weatherOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }[]} */ hard = P.hillPathColliders().filter((c) => c.r > 0.2)) {
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 4 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < MIST_R * 0.8) return false;
  if (Math.hypot(x - P.HILLPATH_SPAWN.x, z - P.HILLPATH_SPAWN.z) < 6) return false;
  if (P.HILLPATH_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 3.5)) return false;
  return !hard.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.2);
}
const ANCHORS = Object.freeze([[9, 54], [-5, 44], [8, 36], [-22, 20], [-8, 14], [13, 10]]); // beside the arrival and the first climb, the bamboo, the hollows beside the bends

/** The weather's plan: the leaves' two sources and the mist's banks (each the nearest allowed spot to its anchor, searched outward in a seeded spiral). Pure data; the same every time. */
export function weatherPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, leaves: [], mist: [] };
  const hard = P.hillPathColliders().filter((c) => c.r > 0.2);
  const mist = ANCHORS.slice(0, MIST_MAX).map(([ax, az], n) => {
    for (let i = 0; i < 300; i++) {
      const r = Math.sqrt(i) * 0.5, a = hash01(ax + i, az, 41 + n) * Math.PI * 2, x = Math.round((ax + Math.cos(a) * r) * 100) / 100, z = Math.round((az + Math.sin(a) * r) * 100) / 100;
      if (weatherOk(x, z, hard)) return { x, z, r: MIST_R * (0.9 + 0.25 * hash01(ax, az, 43)) };
    }
    return null;
  }).filter((m) => m !== null);
  return { level, leaves: BAMBOO_SOURCES.map((s) => ({ ...s })), mist: /** @type {{ x: number, z: number, r: number }[]} */ (mist) };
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

/** Adds the leaves and the mist to a life object (hillpathlife.js's) by chaining update and dispose onto it and keeping every other member. LITE adds nothing. */
export function addWeather(/** @type {{ group: import('three').Group, update?: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const level = weatherLevel(ctx?.tier);
  if (!ctx?.scene || level === 'lite') return life;
  const plan = weatherPlan(level), still = !!ctx.reducedMotion, base = { seed: 23, tier: level, reducedMotion: still };
  const GROUND = 0.012, MIST_Y = 0.03;
  const leaves = makeDrift({ ...base, kind: 'leaf', sources: plan.leaves, count: 60, colors: [...LEAF_COLOURS], size: LEAF_SIZE, wind: { ...WIND }, ground: GROUND });
  const mist = makeMist({ ...base, patches: plan.mist, y: MIST_Y, height: 0.85, color: MIST_COLOUR, alpha: 0.6 });
  const pieces = [leaves, mist];
  const patches = /** @type {{ x: number, z: number }[]} */ (plan.mist);
  const mistAt = (/** @type {number} */ i) => { const s = patches[Math.floor((i * patches.length) / Math.max(1, mist.count))]; return terrainY(s.x, s.z); }; // the kit's own pick of the plan's banks
  const lay = () => {
    followGround(leaves.object, 10, GROUND, (_i, x, z) => terrainY(x, z));
    followGround(mist.object, 49, MIST_Y, (i) => mistAt(i));
  };
  for (const p of pieces) {
    p.object.traverse((/** @type {import('three').Object3D} */ m) => { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); });
    ctx.scene.add(p.object);
  }
  lay();
  let T = 0, done = false;
  return {
    ...life,
    leaves,
    mist,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update?.(dt, t, cat);
      if (still) return; // a still frame is laid once, above
      T += Math.min(dt, 0.1);
      leaves.update(T, cat);
      mist.update(T, cat);
      lay();
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const p of pieces) { ctx.scene.remove(p.object); p.dispose(); }
    },
  };
}
