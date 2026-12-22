// THE GREAT WALL: BIG PLANTS (a beauty pass). The shoulder's pines were stacked cones, all alike and in a row. Now EVERY pine is a tree from the nature kit, in one style: old pines (a bark trunk, drooping star-edged
// tiers of needles with sky and shade between) in the kit's full shape for twelve beside the path (8 to 12.5 m, no two the same size or turn), its LOW shape for the rest of the shoulder and for the hills behind (thinned into
// clumps with gaps), and a hill oak (forked limbs, leaf clusters with gaps) at the wall's foot. True to the place: a pine-and-oak ridge in northern China, where pines hold the slope and a broadleaf stands out of the lee
// of the stones. The trees stand on the plan's own pines (greatwallplantspots.js: they already have colliders), so no collider, light or path is added, and the old cone pines are hidden while this layer lives. Three draws
// (full pines, far pines, oak). Only the HIGH tier draws it: on LOW and LITE every old pine stays, so each tree keeps a crown and none is a bare post (the kit would drop half of them on LOW); the wind moves leaves and
// crown tips only (the kit), and reduced motion holds one still frame. Part of the lazy life stage (greatwallstagelife.js).
import { makeTreeCrown } from './natureplantwoody.js'; // the tree module itself, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';
import * as P from './greatwallplan.js';
import { BIG_SPOTS, FAR_SEED } from './greatwallplantspots.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
const NEEDLES = Object.freeze([0x4a7c4e, 0x5b8c56, 0x467548]), OAK_LEAF = Object.freeze([0x6f8f46, 0x5d7f3e, 0x7f9b4c]), BARK_PINE = 0x6a4a34, BARK_OAK = 0x5b4a3a;

/** The placements of each kind, standing on the hill's drawn height. */
export function plantPlan() {
  const at = (/** @type {'conifer' | 'far' | 'broadleaf'} */ kind) => BIG_SPOTS.filter((s) => s.kind === kind).map((s) => ({ x: s.x, z: s.z, y: P.terrainY(s.x, s.z), scale: s.scale }));
  return { conifers: at('conifer'), far: at('far'), oaks: at('broadleaf') };
}

/** Adds the layer; returns `{ update(t, cat), dispose() }`, or null when the tier draws nothing (LOW and LITE keep the old pines). @param {Scene} scene @param {Parameters<typeof makeTreeCrown>[0]['tier']} tier */
export function addPlants(scene, tier, reducedMotion = false) {
  if (tierName(tier) !== 'high') return null;
  const plan = plantPlan();
  const builds = [
    makeTreeCrown({ kind: 'conifer', placements: plan.conifers, colours: [...NEEDLES], trunk: BARK_PINE, seed: 11, tier, reducedMotion }),
    makeTreeCrown({ kind: 'conifer', placements: plan.far, colours: [...NEEDLES], trunk: BARK_PINE, seed: FAR_SEED, tier: 'low', reducedMotion }), // the kit's LOW shape, every one kept (see greatwallplantspots.js)
    makeTreeCrown({ kind: 'broadleaf', placements: plan.oaks, colours: [...OAK_LEAF], trunk: BARK_OAK, seed: 12, tier, reducedMotion }),
  ];
  const old = ['wood', 'pine'].map((n) => scene.getObjectByName(`greatwall:${n}:big`)).filter((o) => !!o);
  for (const o of old) /** @type {import('three').Object3D} */ (o).visible = false;
  for (const b of builds) scene.add(b.object);
  let done = false;
  return {
    update(/** @type {number} */ t, /** @type {CatSpot} */ cat) { for (const b of builds) b.update(t, cat ?? undefined); },
    dispose() {
      if (done) return;
      done = true;
      for (const o of old) /** @type {import('three').Object3D} */ (o).visible = true;
      for (const b of builds) { scene.remove(b.object); b.dispose(); }
    },
  };
}
