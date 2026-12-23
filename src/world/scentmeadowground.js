// Scent Meadow: the painted ground (the shared nature kit's ground, src/world/natureground*.js). The lawn keeps its mesh; its material is swapped for the kit's painted meadow, read by world x and z:
// grain and soft colour over the WHOLE 120 m floor, edge to edge (hay-green, gold where the grass has gone to seed, fresher green in the hollows), the mown path a calm pale-straw strip, litter and
// roots under the great oak, shade-green and damp at the hawthorn's foot, hay spilled round the haycocks. Then a sprinkle of half-sunk stones, pebbles and small tufts in the life.
// Lazy: loaded with stage b (scentmeadowstageb.js). The paint is made at build (no tier is known yet, so HIGH); the life sets the tier (LOW: one grain sample; LITE: colours only, no dressing).
import * as P from './scentmeadowplan.js';
import { trailGap } from './scentmeadowtrailplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const dist = (/** @type {{ x: number, z: number }} */ c, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - c.x, z - c.z);

/** The recipe: the lawn's whole 120 m square, edge to edge. */
export const SCENTMEADOW_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 768, // 16 cm a texel: the mown path's edge and the drifts of colour stay soft; the tile's pattern and grain carry the fine detail
  seed: 41,
  colours: Object.freeze([0x6f9842, 0x80a44a, 0x60883a, 0x8eaa50]), // a fuller summer green (the paler set read as one washed-out colour from the cat's height)
  defaults: false, // this place's own zones, below (the mown path is a pale cut-grass strip, not trodden earth)
  paths: P.PATHS,
  trees: Object.freeze([{ x: P.OAK.x, z: P.OAK.z, r: 1.4 }]), // litter and roots round the oak's foot
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 11, within: 0.5, colour: 0xd2c070, amount: 0.16, modeAmount: 0 }, // grass gone to seed: warm straw-gold drifts
    { near: 'noise', scale: 3.2, within: 0.45, ground: 'turf', amount: 0.3, modeAmount: 0 }, // fresher green hollows
    { near: 'noise', scale: 18, within: 0.4, colour: 0xa4b866, amount: 0.1, modeAmount: 0 }, // broad pale-green swells
    { near: (x, z) => dist(P.OAK, x, z) - 6, from: 0, within: 5, colour: 0x9aa456, amount: 0.3, modeAmount: 0, wobble: 2 }, // dappled under the oak
    { near: (x, z) => dist(P.HAWTHORN, x, z) - 4, from: 0, within: 4, colour: 0x5f8a4c, amount: 0.4, modeAmount: 0, wobble: 1.5 }, // damp shade at the hedge
    { near: (x, z) => dist(P.HAWTHORN, x, z) - 3, within: 2.5, ground: 'moss', amount: 0.45, modeAmount: 0.3, wobble: 0.8 }, // the nest's hollow: moss and leaf mould
    { near: (x, z) => Math.min(...P.HAYCOCKS.map((h) => dist(h, x, z) - 1.5)), within: 2.4, ground: 'straw', amount: 0.8, wobble: 0.8 }, // hay spilled round the haycocks
    { near: (x, z) => dist(P.LOG, x, z) - 2.6, within: 1.8, ground: 'packedEarth', amount: 0.35, wobble: 0.6 }, // trodden at the log, where the trails cross
    { near: (x, z) => Math.max(Math.abs(x) - P.BOUNDARY.lineX, Math.abs(z) - P.BOUNDARY.line), from: -3, within: 3, colour: 0x6f8f48, amount: 0.4, modeAmount: 0, wobble: 1.2 }, // darker under the boundary hedge
    { near: 'tree', within: 1.6, ground: 'litter', amount: 0.7, wobble: 0.6 }, // acorns and leaf litter round the oak's foot
    { near: (x, z) => trailGap(x, z) - 0.7, from: 0, within: 0.9, colour: 0xa6bb6a, amount: 0.5, modeAmount: 0, wobble: 0.3 }, // the three scent trails: grass pressed low and a shade paler, a strip the prints lie on
    { near: 'path', from: 0.2, within: 1.6, ground: 'straw', amount: 0.3, wobble: 0.8 }, // the cut edge: dry stubble
    { near: 'path', from: -0.25, within: 0.5, colour: P.LOOK.path, amount: 0.92, mode: 0.14, wobble: 0.35 }, // the mown path itself: calm, pale, the clearest strip
  ]),
  key: 'scentmeadow',
});

/** Paints the lawn (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is no lawn. */
export function paintScentmeadowGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...SCENTMEADOW_GROUND_RECIPE, onto: lawn, grain: 0.6 }) : null;
}

const SOLID = P.scentmeadowcolliders().filter((c) => Math.abs(c.z) < 33 && Math.abs(c.x) < 38); // the things inside the hedge (the hedge's own circles are far from the dressing's box)
/** The dressing's places: pale stones, pebbles and small dry tufts; thicker at the path edges; never on a path, a collider or a haycock. Same every time. */
export function scentmeadowDressingPlacements() {
  const B = P.SCENTMEADOW_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 3, maxX: B.maxX - 3, minZ: B.minZ + 3, maxZ: B.maxZ - 2.5 },
    seed: 43, tufts: 150, stones: 26, pebbles: 70, paths: P.PATHS,
    trees: [{ x: P.OAK.x, z: P.OAK.z, r: 1.4 }],
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || P.HAYCOCKS.some((h) => dist(h, x, z) < 2 + r),
  });
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withScentmeadowGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintScentmeadowGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: scentmeadowDressingPlacements(), seed: 43, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
