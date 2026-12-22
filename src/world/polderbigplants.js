// TULIP POLDER: THE BIG PLANTS (beauty pass, round two). The poplar rows (north and east) and the willows (south ditch) are the nature kit's makeTreeCrown (natureplantwoody.js, docs/nature-kit/plants.md): a tapering trunk
// with leaf clumps and sky between them (poplar: a tall narrow column; willow: a closed dome under a curtain of fronds), a different size and tint each. Every tree is drawn at every distance and on every setting:
//  - Every poplar and willow is the kit's cheap shape (`keep: 'all'`, tier 'low': a poplar 122 triangles, a willow 160, each on a trunk that reaches the ground), on every setting; it also casts the shade (`shadow`, one low stand-in a tree).
//  - The willows near the cat (14 m) also get the kit's full tree (546 triangles each, fine fronds); HIGH full, LOW about half, LITE none. Poplars have no second shape: a full poplar over its cheap one left a lump under the crown.
// The old stacked-lump stand-ins and their hand-made trunks are gone (polderparts.js drawTrees): there is no second tree under the kit's. Same places and sizes as the plan's trees (polderplan.js: poplars(), willows()), so the
// colliders still fit. Seeded (hash01 of a tree's own place), no clock of its own.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';

/** How far from the cat the kit draws the FULL tree (metres): willows only, 546 triangles each at HIGH. */
export const NEAR = Object.freeze({ willow: 14 });
/** How much bigger or smaller than the plan's size this tree stands (0.82 to 1.18, both shapes alike). */
const grow = (/** @type {{ x: number, z: number }} */ t, /** @type {number} */ salt) => 0.82 + 0.36 * hash01(t.z, t.x, salt + 1);
export const BARK = 0x6e5a46;
const POPLAR_GREENS = [0x7fa35e, 0x6f9a52, 0x8fb46a, 0x5f8f4c], WILLOW_GREENS = [0x8fb46a, 0x7fa35e, 0x9bbd74], WILLOW_BARK = 0x6a5a44;

/** The kit's trees for both rows: { object, update(t, cat), dispose() }. Three draws (the poplars, the willows, and the full willows near her) plus the shade stand-ins. */
export function makePolderTrees(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ ctx) {
  const reducedMotion = !!ctx.reducedMotion, lite = tierName(ctx.tier) === 'lite';
  // LITE draws no full tree: the full builders still exist (so the place's draw count is the same on every setting) but with a ring of one centimetre round the cat, which holds no tree
  const tier = lite ? /** @type {'low'} */ ('low') : ctx.tier, ring = lite ? { willow: 0.01 } : NEAR;
  const tune = (/** @type {{ x: number, z: number, s: number, colour: number }} */ t, /** @type {number} */ salt, /** @type {number} */ k) => ({ x: t.x, z: t.z, yaw: hash01(t.x, t.z, salt) * 6.283, scale: t.s * k * grow(t, salt), colour: t.colour });
  const pl = P.poplars().map((t) => tune(t, 81, 0.95)), wl = P.willows().map((t) => tune(t, 91, 0.62));
  const far = { tier: /** @type {'low'} */ ('low'), keep: /** @type {'all'} */ ('all'), shadow: /** @type {'all'} */ ('all'), reducedMotion };
  const parts = [
    makeTreeCrown({ kind: 'poplar', placements: pl, colours: POPLAR_GREENS, trunk: BARK, seed: 5, ...far }),
    makeTreeCrown({ kind: 'willow', placements: wl, colours: WILLOW_GREENS, trunk: WILLOW_BARK, seed: 6, ...far }),
    makeTreeCrown({ kind: 'willow', placements: wl, colours: WILLOW_GREENS, trunk: WILLOW_BARK, seed: 6, tier, reducedMotion, near: ring.willow }),
  ];
  const object = new THREE.Group();
  for (const p of parts) object.add(p.object);
  return {
    object,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { object.remove(p.object); p.dispose(); } },
  };
}
