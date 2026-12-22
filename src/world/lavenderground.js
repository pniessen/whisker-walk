// Lavender Valley: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The terraces' flat tops, the cart track, the ramps and the dry
// stream's bed are one merged mesh ('lavender:earthflat', lavenderstageb.js); its material is swapped for the kit's painted meadow, read by world x and z, so it lies on every terrace, ramp and
// cascade with no new draw: pale chalky soil between the lavender rows (the rows' own strips stay green), dry straw-gold patches and fresher green ones, the upper terraces drier, scree at the
// foot of every dry-stone riser, grey cobbles in the dry stream's bed, needle and leaf litter at the cypress and olive feet, and the cart track's calm pale sand with a worn, dry verge.
// Then a few half-sunk limestone pebbles and dry tufts in the life (thicker at the path edges and the wall feet). Nature is true: this is the pale limestone and gravel of a lavender
// terrace in Provence-like hill country: chalky soil, dry grass, flint and limestone fragments, a dry cobbled stream bed, litter under olives and cypresses.
// The paint is made at build (no tier is known yet, so HIGH); the life sets the tier (LOW: one grain sample and half the dressing; LITE: the colours only, no dressing).
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { rowClear } from './lavenderland.js';
import { makePaintedGround, makeGroundDressing, dressingPlacements, pathGap } from './natureground.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {import('./naturegroundpaint.js').PathGroup} PathGroup */
const B = P.LAVENDER_BOUNDS;
const GROUND = P.createLavenderGround();
const SOLIDS = P.lavenderColliders();
const TRACK_SAND = 0xc9b788;
const PITCH = P.ROW_PITCH * 3, PIECE = 3;

/** The lavender rows' centre lines, as lavenderland.js's drawRows lays them (the same contour curve, the same clear places): one group per row, pieces of 3 m. */
export function rowLines() {
  /** @type {PathGroup[]} */ const out = [];
  for (const t of P.TERRACES) {
    for (let k = 0, z0 = t.minZ + 2.4; z0 < t.maxZ - 1.5; k++, z0 += PITCH) {
      const phase = hash01(k, t.y, 17) * 6, amp = 1.1 + 0.8 * hash01(k, t.y, 18);
      const rz = (/** @type {number} */ x) => z0 + amp * Math.sin(x * 0.06 + phase);
      /** @type {number[][]} */ const segs = [];
      for (let x = B.minX + 2; x < B.maxX - 2 - PIECE + 1e-6; x += PIECE) {
        if ([x, x + PIECE / 2, x + PIECE].every((q) => rowClear(q, rz(q), GROUND, SOLIDS))) segs.push([x, rz(x), x + PIECE, rz(x + PIECE)]);
      }
      if (segs.length) out.push({ w: 0, segs });
    }
  }
  return out;
}
const ROWS = rowLines();

/** The cart track's ramps up the risers and into the stream's bed, and the bridge's deck: sand, like the track, so they are the kit's paths too. */
const RAMPS = Object.freeze([
  { w: P.RAMP_W, segs: P.CROSSINGS.map((c) => [c.x, c.z + P.RAMP_RUN, c.x, c.z]) },
  { w: P.BANK_W, segs: P.BANK_RAMPS.map((r) => [r.side * P.BED_HW, r.z, r.side * (P.BED_HW + P.BANK_RUN), r.z]) },
  { w: P.BRIDGE_DECK.maxZ - P.BRIDGE_DECK.minZ, segs: [[P.BRIDGE_DECK.minX, P.BRIDGE.z, P.BRIDGE_DECK.maxX, P.BRIDGE.z]] },
]);
/** @type {readonly PathGroup[]} */
export const LAVENDER_GROUND_PATHS = Object.freeze([...P.PATHS, ...RAMPS]);

/** Trees: the cypresses, olives, the hive's old olive and the courtyard's plane tree, as the kit's { x, z, r } feet. */
export const LAVENDER_TREES = Object.freeze([
  ...P.cypressRows().map((c) => ({ x: c.x, z: c.z, r: Math.round(60 * c.s) / 100 })),
  ...P.oliveTerraces().map((o) => ({ x: o.x, z: o.z, r: Math.round(45 * o.s) / 100 })),
  { x: P.hiveOlive().x, z: P.hiveOlive().z, r: 1.0 }, { x: P.planeTree().x, z: P.planeTree().z, r: 0.9 },
]);

/** Distance to the nearest dry-stone riser's low side (negative on the wall); the upper side is far, so the scree lies at the foot only. */
const riserFoot = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...P.RISERS.map((w) => (z >= w.z ? z - w.z - 0.1 : w.z - z + 2.5))); // the wall's own thickness is behind its face
/** The dry stream's bed edge: negative inside. */
const bedEdge = (/** @type {number} */ x) => Math.abs(x) - P.BED_HW;

