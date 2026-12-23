// Scottish Highlands: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The glen floor keeps its mesh (scottishhighlands.js); its material
// is swapped for the kit's painted meadow, read by world x and z: a cool, rough upland green in the open glen, the heather's brown and plum creeping down from both slopes and along the north ridge,
// grey shingle and damp dark moss at every edge of the loch and the burn, trodden earth round the bothy's door, bog-moss and dry bent-grass patches, and the trails' own calm strip.
// Then one merged mesh of grass tufts, half-sunk grey stones and pebbles in the life (never on a trail, the water, a collider or the gate). Seeded, no light, no collider, nothing moves.
// Lazy: only the stage imports it (scottishhighlandsstageb.js).
import * as P from './scottishhighlandsplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { makeShoreline } from './naturewatershore.js';
import { SHORE_PIECES } from './scottishhighlandsshore.js'; // the bank follows the drawn outline itself
import { withFlora, heatherDrifts } from './scottishhighlandsflora.js';
import { driftGap } from './scottishhighlandsheather.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */
const rectGap = (/** @type {Rect} */ r, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(r.minX - x, 0, x - r.maxX), dz = Math.max(r.minZ - z, 0, z - r.maxZ);
  return dx || dz ? Math.hypot(dx, dz) : -Math.min(x - r.minX, r.maxX - x, z - r.minZ, r.maxZ - z);
};
/** How far (x, z) is from the nearest water's edge (negative: in it): the loch, its neck and the burn. */
export const waterGap = P.waterGap;
const TREES = [...P.birches(), ...P.pines(), ...P.rowans()].map((t) => ({ x: t.x, z: t.z, r: Math.round(40 * t.s) / 100 }));
const H = P.BOTHY.hut, DRIFTS = heatherDrifts();
const slopeIn = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(31 - Math.abs(x - 1), z + 40); // metres short of the heather's line: the two sides and the north ridge

/** The recipe: the glen's whole 120 m floor, edge to edge. */
export const SCOTTISHHIGHLANDS_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 512,
  seed: 53,
  colours: [0x8c9c66, 0x788a55, 0x9a9c62, 0x86986a], // a cooler, rougher upland green than a lowland meadow, as bright as the plain floor was
  paths: P.PATHS,
  water: waterGap,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: slopeIn, from: 0, within: 16, colour: 0x8a7656, amount: 0.75, modeAmount: 0, wobble: 6 }, // the heather's brown, coming down off both slopes
    { near: (x, z) => slopeIn(x, z) + 3, from: 0, within: 9, colour: 0x7c5f72, amount: 0.6, modeAmount: 0, wobble: 5 }, // and its plum flowers, thicker near the foot of the slopes
    { near: 'noise', scale: 5, within: 0.66, colour: 0x6f5e62, amount: 0.4, modeAmount: 0 }, // heather patches out on the floor
    { near: (x, z) => driftGap(DRIFTS, x, z), from: -1.4, within: 0.6, colour: 0x54462e, amount: 0.6, modeAmount: 0.2, wobble: 1.6 }, // dark olive-brown woody ground under each heather drift, with a broken edge
    { near: (x, z) => driftGap(DRIFTS, x, z) + 1.6, from: -1, within: 1.4, colour: 0x5c3f56, amount: 0.55, modeAmount: 0, wobble: 1.2 }, // and plum in its middle, where the bells are thick
    { near: 'noise', scale: 7, within: 0.7, ground: 'moss', amount: 0.45, modeAmount: 0.3 }, // soft green bog-moss
    { near: 'noise', scale: 4, within: 0.72, ground: 'straw', amount: 0.35, modeAmount: 0 }, // dry pale bent-grass
    { near: (x, z) => waterGap(x, z) - 3, within: 4, ground: 'moss', amount: 0.55, wobble: 2 }, // damp moss beyond the shore
    { near: 'water', within: 3, ground: 'shingle', amount: 0.8, wobble: 1.2 }, // grey shingle at every edge of the water
    { near: (x, z) => rectGap(H, x, z) - 0.6, within: 2.4, ground: 'packedEarth', amount: 0.7, wobble: 1 }, // trodden earth round the bothy
    { near: 'noise', scale: 3, within: 0.78, ground: 'scree', amount: 0.4, modeAmount: 0.5 }, // grey rock showing through here and there
    { near: (x, z) => slopeIn(x, z) - 1.2, from: 0, within: 1.8, colour: 0x3e3026, amount: 0.6, modeAmount: 0, wobble: 3 }, // dark peat edges where the moor's turf breaks at the foot of the slopes
  ]),
  key: 'scottishhighlands',
});

