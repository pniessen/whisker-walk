// HARVEST HOLLOW: THE BIG PLANTS PASS (beauty pass, lazy: loaded with the stage, hollowstageb.js). The biggest things on screen are the trees, and every one was the same lollipop (a straight peg and four
// lumps). This redraws the great oak and the nearest trees as the nature kit's broadleaf (a trunk that forks into limbs, each carrying its own leaf cluster, sky between them: docs/nature-kit/plants.md),
// and four orchard apple trees beside the west path as the kit's broadleaf in green-gold (an apple tree is a low, wide, forking tree). Two instanced draws, no collider, no light.
// The plain trees these replace are drawn in a "spare" mesh (hollow.js, hollowstageb.js) that this hides when the kit draws; on LITE the kit draws nothing, so the spare stays and the world is as it was.
// Which trees: hollowplan.js KIT_RING (indexes) and GREAT_OAK. Seeded only; the walk's clock comes in through update; reduced motion holds the kit's still frame.
import * as THREE from 'three';
import * as P from './hollowplan.js';
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';

/** Autumn maple and oak: gold, amber and red lumps on the same tree (the kit alternates them by limb). */
const BROADLEAF = Object.freeze([0xe0a830, 0xd8782c, 0xc84c30]);
/** Apple trees not yet turned: green-gold, as the plain ones were. */
const ORCHARD_GREEN = Object.freeze([0xb4c458, 0xa4b84c, 0xc2cf62]);
const BARK = 0x6b4a2e;

/** The placements: the great oak and the near ring tree (autumn), the orchard trees nearest the west path (green-gold, not yet turned). Pure and seeded: the same every call. */
export function bigTreePlan() {
  const ring = P.ringTrees(), orchard = P.orchardTrees(), o = P.GREAT_OAK;
  const autumn = /** @type {{ x: number, z: number, scale: number }[]} */ ([{ x: o.x, z: o.z, scale: o.s * 1.08 }]);
  for (const i of P.KIT_RING) autumn.push({ x: ring[i].x, z: ring[i].z, scale: ring[i].s * 1.2 });
  const apple = P.KIT_ORCHARD.map((i) => ({ x: orchard[i].x, z: orchard[i].z, scale: orchard[i].s * 1.08 }));
  return { autumn, apple };
}

/**
 * Draws the pass into the scene and ties it to the life's clock. Returns { update, dispose } like the stage's own life; `inner` is that life, called through.
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: import('./natureplantbase.js').TierLike }} ctx
 * @param {{ update: Function, dispose: Function }} inner
 */
export function withBigTrees(ctx, inner) {
  const plan = bigTreePlan(), common = { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const broad = makeTreeCrown({ ...common, kind: 'broadleaf', placements: plan.autumn, colours: [...BROADLEAF], trunk: BARK, seed: 6 });
  const apple = makeTreeCrown({ ...common, kind: 'broadleaf', placements: plan.apple, colours: [...ORCHARD_GREEN], trunk: BARK, seed: 9 });
  const spares = /** @type {import('three').Object3D[]} */ ([]);
  ctx.scene.traverse((m) => { if (m.name.startsWith('hollowspare')) spares.push(m); });
  const lite = tierName(ctx.tier) === 'lite';
  for (const m of spares) m.visible = lite; // the plain trees stay only where the kit draws nothing
  const group = new THREE.Group();
  group.name = 'hollow:bigplants';
  group.add(broad.object, apple.object);
  ctx.scene.add(group);
  return {
    ...inner,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown} */ cam) {
      inner.update(dt, t, cat, cam);
      broad.update(t, cat);
      apple.update(t, cat);
    },
    dispose() {
      inner.dispose();
      ctx.scene.remove(group);
      broad.dispose(); apple.dispose();
      for (const m of spares) m.visible = true;
    },
  };
}