/** The recipe: the terraces' whole 100 x 90 m box, edge to edge. */
export const LAVENDER_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ }),
  size: 640, // 16 cm a texel across the width: the soil, the rows' strips and the bed's edge are metres wide; the grain and the pattern carry the fine detail
  seed: 41,
  colours: Object.freeze([0x86a652, 0xa3ad62, 0x93a95a, 0x9cae5e]), // the plan's grass and dry grass (lavenderplan.js LIGHT), so the view is as bright as it was
  paths: LAVENDER_GROUND_PATHS,
  walls: riserFoot,
  trees: LAVENDER_TREES,
  defaults: false,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, within: 1, colour: 0xd0c498, amount: 0.4, modeAmount: 0.25 }, // the pale chalky soil under it all
    { near: 'noise', scale: 9, within: 0.6, ground: 'straw', amount: 0.62, modeAmount: 0 }, // sun-dried gold patches
    { near: 'noise', scale: 5, within: 0.7, colour: 0x7ea84c, amount: 0.5, modeAmount: 0 }, // fresher green tufts of grass
    { near: (x, z) => z + 10, from: 0, within: 12, ground: 'straw', amount: 0.3, modeAmount: 0, wobble: 5 }, // the upper terraces are drier
    { near: ROWS, from: 0.5, within: 1.4, colour: 0x7a9a4a, amount: 0.7, modeAmount: 0, wobble: 0.3 }, // grass and leaf litter under each lavender row; the pale soil shows between
    { near: (x) => bedEdge(x), from: -0.1, within: 0.25, ground: 'shingle', amount: 0.8, wobble: 0.35 }, // the dry stream's bed: cobbles
    { near: 'wall', within: 2.4, ground: 'scree', amount: 0.55, wobble: 1.1 }, // limestone scree at the foot of each riser
    { near: 'tree', within: 1.0, ground: 'litter', amount: 0.38, wobble: 0.5 }, // needles and leaves round the cypress and olive feet
    { near: 'path', from: 0.05, within: 0.7, ground: 'straw', amount: 0.3, wobble: 0.35 }, // the track's dry, worn verge
    { near: 'path', from: -0.3, within: 0.08, colour: TRACK_SAND, amount: 0.97, mode: 0.14, wobble: 0.15 }, // the cart track: calm pale sand, the clearest strip
  ]),
  key: 'lavender',
});

/** The outer lawn (180 m, at the valley floor's height, seen past the walk's edge): the same meadow, chalk and gold and green patches, so the terraces do not end at a seam. */
export const LAVENDER_LAWN_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -90, maxX: 90, minZ: -90, maxZ: 90 }),
  size: 512,
  seed: 47,
  colours: LAVENDER_GROUND_RECIPE.colours,
  defaults: false,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, within: 1, colour: 0xd0c498, amount: 0.4, modeAmount: 0.25 },
    { near: 'noise', scale: 12, within: 0.6, ground: 'straw', amount: 0.62, modeAmount: 0 },
    { near: 'noise', scale: 7, within: 0.7, colour: 0x7ea84c, amount: 0.5, modeAmount: 0 },
  ]),
  key: 'lavender-lawn',
});

/** Paints the earth mesh (the merged tops, track, ramps and bed) and the outer lawn. Returns one handle for both (tier, dispose), or null when there is no earth. */
export function paintLavenderGround(/** @type {import('three').Mesh | null | undefined} */ earth, /** @type {import('three').Mesh | null | undefined} */ lawn = null) {
  if (!earth) return null;
  const parts = [makePaintedGround({ ...LAVENDER_GROUND_RECIPE, onto: earth, grain: 0.5 }), ...(lawn ? [makePaintedGround({ ...LAVENDER_LAWN_RECIPE, onto: lawn, grain: 0.5 })] : [])];
  return { parts, setTier: (/** @type {import('./naturegroundmat.js').TierLike} */ t) => parts.forEach((p) => p.setTier(t)), dispose: () => parts.forEach((p) => p.dispose()) };
}

/** Is the ground flat under a stone at (x, z) with room r (a terrace's top or the bed's floor, not a rim, a ramp or a cascade)? */
const flatAt = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
  const y = GROUND.y(x, z);
  return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(GROUND.y(x + dx, z + dz) - y) < 0.02);
};
const NEAR = [[P.FARMHOUSE.x, P.FARMHOUSE.z, 6.5], [P.BARN.x, P.BARN.z, 9.5], [P.HIVE.x, P.HIVE.z, 5.5], [P.BENCH.x, P.BENCH.z, 3.5], [P.LAVENDER_SPAWN.x, P.LAVENDER_SPAWN.z, 3.5]];

/** The dressing's places: pebbles, limestone stones and dry tufts, never on a path, a ramp, the bridge, a collider, a lavender row or a riser; thicker at the path edges and the wall feet. Same every time. */
export function lavenderDressingPlacements() {
  return dressingPlacements({
    box: { minX: B.minX + 2, maxX: B.maxX - 2, minZ: B.minZ + 2, maxZ: B.maxZ - 2 },
    seed: 43, tufts: 22, stones: 36, pebbles: 60,
    paths: LAVENDER_GROUND_PATHS, walls: riserFoot, trees: LAVENDER_TREES, heightAt: GROUND.y,
    avoid: (x, z, r) => !flatAt(x, z, r + 0.3)
      || SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3)
      || NEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r)
      || P.RISERS.some((w) => Math.abs(z - w.z) < 1.6 + r)
      || pathGap(ROWS, x, z) < 0.95 + r,
  });
}
export const LIMESTONE = Object.freeze([0xbdb49e, 0xaea58f, 0xc9c0aa, 0x9a9380, 0xd0c8b2, 0x8c8573]);
export const DRY_TUFTS = Object.freeze([0xb6ae6c, 0xa3a560, 0xc4b87a, 0x98a058]);

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withLavenderGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintLavenderGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: lavenderDressingPlacements(), colours: LIMESTONE, tuftColours: DRY_TUFTS, seed: 43, tier, reducedMotion: !!ctx.reducedMotion, heightAt: GROUND.y });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