/** Paints the glen floor (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is none. */
export function paintScottishhighlandsGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...SCOTTISHHIGHLANDS_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

/** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintScottishhighlandsGround>>>} */
export const painted = new WeakMap(); // each build's painted floor, made with the build, tiered and dressed by that scene's life

const SOLID = P.scottishhighlandsColliders();
const G = P.GATE_WALL.line;
/** The dressing's places: never on a trail, a collider, the water, the bothy, the gate wall or the spawn. Same every time. */
export function scottishhighlandsDressingPlacements() {
  const B = P.SCOTTISHHIGHLANDS_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 1, maxX: B.maxX - 1, minZ: B.minZ + 1, maxZ: B.maxZ - 1 },
    seed: 57, tufts: 34, stones: 30, pebbles: 60, // 2,826 triangles on HIGH: the painted floor carries the change, these are the few solid things
    paths: P.PATHS, trees: TREES, water: waterGap,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || rectGap(H, x, z) < 1.5 + r || (Math.abs(x - G.from[0]) < 1.2 && z > G.from[1] - 1.2) || Math.hypot(x - P.SCOTTISHHIGHLANDS_SPAWN.x, z - P.SCOTTISHHIGHLANDS_SPAWN.z) < 5,
  });
}

/** Adds the painted floor's tier and the dressing to the place's life (the tier is known only here); plus a soft shoreline; the life comes back with its update and dispose wrapped. @template {{ dispose: () => void, update(dt?: number, ...rest: unknown[]): unknown }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const paint = painted.get(ctx.scene) ?? null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  paint?.setTier(tier);
  const dress = makeGroundDressing({ placements: scottishhighlandsDressingPlacements(), seed: 57, tier, reducedMotion: !!ctx.reducedMotion, colours: [0x8a8780, 0x7d776c, 0x6c6f74, 0x969084, 0x5f6066], tuftColours: [0x7a8a52, 0x8f9258, 0x6c7c4c, 0x9a9460, 0x76684e] });
  ctx.scene.add(dress.object);
  const shore = makeShoreline({ seed: 59, tier, reducedMotion: !!ctx.reducedMotion, waters: P.scottishhighlandsWaters(), pieces: SHORE_PIECES, y: 0.03, ground: 0.012, minAcross: 0, strength: 0.25, width: 0.9, wetWidth: 1.1, dampAlpha: 1.8, water: P.LOOK.water, light: 0xd8d4d0, wet: 0x2a2418 }); // a dark peaty bank and a few calm wisps, so the water's edge is soft
  shore.object.userData.noMerge = true;
  shore.object.name = 'scottishhighlands:shore';
  ctx.scene.add(shore.object);
  const done = life.dispose, step = life.update;
  let clock = 0;
  life.update = (/** @type {number} */ dt = 0, ...rest) => { clock += dt; shore.update(clock, /** @type {{ x: number, z: number } | undefined} */ (rest[1])); return step.call(life, dt, ...rest); };
  life.dispose = () => { dress.dispose(); shore.dispose(); paint?.dispose(); painted.delete(ctx.scene); done.call(life); };
  return withFlora(life, ctx);
}
