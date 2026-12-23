// Treehouse Village: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The floor keeps its mesh ('treehouse:ground', 160 m square); its material is swapped
// for the kit's painted turf, read by world x and z. An oak wood really has: grass thinning to bare humus and a carpet of fallen acorn-cups and leaves under the great oak and the friendly trees, damp moss in the
// shade under the decks, a few fresher and drier clearings, and a worn dirt track from the spawn to the Bakery stair and the roots (the track's old flat ellipses, the old tone patches and the deck shade are
// painted into this floor instead of lying on it). Then one merged mesh of tufts, half-sunk stones and pebbles in the life (LOW half, LITE none). Seeded, no light, no collider, nothing moves.
// Lazy: only the story stage imports it (the life paints the floor and adds the dressing, since the tier is known only there).
import * as P from './treehouseplan.js';
import { TRACK } from './treehousebeauty.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const TREES = [{ x: P.OAK.x, z: P.OAK.z, r: P.OAK.r + 0.8 }, ...P.FRIEND_TREES.map(([x, z, r]) => ({ x, z, r: r + 0.4 }))];
const GROUND_BOX = Object.freeze({ minX: -80, maxX: 80, minZ: -80, maxZ: 80 }); // the floor mesh's whole 160 m square
const TRUNK = TRACK.slice(0, 5), SPUR = TRACK.slice(5);
const line = (/** @type {readonly (readonly number[])[]} */ pts) => pts.slice(1).map((p, i) => [pts[i][0], pts[i][1], p[0], p[1]]);
/** The worn track as the kit's paths: the way to the Bakery stair, and the way on to the roots (it starts at the first, joined by the spawn's track). */
export const TREEHOUSE_PATHS = Object.freeze([{ w: 1.5, segs: [...line(TRUNK), [-3, 18, -1.6, 13], ...line(SPUR)] }]);
/** Distance to the nearest deck's footprint (negative under it): the shade under the decks. */
const deckGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...P.DECKS.map((k) => Math.max(Math.abs(x - k.x) - k.w / 2, Math.abs(z - k.z) - k.d / 2)));

/** The recipe: the floor's whole 160 m square, edge to edge. */
export const TREEHOUSE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('turf'),
  box: GROUND_BOX,
  size: 1024,
  seed: 57,
  colours: [0x63904a, 0x558242, 0x6b954c, 0x5d8a46], // the floor's own green (0x5f8a45) in four near tones
  paths: TREEHOUSE_PATHS,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.62, ground: 'meadow', amount: 0.4, modeAmount: 0, wobble: 3 }, // sunnier, drier clearings of long grass
    { near: 'noise', scale: 5, within: 0.45, ground: 'moss', amount: 0.25, modeAmount: 0.2, wobble: 2 }, // damp moss in the hollows
    { near: deckGap, from: 0, within: 2.2, colour: 0x3f6a38, amount: 0.3, modeAmount: 0.2, wobble: 1.2 }, // the cool shade under each deck
    { near: (x, z) => Math.hypot(x - P.OAK.x, z - P.OAK.z) - P.OAK.r - 2, within: 5, ground: 'litter', amount: 0.18, modeAmount: 0.4, wobble: 2 }, // the great oak's carpet of leaves
    { near: 'path', from: -0.3, within: 0.55, colour: 0xa07c4c, amount: 0.3, modeAmount: 0, wobble: 0.3 }, // the track's own warm clay, a shade deeper
  ]),
  key: 'treehouse',
});

/** Paints the floor (the scene's 'treehouse:ground'). Returns the kit's handle, or null when there is none. */
export function paintTreehouseGround(/** @type {import('three').Scene} */ scene) {
  const floor = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('treehouse:ground'));
  return floor ? makePaintedGround({ ...TREEHOUSE_GROUND_RECIPE, onto: floor, grain: 0.4 }) : null;
}

const SOLID = P.treehouseColliders();
const onDeck = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => P.DECKS.some((k) => Math.abs(x - k.x) < k.w / 2 + r && Math.abs(z - k.z) < k.d / 2 + r)
  || (Math.abs(x - P.LANDING.x) < P.LANDING.w / 2 + r && Math.abs(z - P.LANDING.z) < P.LANDING.d / 2 + r)
  || P.STAIRS.some((s) => { const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / l2)); return Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t) < s.w / 2 + r; });
/** The dressing's places: inside the walk, never on the track, a collider, a deck, a stair or the spawn. Same every time. */
export function treehouseDressingPlacements() {
  const B = P.TREEHOUSE_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.5, maxZ: B.maxZ - 1.5 },
    seed: 59, tufts: 20, stones: 22, pebbles: 40, // about 2,000 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: TREEHOUSE_PATHS, trees: TREES,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || onDeck(x, z, r + 0.6) || Math.hypot(x - P.TREEHOUSE_SPAWN.x, z - P.TREEHOUSE_SPAWN.z) < 2.5,
  });
}

/** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintTreehouseGround>>>} */
export const painted = new WeakMap(); // each walk's painted floor (the life paints it, tiers it, and gives the old one back on dispose)

/** Paints the floor and strews the dressing for one walk; returns a dispose for both. */
export function createTreehouseGround(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const paint = paintTreehouseGround(ctx.scene);
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  if (paint) painted.set(ctx.scene, paint);
  paint?.setTier(tier);
  const dress = makeGroundDressing({ placements: treehouseDressingPlacements(), seed: 59, tier, reducedMotion: !!ctx.reducedMotion });
  dress.object.name = 'treehouse:groundkit';
  ctx.scene.add(dress.object);
  return { dressing: dress, dispose() { ctx.scene.remove(dress.object); dress.dispose(); paint?.dispose(); painted.delete(ctx.scene); } };
}
