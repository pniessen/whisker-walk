// TEMPLE GARDEN (Stillwater Garden): THE PAINTED FLOOR (a look pass). The 120 m lawn gets the nature kit's painted ground (natureground.js, as the Secret Garden's gardenground.js):
// a calm, close-mown autumn lawn with soft patches, the gate court's pale gravel, the raked-sand corner's sand, the moss garden's deep moss, bamboo litter in the grove, damp earth at the pond's
// rim and moss along the wall's foot, and every path painted in as packed gravel (no ribbon laid on top). The dressing (a few tufts, stones and pebbles, all under 0.3 m, so no colliders) keeps off
// the paths, the water, the raked sand, the solid things and the gate. Look only: no words, no new object a visitor could read as anything but ground. Part of the lazy stage b chunk.
import { makePaintedGround, makeGroundDressing, dressingPlacements } from './natureground.js';
import { rectDist } from './dressing.js';
import * as P from './templegardenplan.js';
import { tierName } from './naturegroundpaint.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */

/** The lawn's name in the scene (templegarden.js names it; the stage paints it). */
export const TG_LAWN = 'templegarden:ground';
const H = 60; // the 120 m lawn, edge to edge
const WX = P.TEMPLEGARDEN_BOUNDS.maxX + P.WALL.off, WZ = P.TEMPLEGARDEN_BOUNDS.maxZ + P.WALL.off; // the mud wall's line
const wallGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(WX - Math.abs(x), WZ - Math.abs(z)) - P.WALL.t / 2;
const court = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - P.ZONES[0].x, (z - P.ZONES[0].z) * 0.7) - 4.5; // the gate court's gravel, wider east-west
const pond = (/** @type {number} */ x, /** @type {number} */ z) => rectDist(P.POND, x, z);
/** The painted paths: every walk but the stone crossing (its stones stand in the water). */
export const TG_PATHS = Object.freeze(P.PATHS.filter((_, i) => i !== 4).map((g) => Object.freeze({ w: g.w, segs: g.segs })));
const LOOP = Object.freeze([P.PATHS[3]]); // the pond loop: earthier than the gravel walks
const TREES = Object.freeze([{ x: P.MAPLE.x, z: P.MAPLE.z, r: 1.4 * P.MAPLE.s }, ...P.PINES.map((p) => ({ x: p.x, z: p.z, r: 1.6 * p.s }))]);

/** The recipe: one calm lawn with the garden's places painted in (the zones run in order, the last on top). */
export function templegardenGroundRecipe() {
  return {
    ground: /** @type {const} */ ('meadow'),
    box: Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H }),
    size: 1024,
    seed: 71,
    colours: Object.freeze([0x6f8f55, 0x7a9a5c, 0x68874f, 0x82a062]),
    defaults: false,
    walls: wallGap,
    trees: TREES,
    paths: TG_PATHS,
    water: pond,
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 9, within: 0.5, colour: 0x5d7f48, amount: 0.24, modeAmount: 0, wobble: 3 }, // deeper, shaded patches
      { near: 'noise', scale: 6, within: 0.56, colour: 0x93a466, amount: 0.22, modeAmount: 0, wobble: 2 }, // sun-dried, autumn-gold patches
      { near: 'wall', from: 0, within: 2.2, ground: 'moss', amount: 0.4, modeAmount: 0.3, wobble: 0.8 }, // moss at the wall's foot, in its shade
      { near: (x, z) => rectDist(P.GROVE, x, z), from: -1, within: 2.5, ground: 'litter', colour: 0x8a8450, amount: 0.55, modeAmount: 0.5, wobble: 1.2 }, // the grove floor: fallen bamboo leaves
      { near: 'tree', from: 0.2, within: 2, ground: 'litter', amount: 0.45, modeAmount: 0.45, wobble: 0.6 }, // needles and maple leaves under the trees
      { near: pond, from: 0, within: 1.4, ground: 'mud', colour: 0x5e5a40, amount: 0.5, modeAmount: 0.3, wobble: 0.5 }, // the damp rim at the water
      { near: (x, z) => rectDist(P.MOSS, x, z), from: -0.4, within: 1.6, ground: 'moss', colour: 0x5e8a48, amount: 0.9, modeAmount: 0.6, wobble: 1 }, // the moss garden: deep, soft moss
      { near: court, from: -1.5, within: 1.5, ground: 'shingle', colour: 0xcbc3ac, amount: 0.85, mode: 0.25, wobble: 0.8 }, // the gate court's raked gravel
      { near: (x, z) => rectDist(P.SAND, x, z), from: -0.3, within: 0.5, ground: 'sand', colour: 0xddd4ba, amount: 0.95, mode: 0.12, wobble: 0.2 }, // the raked sand (the rake lines are the stage's)
      { near: 'path', from: 0.1, within: 0.5, colour: 0x5f7f47, amount: 0.25, modeAmount: 0.3, wobble: 0.3 }, // the lawn a little lusher along the walks
      { near: 'path', from: -0.1, within: 0.25, ground: 'shingle', colour: 0xbdb49b, amount: 0.92, mode: 0.16, wobble: 0.1 }, // the gravel walks
      { near: LOOP, from: -0.1, within: 0.25, ground: 'packedEarth', colour: 0xa8977a, amount: 0.6, mode: 0.2, wobble: 0.15 }, // the pond loop: trodden earth
    ]),
    key: 'templegarden',
  };
}

