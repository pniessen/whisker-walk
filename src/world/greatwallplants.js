// THE GREAT WALL: BIG PLANTS (a beauty pass). The shoulder's pines were stacked cones, all alike and in a row. Here seven of them become old pines from the nature kit (a bark trunk, drooping star-edged
// tiers of needles with sky and shade between, 6.5 to 10.8 m tall, no two the same size or turn) and one a hill oak (forked limbs, leaf clusters with gaps) stands at the wall's foot. True to the place: a
// pine-and-oak ridge in northern China, where pines hold the slope and a broadleaf stands out of the lee of the stones. The trees stand on the plan's own pines (greatwallplantspots.js: they already have colliders),
// so no collider, light or path is added, and the old cone pines there are hidden while this layer lives. Two draws (conifers, oak), at most 2,500 triangles on HIGH, LOW about half, LITE none; the wind moves
// leaves and crown tips only (the kit), and reduced motion holds one still frame. Part of the lazy life stage (greatwallstagelife.js).
import { makeTreeCrown } from './natureplant.js';
import * as P from './greatwallplan.js';
import { BIG_SPOTS } from './greatwallplantspots.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
const NEEDLES = Object.freeze([0x4a7c4e, 0x5b8c56, 0x467548]), OAK_LEAF = Object.freeze([0x6f8f46, 0x5d7f3e, 0x7f9b4c]), BARK_PINE = 0x6a4a34, BARK_OAK = 0x5b4a3a;

/** The placements of each kind, standing on the hill's drawn height. */
export function plantPlan() {
  const at = (/** @type {'conifer' | 'broadleaf'} */ kind) => BIG_SPOTS.filter((s) => s.kind === kind).map((s) => ({ x: s.x, z: s.z, y: P.terrainY(s.x, s.z), scale: s.scale }));
  return { conifers: at('conifer'), oaks: at('broadleaf') };
}

/** Adds the layer; returns `{ update(t, cat), dispose() }`, or null when LITE draws nothing. @param {Scene} scene @param {Parameters<typeof makeTreeCrown>[0]['tier']} tier */
export function addPlants(scene, tier, reducedMotion = false) {
  const plan = plantPlan();
  const builds = [
    makeTreeCrown({ kind: 'conifer', placements: plan.conifers, colours: [...NEEDLES], trunk: BARK_PINE, seed: 11, tier, reducedMotion }),
    makeTreeCrown({ kind: 'broadleaf', placements: plan.oaks, colours: [...OAK_LEAF], trunk: BARK_OAK, seed: 12, tier, reducedMotion }),
  ];
  if (!builds.some((b) => b.stats.count > 0)) return null;
  const old = [':big'].flatMap((tag) => ['wood', 'pine'].map((n) => scene.getObjectByName(`greatwall:${n}${tag}`))).filter((o) => !!o);
  const hidden = tier && typeof tier === 'object' && (tier.name === 'low' || (tier.rung ?? 0) >= 3) ? [] : old; // LOW draws half the new trees, so the old pines stay under them
  for (const o of hidden) /** @type {import('three').Object3D} */ (o).visible = false;
  for (const b of builds) scene.add(b.object);
  let done = false;
  return {
    update(/** @type {number} */ t, /** @type {CatSpot} */ cat) { for (const b of builds) b.update(t, cat ?? undefined); },
    dispose() {
      if (done) return;
      done = true;
      for (const o of hidden) /** @type {import('three').Object3D} */ (o).visible = true;
      for (const b of builds) { scene.remove(b.object); b.dispose(); }
    },
  };
}
