// Lake and Fen at Dusk, big plants: the nearest trees of the ring (the ones the walk looks at most, lakefenplan.js ringTrees "hero") are the shared nature kit's crowns instead of
// stacked cones and a ball: dark spruce in drooping, star-edged tiers, and willows with a ragged dome over long hanging fronds. Same spots, same trunk collider as the plain trees they
// replace (lakefen.js skips those), so nothing new is solid. Two draws (spruce, willow). Seeded only; LITE draws none (its plain trees stay), LOW the nearest half, reduced motion holds still.
// Lazy: loaded with stage b (lakefenstageb.js), never at start-up.
import { makeTreeCrown } from './natureplant.js';
import * as P from './lakefenplan.js';
import { hash01 } from './hashmath.js';

const SPRUCE = [0x3c7566, 0x2f6658, 0x468070], WILLOW = [0x6c8c58, 0x7a9a60, 0x5e7e50], BARK = 0x4e3d34;
/** Age by spot: a young tree (0.8), a grown one, an old giant (1.3), never the same twice. */
const age = (/** @type {{ x: number, z: number }} */ t) => 0.8 + hash01(t.x, t.z, 71) * 0.5;

/** Where each kit tree stands: the hero trees of the plan up to `cap`, by kind. */
export function heroPlacements(/** @type {number} */ cap) {
  const trees = P.ringTrees().filter((t) => t.hero > 0 && t.hero <= cap);
  const make = (/** @type {'pine' | 'willow'} */ kind, /** @type {number} */ k) => trees.filter((t) => t.kind === kind).map((t) => ({ x: t.x, z: t.z, scale: t.s * k * age(t), yaw: t.hue * 6.28 }));
  return { spruce: make('pine', 1.35), willow: make('willow', 1.2) };
}

/** The two kit meshes (spruce, willow) in the scene; `update(t, cat)` and `dispose()` for the life. */
export function drawBigPlants(/** @type {import('three').Scene} */ scene, { cap = 0, reducedMotion = false } = {}) {
  const at = heroPlacements(cap);
  const opts = { tier: /** @type {'high'} */ ('high'), reducedMotion, seed: 5 };
  const parts = [
    makeTreeCrown({ ...opts, kind: 'conifer', placements: at.spruce, colours: SPRUCE, trunk: BARK }),
    makeTreeCrown({ ...opts, kind: 'willow', placements: at.willow, colours: WILLOW, trunk: BARK, seed: 9 }),
  ];
  for (const p of parts) { p.object.name = 'lakefen:bigplants'; scene.add(p.object); }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