/** Paints the lawn (the scene's TG_LAWN). Returns the kit's handle, or null when there is no lawn. */
export function paintTemplegardenGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName(TG_LAWN));
  return lawn ? makePaintedGround({ ...templegardenGroundRecipe(), onto: lawn, grain: 0.5 }) : null;
}

const STONE = Object.freeze([0x8d877a, 0x7c776b, 0x9a9282, 0x6f6c62, 0x857d6c]);
const TUFTS = Object.freeze([0x5c7f45, 0x6f8f4e, 0x82995a, 0x4f7240]);

/** The dressing's places: never on a walk, the water, the raked sand, a collider (or the ones the stage adds), the gate's doorstep or the veranda. Same every time. */
export function templegardenDressingPlacements(/** @type {readonly { x: number, z: number, r: number }[]} */ solid) {
  const B = P.TEMPLEGARDEN_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 0.6, maxX: B.maxX - 0.6, minZ: B.minZ + 0.6, maxZ: B.maxZ - 0.6 },
    seed: 73, tufts: 70, stones: 40, pebbles: 220,
    paths: P.PATHS, walls: wallGap, trees: TREES, edge: 0.7, water: pond,
    avoid: (x, z, r) => rectDist(P.SAND, x, z) < r + 0.3 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3)
      || Math.abs(x - P.VERANDA.x) < P.VERANDA.w / 2 + 1 && Math.abs(z - P.VERANDA.z) < P.VERANDA.d / 2 + 2.2
      || Math.hypot(x - P.GATE.x, z - P.GATE.z) < 3,
  }).map((p) => (p.kind === 'stone' ? { ...p, scale: Math.round((p.scale ?? 1) * 60) / 100 } : p));
}

/** The dressing, laid with the stage's static scenery (draw time, inside its withLocalUuids); the life only hides it on the lightest tier and sways its tufts. */
export function dressTemplegardenGround(/** @type {import('three').Scene} */ scene, /** @type {readonly { x: number, z: number, r: number }[]} */ solid) {
  const dress = makeGroundDressing({ placements: templegardenDressingPlacements(solid), colours: STONE, tuftColours: TUFTS, seed: 73 });
  dress.object.name = 'templegarden:dressing';
  scene.add(dress.object);
  return dress;
}

/** Sets the painted ground's tier (known only here) and hides the dressing on the lightest one: the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withTemplegardenGround(/** @type {T} */ life, /** @type {{ tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintTemplegardenGround>} */ painted, /** @type {ReturnType<typeof dressTemplegardenGround> | null} */ dress) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  if (dress) dress.object.visible = tierName(tier) !== 'lite';
  const done = life.dispose;
  life.dispose = () => { painted?.dispose(); done.call(life); };
  return life;
}
