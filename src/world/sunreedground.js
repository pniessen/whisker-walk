// Sunreed: the painted ground (the shared nature kit's ground, src/world/natureground*.js). The 120 m lawn (sunreed.js) keeps its mesh; its material is swapped for the kit's painted ground, read by
// world x and z, so it lies on the sand's slope with no new draw. One floor edge to edge: a dry riverbank meadow (sun-bleached grass, pale where it thins) giving way to wind-rippled sand to the west,
// fine gravel and pale pans on the high sand, grit and drifted sand at the wall's foot, damp dark earth and a green fringe at the river, packed earth round the grain yard and the market, the bean
// fields a fresher green and the two paths trodden calm (the paths are painted here, so the old flat path strips are gone). Then one merged mesh of half-sunk sandstone, pebbles and dry tufts in the life.
// The paint is made at build (no tier is known yet, so HIGH); the life sets the tier (LOW: one grain sample; LITE: the colours only, no dressing).
import * as P from './sunreedplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
const FIELDS = P.BEAN_FIELDS;
const fieldGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...FIELDS.map((f) => rectGap(f, x, z)));
const storeGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...P.STORES.map((s) => Math.hypot(x - s.x, z - s.z) - s.r));
/** The river's edge: negative inside the river (x past the reed bank), the kit's water distance. */
const riverGap = (/** @type {number} */ x) => P.RIVER.minX - 0.4 - x;

/** The main path from the market up the sand to the lookout (the part that crosses sand). */
const SAND_PATH = Object.freeze([Object.freeze({ w: 2.4, segs: Object.freeze([Object.freeze([-8, -0.37, -19, -2]), Object.freeze([-19, -2, -38, -14])]) })]);
/** A smooth blotchy field in 0..1 at about 1/k metres (sums of sines: no table, no random). */
const blot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => 0.5 + 0.25 * Math.sin(x * k + Math.sin(z * k * 0.7) * 1.6) + 0.25 * Math.sin(z * k * 1.3 - Math.cos(x * k * 0.9) * 1.4);
/** Pushes a field out of the grass: 0 on the sand, rising across the green. */
const sandOnly = (/** @type {number} */ x) => Math.max(0, x + 10) * 0.12;

/** The recipe: the lawn's whole 120 m square, edge to edge. */
export const SUNREED_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 512, // 23 cm a texel: the zones are metres wide and soft; the grain and the ripples are the repeating tile's
  seed: 41,
  colours: Object.freeze([0x96ad5b, 0xa1b35f, 0x8da755, 0xacb568]), // the plan's bank grass, bleached and varied
  angle: 0.2, // the sand's ripple crests run nearly north-south, across the westerly wind
  defaults: false, // this place's own zones, below, in its own colours
  paths: P.PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 9, within: 0.62, colour: 0xb4b66c, amount: 0.18, modeAmount: 0 }, // sun-bleached patches of grass
    { near: (x, z) => blot(x - 17, z, 0.45) + Math.max(0, -6 - x) * 0.2, from: 0.45, within: 0.72, ground: 'turf', amount: 0.3, modeAmount: 0, wobble: 1 }, // fresher tussocks, on the grass only
    { near: (x) => x + 8, from: -3, within: 5, ground: 'sand', colour: 0xffeecb, amount: 1, wobble: 3.5 }, // the green gives out to sand
    { near: (x) => x + 8, from: -8, within: 4, ground: 'sand', amount: 0.35, wobble: 3 }, // ripples reach a little way into the bank grass
    { near: 'noise', scale: 7, within: 0.66, colour: 0xf0dcb0, amount: 0.45, modeAmount: 0, wobble: 2 }, // pale wind-swept pans
    { near: (x, z) => 1 - blot(x, z, 0.5) + sandOnly(x), from: 0.2, within: 0.34, ground: 'scree', amount: 0.3, wobble: 0.8 }, // gravel strewn in the sand only
    { near: (x, z) => blot(x + 40, z, 0.18) + sandOnly(x), from: 0.45, within: 0.75, colour: 0xd9b782, amount: 0.3, modeAmount: 0, wobble: 2 }, // an ochre stain in the hollows
    { near: (x) => x - P.WALL.x - 0.5, within: 3.2, ground: 'scree', amount: 0.8, wobble: 1.4 }, // grit and rubble at the wall's foot
    { near: (x) => x - P.WALL.x + 0.5, from: 0, within: 2.5, colour: 0xeed8a8, amount: 0.7, modeAmount: 0, wobble: 2 }, // sand drifted over beyond the wall
    { near: (x) => riverGap(x), from: 6, within: 1.5, colour: 0x8f9a56, amount: 0.5, modeAmount: 0, wobble: 1.4 }, // a greener, wetter bank
    { near: (x) => riverGap(x), from: 0.6, within: 3, colour: 0x9c9c62, amount: 0.8, mode: 0.3, wobble: 0.9 }, // damp dark earth at the water
    { near: (x) => riverGap(x), from: -0.1, within: 0.7, ground: 'mud', amount: 0.85, wobble: 0.4 }, // the wet silt edge
    { near: (x, z) => fieldGap(x, z), from: 0, within: 1.6, colour: 0x7fa04e, amount: 0.8, modeAmount: 0.3, wobble: 0.7 }, // the bean fields, a fresher green
    { near: (x, z) => Math.hypot(x - P.GRAIN_YARD.x, z - P.GRAIN_YARD.z) - P.GRAIN_YARD.r, from: -1, within: 1.5, ground: 'packedEarth', colour: 0xb89a62, amount: 0.75, wobble: 1 }, // the grain yard, trodden
    { near: (x, z) => storeGap(x, z), within: 1.2, ground: 'packedEarth', amount: 0.55, wobble: 0.5 }, // dust at the stores' feet
    { near: (x, z) => rectGap({ minX: 4, maxX: 12, minZ: 3, maxZ: 15.5 }, x, z), within: 2, ground: 'packedEarth', colour: 0xb69a64, amount: 0.65, wobble: 1 }, // the market's trampled floor
    { near: (x, z) => Math.hypot(x - P.WELL.x, z - P.WELL.z) - 1.2, within: 2, ground: 'dampSand', amount: 0.55, wobble: 0.7 }, // a dark wet ring at the well
    { near: 'path', from: 0.1, within: 1.5, colour: 0xcdb680, amount: 0.3, modeAmount: 0.2, wobble: 0.6 }, // the worn, swept verge
    { near: 'path', from: -0.2, within: 0.3, colour: 0xe8d49c, amount: 0.95, mode: 0.1, wobble: 0.25 }, // the paths: packed, calm and the clearest strip
    { near: SAND_PATH, from: -0.2, within: 0.3, colour: 0xa87c3c, amount: 0.95, mode: 0.1, wobble: 0.25 }, // the same path up on the sand: paler, as dry packed sand is
  ]),
  key: 'sunreed',
});

