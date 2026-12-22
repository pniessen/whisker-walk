// RED ROCK DESERT beauty pass "big plants", tufts only. The old trees stay as they were. Every old sagebrush spot (the plan's plants under size 0.85, once a green pebble) becomes dry bunchgrass tufts from the nature kit (clump that shares one root a few centimetres wide), three together near the
// arrival, one farther out. One instanced mesh, no light, no collider, nothing hand-modelled. Seeded by the plan's scatters only; the walk's time comes in through tick(). LOW and LITE draw the kit's own cheap shape, reduced motion holds its still frame.
import * as P from './redrockdesertplan.js';
import { hash01 } from './hashmath.js';
import { makeGrassClump } from './natureplantflora.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Spot */

export const TUFT_SEED = 23;
const TUFT_BLADE = 0x8d9a62; // grey-green bunchgrass; `dry` takes its tips to straw
const NEAR_ARRIVAL = 30; // metres from the arrival: tufts here come in threes

const all = () => [...P.flatsScatter(), ...P.windowsScatter()];

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const spawnDist = (/** @type {{ x: number, z: number }} */ t) => Math.hypot(t.x - P.REDROCKDESERT_SPAWN.x, t.z - P.REDROCKDESERT_SPAWN.z);

/** The tufts, pure: bunchgrass round each old sagebrush spot (the plan's own sagebrush: size under 0.85), a trio near the arrival, one farther out, always joined at a few centimetres. */
export function tuftPlan() {
  /** @type {Spot[]} */ const out = [];
  for (const t of all()) {
    if (t.s >= 0.85) continue;
    const n = spawnDist(t) < NEAR_ARRIVAL ? 3 : 1;
    for (let k = 0; k < n; k++) {
      const a = t.yaw + (k * Math.PI * 2) / 3, r = k === 0 ? 0 : 0.16 + 0.1 * hash01(t.x, t.z, k), s = 1 + 0.25 * hash01(t.x + k, t.z, 5);
      out.push({ x: Math.round((t.x + Math.cos(a) * r) * 100) / 100, z: Math.round((t.z + Math.sin(a) * r) * 100) / 100, scale: Math.round(s * 100) / 100, yaw: a + k });
    }
  }
  return out;
}

// The kit draws one shared shape and places every plant by its instance matrix, so its mesh's own geometry sits at the group's origin. Left on the road at (0, 0) it would be a "tree" with no collider to
// test/solidprops.test.js (which reads the shared shape, not the instances). Every real trunk stands on a collider of the plan, so the group is carried out past the bounds instead and the placements
// (and the cat's spot, for the parting) are moved back by the same amount: what is seen is exactly where the plan says.
const HOME = Object.freeze({ x: 0, z: 400 });
const toKit = (/** @type {Spot[]} */ list) => list.map((s) => ({ ...s, x: r2(s.x - HOME.x), z: r2(s.z - HOME.z) }));

/** @type {Plant[]} */ let live = [];
/** Builds the plants into `scene` (the stage calls it from draw). `tier` is the game's quality tier (or a name). */
export function drawPlants(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const t = /** @type {import('./natureplantbase.js').TierLike} */ (tier);
  // the tufts use the kit's nine-blade shape (108 triangles): small ground cover, in threes, on every setting (keep: all)
  const calls = [
    makeGrassClump({ placements: toKit(tuftPlan()), colours: [TUFT_BLADE, 0x9aa66c, 0x7e8c58], blade: TUFT_BLADE, dry: 0.7, seed: TUFT_SEED, tier: 'low', reducedMotion, keep: 'all' }),
  ];
  for (const p of calls) { p.object.position.set(HOME.x, 0, HOME.z); scene.add(p.object); live.push(p); }
  return live;
}

/** The walk's clock and the cat's spot, once a frame. */
export function tickPlants(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat && { x: cat.x - HOME.x, z: cat.z - HOME.z }); }
/** The live kit plants (a test reads them). */
export const livePlants = () => live;
/** The life with the plants' sway added: the plants move with the life's clock (not at all under reduced motion) and go with it on dispose. */
export function withPlants(/** @type {ReturnType<typeof import('./redrockdesertlife.js').createRedrockdesertLife>} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean }} */ ctx) {
  let t = 0;
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ now, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, now, cat);
      if (ctx.reducedMotion) return;
      t += Math.min(dt, 0.1);
      tickPlants(t, cat);
    },
    dispose() { life.dispose(); for (const p of live.splice(0)) { ctx.scene.remove(p.object); p.dispose(); } },
  };
}
