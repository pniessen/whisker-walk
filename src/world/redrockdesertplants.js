// RED ROCK DESERT beauty pass "big plants". The place drew every tree as a post with two green lumps and every sagebrush as a green pebble. What really grows on red-rock flats and benches
// is pinyon-juniper woodland: low, dark, wide-skirted pines that stand alone or in loose twos, with bunchgrass (Indian ricegrass, galleta) in tufts at their feet and between. So: every old tree
// is replaced WHOLE by the nature kit's broadleaf crown (natureplantwoody.js: a trunk forking from the ground into gnarled limbs that each carry a leaf cluster, short and wide, grey-green like pinyon and juniper, drawn on every setting with keep: 'all', so a trunk's collider is never an
// invisible post) in dusty pinyon blue-greens, in several ages (the plan's own size picks the age); every old sagebrush spot becomes dry bunchgrass tufts from the kit, three together near the
// arrival and the road, two or one farther out, never a loose lump. The kit's shrub, vine, fern and willow are not used (docs/nature-kit/plants.md). Two instanced meshes (pinyons, tufts), no
// light, no collider (the plan's own circles stand where the old plants stood), nothing hand-modelled. Seeded by the plan's scatters only; no random number and no clock of its own: the walk's time
// comes in through tick(). LOW draws the kit's cheap shapes (no tree is ever bare), LITE the kit's far tree shape and nothing else, reduced motion holds the kit's still frame.
import * as P from './redrockdesertplan.js';
import { hash01 } from './hashmath.js';
import { makeTreeCrown, makeGrassClump } from './natureplant.js';
import { tierName } from './natureground.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Spot */

export const PINYON_SEED = 17, TUFT_SEED = 23;
const PINYON_GREENS = [0x77866a, 0x6a7a5e, 0x84906f, 0x5f6f55]; // grey-green pinyon and juniper foliage, a shade apart
const PINYON_BARK = 0x74634f; // weathered grey-brown
const TUFT_BLADE = 0x8d9a62; // grey-green bunchgrass; `dry` takes its tips to straw
const NEAR_ARRIVAL = 30; // metres from the arrival: tufts here come in threes
const YOUNG_WITHIN = 25; // metres from the arrival: a tree this near gets a young one beside it

const all = () => [...P.flatsScatter(), ...P.windowsScatter()];

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const spawnDist = (/** @type {{ x: number, z: number }} */ t) => Math.hypot(t.x - P.REDROCKDESERT_SPAWN.x, t.z - P.REDROCKDESERT_SPAWN.z);

/** The trees, pure: each plan tree (size 0.85 and up) and Mosey's, the bigger the older. The trees the arrival and the main road look at stand in loose twos and threes: a young pinyon half a metre from the
 *  old one's trunk (inside the old one's own collider reach, so the cat cannot reach the young trunk), Mosey's with one. */
export function pinyonPlan() {
  /** @type {Spot[]} */ const out = [];
  for (const t of all()) {
    if (t.s < 0.85) continue;
    const scale = r2(0.42 + (t.s - 0.85) * 1.1);
    out.push({ x: t.x, z: t.z, scale, yaw: t.yaw });
    if (spawnDist(t) < YOUNG_WITHIN) { const a = t.yaw + 2.4; out.push({ x: r2(t.x + Math.cos(a) * 0.3), z: r2(t.z + Math.sin(a) * 0.3), scale: r2(scale * 0.55), yaw: t.yaw + 1.7 }); }
  }
  const J = P.JUNIPER_SHADE;
  out.push({ x: J.x, z: J.z, scale: 0.95, yaw: 0.6 }); // Mosey's tree, the oldest and widest, over its pool of shade
  out.push({ x: r2(J.x + Math.cos(2.2) * 0.85), z: r2(J.z + Math.sin(2.2) * 0.85), scale: 0.5, yaw: 2.2 }); // a young one inside its collider
  return out;
}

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
  // the trees use the kit's cheap crown (160 triangles) on HIGH too, as the broadleaf's full shape (832) would not fit the budget; the tufts always use the kit's nine-blade shape (108 triangles, not 180): small ground cover, in threes, that the triangle budget (about 5,000 net over the old lumps) can afford
  const calls = [
    makeTreeCrown({ kind: 'broadleaf', placements: toKit(pinyonPlan()), colours: PINYON_GREENS, trunk: PINYON_BARK, seed: PINYON_SEED, tier: tierName(t) === 'lite' ? t : 'low', reducedMotion, keep: 'all' }),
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
