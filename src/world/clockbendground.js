// Clockbend: the painted ground (the shared nature kit's ground, src/world/natureground*.js, docs/nature-kit/ground.md), second round. The lawn's own mesh keeps its place but its material is swapped for
// the kit's painted floor, read by world x and z, so ONE surface carries the whole town edge to edge with no sheet laid on it: grey flagstones for the embankment, the riverside walk, Clock Court and the
// market hall (joints, stone tones that differ slab to slab), dark tarmac for the street, pale sand and damp sand at the foreshore, mown park turf (fresher on the two lawns, drier toward the edges),
// leaf litter round the plane trees and a damp edge at the pond. The paths' sides carry a soft pale stone-dust verge, never earth. Then one merged mesh of tufts, half-sunk stones and pebbles in the park
// lawns only. The flat grey boxes the stage used to lay over the lawn for paving, street, court and sand are gone (clockbendstageb.js, clockbendtown.js): the painted floor is those places now.
// Made at build (no tier is known yet: HIGH); the life sets the tier (LOW: less grain, half the dressing; LITE: colours only, no dressing). No light, no collider, no random number, nothing moves.
import * as P from './clockbendplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
/** Distance to a rectangle, negative inside (the zones' soft edge reads it). */
const rectD = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r) => (/** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(r.minX - x, x - r.maxX), dz = Math.max(r.minZ - z, z - r.maxZ);
  return dx < 0 && dz < 0 ? Math.max(dx, dz) : Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
};
const B = P.CLOCKBEND_BOUNDS;
const PAVING = Object.freeze({ minX: B.minX - 2, maxX: B.maxX + 2, minZ: 8.25, maxZ: P.ROAD.minZ }); // the embankment, from the wall to the kerb
const ROAD = Object.freeze({ minX: B.minX - 2, maxX: B.maxX + 2, minZ: P.ROAD.minZ + 0.25, maxZ: P.ROAD.maxZ });
const WALK = Object.freeze({ minX: -42, maxX: 44, minZ: -15.2, maxZ: -12.8 }); // the north riverside walk
const SHORE = Object.freeze({ minX: P.FORESHORE.minX, maxX: P.FORESHORE.maxX, minZ: P.FORESHORE.minZ, maxZ: P.FORESHORE.maxZ });
const TREES = P.parkTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(40 * t.s) / 100 }));
const POND = P.WATERS[1];

/** Zones that lay slabs over a rectangle, then cool them a touch to the town's grey (the kit's flagstone is warmer). */
const slabsIn = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ wobble = 0.25) => /** @type {Zone[]} */ ([
  { near: rectD(r), within: 0.3, ground: 'slabs', amount: 1, modeAmount: 1, wobble },
  { near: rectD(r), within: 0.3, colour: 0xcdcbc3, amount: 0.72, modeAmount: 0, wobble },
]);

/** The recipe: the lawn's whole 120 m square, edge to edge. */
export const CLOCKBEND_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('slabs'), // the one pattern tile is flagstones; the lawn, street and sand are painted calm (mode 0.14) so only their grain shows, and only the paving shows joints
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 1024, // 12 cm a texel: the pavements' edges and the kerb stay crisp (the joints themselves come from the tile)
  seed: 41,
  colours: Object.freeze([0x8fac73, 0x869f68, 0x9ab67b, 0x809d63]), // the lawn's own green (P.LOOK.lawn) and its near neighbours, lifted a little so the picture is as bright as before (the painted grain darkens it)
  paths: P.PATHS,
  trees: TREES,
  water: (/** @type {number} */ x, /** @type {number} */ z) => rectD(POND)(x, z),
  defaults: false,
  zones: /** @type {Zone[]} */ ([
    { near: () => -9, within: 1, colour: 0x7f9c63, amount: 0, modeAmount: 1, mode: 0.14 }, // the whole floor is calm by default: grass is not flagstone
    { near: 'noise', scale: 6, within: 0.62, ground: 'turf', amount: 0.3, modeAmount: 0 }, // fresher, mown patches
    { near: (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...P.LAWNS.map((l) => rectD(l)(x, z))), within: 1.5, ground: 'turf', amount: 0.4, modeAmount: 0, wobble: 1.5 }, // the two park lawns, mown
    { near: 'tree', within: 1.5, ground: 'litter', amount: 0.7, modeAmount: 0, wobble: 0.5 }, // fallen leaves round the plane trees
    { near: 'water', within: 1.1, from: 0.1, ground: 'moss', amount: 0.55, modeAmount: 0, wobble: 0.5 }, // the pond's damp edge
    { near: 'path', within: 0.45, from: 0.05, colour: 0xa7a89c, amount: 0.25, modeAmount: 0, wobble: 0.3 }, // a pale stone-dust verge along the paths
    ...slabsIn(PAVING), ...slabsIn(WALK, 0.15), ...slabsIn(P.CLOCK_COURT, 0.2), ...slabsIn(P.MARKET_HALL, 0.2),
    { near: rectD(ROAD), within: 0.25, colour: 0x575d61, amount: 1, modeAmount: 1, mode: 0.12, wobble: 0.15 }, // the street's tarmac, fine-grained
    { near: rectD(SHORE), within: 0.4, ground: 'sand', amount: 0.9, modeAmount: 1, mode: 0.14, wobble: 0.3 }, // the foreshore's sand
  ]),
  key: 'clockbend',
});

/** Paints the lawn (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is no lawn. */
export function paintClockbendGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...CLOCKBEND_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

const SOLID = P.clockbendColliders();
const PARK = Object.freeze({ minX: -43, maxX: 43, minZ: -37, maxZ: -10.5 });
/** The dressing's places: park lawn only, never on a path, a collider, the paved court, the walk, the pond kerb or the water. Same every time. */
export function clockbendDressingPlacements() {
  return dressingPlacements({
    box: PARK, seed: 53, tufts: 28, stones: 14, pebbles: 30,
    paths: P.PATHS, trees: TREES,
    water: (x, z) => P.inWater(x, z) ? -1 : rectD(POND)(x, z) - 0.2,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || rectGap(WALK, x, z) < r + 0.3 || rectGap(P.CLOCK_COURT, x, z) < r + 0.3 || rectGap(POND, x, z) < 0.7 + r || rectGap(P.MARKET_HALL, x, z) < 0.5 + r,
  });
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintClockbendGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: clockbendDressingPlacements(), seed: 53, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
