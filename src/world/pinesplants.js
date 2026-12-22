// THE PINES: BIG PLANTS (a beauty pass). Every pine a cat walks past was the same stacked-cone pine, the same blue-green, in an even grid. Now EVERY pine of the forest's core is a tree from the nature kit, in one style:
// conifers (a bark trunk, drooping star-edged tiers with sky and shade between) in four greens, each sized and turned its own way: the kit's full shape for the pines beside the paths and its LOW shape for the still
// stand behind them. True to the place: a cold dark pine-and-spruce forest round a bog, as in the boreal north (a first try with silver birches read as green boulders and was dropped). The trees stand on the plan's own pines (each already has a collider, so none is added, no light, no path touched); the old swaying pines and the old still stand are
// hidden while this layer lives. Two draws (full pines, stand pines). Only the HIGH tier draws it: on LOW and LITE every old pine stays (the kit would drop half of them on LOW, leaving bare posts), and
// reduced motion holds the kit's one still frame. Lives with the Pines' own life (pinesjob.js), in the Pines' own download.
import { makeTreeCrown } from './natureplant.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ x: number, z: number, scale: number }} PineAt */
const NEEDLES = Object.freeze([0x2f5a3a, 0x376541, 0x2a5236, 0x3f6d45]);
const BARK_PINE = 0x7a5230;
const FAR_SEED = 21;
const ANCHORS = Object.freeze([[-26, 44], [-26, 34], [-4, 2]]);
/** The kit keeps a plant in its LOW shape by this hash of the place (natureplantbase.js: `hash01(x, z, seed + 91) < 0.5`); a stand tree is moved a hand's breadth until it is kept, so none is dropped. */
const kept = (/** @type {number} */ x, /** @type {number} */ z) => hash01(x, z, FAR_SEED + 91) < 0.5;
const settle = (/** @type {number} */ x, /** @type {number} */ z) => { for (let k = 0; k < 40; k++) { const sx = x + ((k + 1) >> 1) * 0.02 * (k & 1 ? 1 : -1); if (kept(sx, z)) return Math.round(sx * 100) / 100; } return x; };

/** The placements of each kind, from the plan's own pines (pines.js hands them in: the plan lives there) (plain data, the same every time). */
export function plantPlan(/** @type {{ near: readonly PineAt[], stand: readonly PineAt[] }} */ { near, stand }) {
  const size = (/** @type {PineAt} */ t, /** @type {number} */ k) => Math.round(Math.min(1.7, t.scale * (0.72 + 0.5 * hash01(t.x, t.z, k) ** 2)) * 100) / 100; // many middling, a few old tall ones, a few young
  // the kit's full shape for the two pines nearest each of the three views a walk opens with (the arrival, the path's bend, the first fork); every other tree in its LOW shape (the budget)
  const full = new Set();
  for (const [ax, az] of ANCHORS) [...near].sort((a, b) => Math.hypot(a.x - ax, a.z - az) - Math.hypot(b.x - ax, b.z - az)).filter((t) => !full.has(t)).slice(0, 2).forEach((t) => full.add(t));
  const conifers = near.filter((t) => full.has(t)).map((t) => ({ x: t.x, z: t.z, scale: size(t, 35) }));
  const far = [...near.filter((t) => !full.has(t)), ...stand].map((t) => ({ x: settle(t.x, t.z), z: t.z, scale: size(t, 36) }));
  return { conifers, far };
}

/** Adds the layer; returns `{ update(t, cat), dispose() }`, or null when the tier draws nothing (LOW and LITE keep the old pines). @param {Scene} scene @param {Parameters<typeof makeTreeCrown>[0]['tier']} tier @param {Parameters<typeof plantPlan>[0]} trees */
export function addPinesPlants(scene, tier, trees, reducedMotion = false) {
  if (tierName(tier) !== 'high') return null;
  const plan = plantPlan(trees);
  const builds = [
    makeTreeCrown({ kind: 'conifer', placements: plan.conifers, colours: [...NEEDLES], trunk: BARK_PINE, seed: 11, tier, reducedMotion }),
    makeTreeCrown({ kind: 'conifer', placements: plan.far, colours: [...NEEDLES], trunk: BARK_PINE, seed: FAR_SEED, tier: 'low', reducedMotion }), // the kit's LOW shape, every one kept
  ];
  const old = scene.children.filter((o) => o.name === 'pineStand' || o.name === 'pinesNear');
  for (const o of old) o.visible = false;
  for (const b of builds) scene.add(b.object);
  let done = false, clock = 0;
  return {
    update(/** @type {number} */ dt, /** @type {unknown} */ _flag, /** @type {CatSpot} */ cat) { clock += dt || 0; for (const b of builds) b.update(clock, cat ?? undefined); },
    dispose() {
      if (done) return;
      done = true;
      for (const o of old) o.visible = true;
      for (const b of builds) { scene.remove(b.object); b.dispose(); }
    },
  };
}
