// THE MOOR: BIG PLANTS (a beauty pass). The moor's lone hawthorns and the Pines' border pines were the old builder's stacked-ball and stacked-cone trees. Now EVERY one of them (the scatter thorns and the border pines the plan
// already places, each with its collider and Sure Claws fork) is a tree from the nature kit, in one style: wind-bent hawthorns (a bark trunk forking into leaf clusters with sky between, in dusty olive greens, from young to old)
// and dark Scots pines (drooping star-edged tiers on a reddish trunk). True to the place: a Dartmoor-like upland moor keeps single thorns standing alone in the heather, and a stand of pine on its sheltered edge.
// Kit scale is never above 1 (no enlarged shared plants). No collider, no light, nothing placed anew: the plan's own trees. The old trees' meshes are hidden while this layer lives (their group stays, so the
// bigger-areas stream and the colliders go on as before) and come back on dispose. Two kit draws plus their two shade stand-ins. Only the HIGH tier draws it: on LOW and LITE every old tree stays (the kit would
// drop half of them on LOW, leaving bare posts). Reduced motion holds the kit's one still frame. The north strip's trees and the Old Hawthorn (the climb, the mouse's limb) keep the old drawing.
import { hash01 } from './hashmath.js';
import { tierName } from './natureplantbase.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {import('three').Object3D} Object3D */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ x: number, z: number, scale: number, young?: boolean }} TreeAt */
const OPENING = Object.freeze([[46, 44], [37, 30], [37, 15], [27, 5]]); // the views a walk opens with: the old thorns near them get the kit's full shape, the rest its cheap one
export const HAWTHORN_LEAF = Object.freeze([0x5f7d3f, 0x536f38, 0x6b8744, 0x4a6634]);
export const PINE_NEEDLE = Object.freeze([0x2b563a, 0x32603f, 0x274c36, 0x3a6a42]);
export const BARK_THORN = 0x5c4a3b;
export const BARK_PINE = 0x7d4f33;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** The wall thorns: the thorns that grow in the lee of the moor's east wall, just OUTSIDE its bounds (a cat can never reach them, so they need no collider and change no gameplay data): a few clumps of two or three, an old thorn with its young beside it, with gaps between, in view from the way in and the first stretch of path. Seeded, plain data. */
export function wallThorns() {
  /** @type {TreeAt[]} */
  const out = [];
  for (let c = 0; c < 5; c++) {
    const z = round2(46 - c * 8.4 + (hash01(c, 1, 81) - 0.5) * 3);
    const n = 1 + Math.floor(hash01(c, 2, 81) * 2.4);
    for (let k = 0; k < n; k++) {
      out.push({ x: round2(51.2 + hash01(c, k, 82) * 1.6), z: round2(z - k * (2.2 + hash01(c, k, 83) * 1.4)), young: k > 0, scale: round2(k === 0 ? 0.74 + 0.14 * hash01(c, k, 84) : 0.45 + 0.25 * hash01(c, k, 84)) });
    }
  }
  return out;
}

/** The placements of each kit mesh: the plan's own thorns and pines plus the groves, a kit size of its own (many middling, a few young and a few old, never above 1). @param {{ thorns: readonly TreeAt[], pines: readonly TreeAt[], groves?: readonly TreeAt[] }} trees */
export function plantPlan({ thorns, pines, groves = wallThorns() }) {
  const old = thorns.map((t) => ({ x: t.x, z: t.z, scale: round2(Math.min(0.88, 0.5 + 0.42 * hash01(t.x, t.z, 61) ** 0.8)) }));
  const near = (/** @type {TreeAt} */ t) => OPENING.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < 24);
  const pine = pines.map((t) => ({ x: t.x, z: t.z, scale: round2(Math.min(1, 0.68 + 0.34 * hash01(t.x, t.z, 62))) }));
  return { thorn: old.filter(near), far: old.filter((t) => !near(t)), pine, grove: groves.filter((t) => !t.young).map((t) => ({ x: t.x, z: t.z, scale: t.scale })), young: groves.filter((t) => t.young).map((t) => ({ x: t.x, z: t.z, scale: t.scale })) };
}

/** Adds the layer to a walk: `{ update(dt, flag, cat), dispose() }`. On LOW and LITE every old tree stays and the kit draws half of the wall thorns (LOW) or none (LITE): they have no collider, so nothing is lost. @param {{ scene: Scene, ctx?: { tier?: unknown, reducedMotion?: boolean }, groups: readonly Object3D[], thorns: readonly TreeAt[], pines: readonly TreeAt[] }} o */
export function moorPlantsLife({ scene, ctx, groups, thorns, pines }) {
  const tier = /** @type {Parameters<typeof tierName>[0]} */ (ctx?.tier);
  const high = tierName(tier) === 'high';
  const reducedMotion = !!ctx?.reducedMotion;
  /** @type {{ object: Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }[]} */
  let builds = [];
  /** @type {Object3D[]} */ let hidden = [];
  let done = false, clock = 0, limbShift = 0;
  /** @type {Object3D | null} */ let limbOf = null;
  import('./natureplant.js').then(({ makeTreeCrown }) => {
    if (done) return;
    const plan = plantPlan({ thorns, pines });
    const old = high ? scene.getObjectByName('oldHawthorn') : undefined; // the Old Hawthorn too, so no old-style tree stands among the new (its collider, fork and the mouse's limb stay)
    if (old) plan.thorn.push({ x: old.position.x, z: old.position.z, scale: 1 });
    const hawthorn = { kind: /** @type {'broadleaf'} */ ('broadleaf'), colours: [...HAWTHORN_LEAF], trunk: BARK_THORN, reducedMotion };
    builds = [makeTreeCrown({ ...hawthorn, placements: high ? [...plan.thorn, ...plan.grove] : plan.grove, seed: 31, tier, shadow: true })]; // LOW keeps about half of the wall thorns, LITE none
    if (high) {
      builds.push(
        makeTreeCrown({ ...hawthorn, placements: [...plan.far, ...plan.young], seed: 33, tier: 'low', keep: 'all' }), // the kit's LOW shape, every one kept
        makeTreeCrown({ kind: 'conifer', placements: plan.pine, colours: [...PINE_NEEDLE], trunk: BARK_PINE, seed: 32, tier, reducedMotion, shadow: true }),
      );
    }
    for (const g of high ? [...groups, ...(old ? [old] : [])] : []) g.traverse((o) => { if (o !== g && o.visible && o.name !== 'hawthornLimb') { o.visible = false; hidden.push(o); } });
    const limb = old?.getObjectByName('hawthornLimb'); // the kit's trunk is slimmer than the old one: bring the limb's root in to it
    if (limb && old) { limb.position.x += 0.1 / old.scale.x; limbShift = 0.1 / old.scale.x; limbOf = limb; }
    for (const b of builds) scene.add(b.object);
  });
  return {
    update(/** @type {number} */ dt, /** @type {unknown} */ _flag, /** @type {CatSpot} */ cat) { clock += dt || 0; for (const b of builds) b.update(clock, cat ?? undefined); },
    dispose() {
      if (done) return;
      done = true;
      for (const o of hidden) o.visible = true;
      hidden = [];
      if (limbOf) limbOf.position.x -= limbShift;
      for (const b of builds) { scene.remove(b.object); b.dispose(); }
      builds = [];
    },
  };
}