/** Paints the lawn (the 120 m plane). Returns the kit's handle, or null when there is none. */
export function paintSunreedGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh<import('three').PlaneGeometry>} */ (c).isMesh && c.userData.ground && /** @type {import('three').Mesh<import('three').PlaneGeometry>} */ (c).geometry.parameters?.width === 120));
  return lawn ? makePaintedGround({ ...SUNREED_GROUND_RECIPE, onto: lawn, grain: 0.3 }) : null;
}

const SOLID = P.pyramidsColliders();
const BOUNDS = P.SUNREED_BOUNDS;
const onDeck = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => P.RIVER.decks.some((d) => x > d.minX - m && x < d.maxX + m && z > d.minZ - m && z < d.maxZ + m);
/** The dressing's places: sandstone, pebbles and dry tufts, thicker at the path edges; never on a path, a collider, a bean field, the yard, the river or a jetty. Same every time. */
export function sunreedDressingPlacements() {
  return dressingPlacements({
    box: { minX: BOUNDS.minX + 2, maxX: P.RIVER.minX - 1, minZ: BOUNDS.minZ + 2, maxZ: BOUNDS.maxZ - 2 },
    seed: 43, tufts: 22, stones: 30, pebbles: 100, edge: 0.5,
    paths: P.PATHS, water: (x) => riverGap(x), heightAt: P.sandY,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || fieldGap(x, z) < 0.6 || Math.hypot(x - P.GRAIN_YARD.x, z - P.GRAIN_YARD.z) < P.GRAIN_YARD.r || onDeck(x, z, 1.5) || P.pathGap(x, z) < r + 0.2,
  });
}
export const SUNREED_STONES = Object.freeze([0xc9ad7c, 0xb89a6c, 0xd4ba8a, 0xa88a60, 0xdcc698, 0x9a7e58]);
export const SUNREED_TUFTS = Object.freeze([0xaaa466, 0x93a05a, 0xbcae72, 0x9c9a58]);

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withSunreedGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintSunreedGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: sunreedDressingPlacements(), colours: SUNREED_STONES, tuftColours: SUNREED_TUFTS, seed: 43, tier, reducedMotion: !!ctx.reducedMotion, heightAt: P.sandY });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
