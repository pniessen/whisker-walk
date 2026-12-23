// Tumbleford, the look pass: the painted ground (the shared nature kit's ground, src/world/natureground.js; lazy, with stage b). The 120 m sand plane keeps its mesh; its material is swapped for the kit's
// painted sand, read by world x and z, so the plain is no longer one pale flat colour with hard ribbon seams: warm wind-rippled sand in broad belts, darker dust-orange hollows, Main Street's trodden dust and
// the trails' packed earth painted into it with soft worn verges, the corral's hoof-trodden floor, the cactus garden's rocky red earth, the lookout's pale rise, the arroyo's grey gravel bed with dark banks,
// darker sand at every wall's foot, and dry straw-coloured scrub belts out toward the fences. Then half-sunk stones, pebbles and dry bunch-grass tufts in the life (one draw). No light, no collider, nothing moves.
// Made at build (HIGH: no tier is known yet); the life sets the tier (LOW: less grain and half the dressing; LITE: the colours only, no dressing).
import * as P from './tumblefordplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { propColliders } from './tumblefordtown.js';
import { createTumblefordPlants } from './tumblefordplants.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = P.TUMBLEFORD_BOUNDS, H = 60; // the drawn plane is 120 m square
const keep = (/** @type {string} */ role) => P.PATHS.filter((g) => g.role === role).map((g) => Object.freeze({ w: g.w, segs: g.segs }));
/** The trodden ways as the kit's paths (the boardwalk keeps its plank ribbon; the arroyo is its own gravel zone). */
export const TUMBLEFORD_PATH_GROUPS = Object.freeze([...keep('street'), ...keep('trail'), ...keep('longtrail')]);
const STREET = keep('street'), BED_Z = P.PATHS.find((g) => g.role === 'arroyo')?.segs[0][1] ?? 37;
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(r.minX - x, x - r.maxX), dz = Math.max(r.minZ - z, z - r.maxZ);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
};
const ROOMS = P.BUILDINGS.map((b) => ({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 }));
const CORRAL = { minX: P.CORRAL.x - P.CORRAL.w / 2, maxX: P.CORRAL.x + P.CORRAL.w / 2, minZ: P.CORRAL.z - P.CORRAL.d / 2, maxZ: P.CORRAL.z + P.CORRAL.d / 2 };
const DEPOT = { minX: P.DEPOT.x - P.DEPOT.w / 2, maxX: P.DEPOT.x + P.DEPOT.w / 2, minZ: P.DEPOT.z - P.DEPOT.d / 2, maxZ: P.DEPOT.z + P.DEPOT.d / 2 };
/** Distance to the nearest wall's foot: the three buildings, the Depot platform, the tank (negative: inside). */
const wallGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...ROOMS.map((r) => rectGap(r, x, z)), rectGap(DEPOT, x, z), Math.hypot(x - P.TANK.x, z - P.TANK.z) - P.TANK.r);
/** How far inside the fences (negative past them): the scrub belts thicken toward the edge. */
const edgeIn = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(x - B.minX, B.maxX - x, z - B.minZ, B.maxZ - z);
const lineGap = (/** @type {readonly { w: number, segs: readonly (readonly number[])[] }[]} */ groups, /** @type {number} */ x, /** @type {number} */ z) => {
  let d = Infinity;
  for (const g of groups) for (const [ax, az, bx, bz] of g.segs) {
    const l = (bx - ax) ** 2 + (bz - az) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)) : 0;
    d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) - g.w / 2);
  }
  return d;
};

/** The recipe: the 120 m floor, edge to edge (zones in this place's own sands; the trails are painted last, so they are the calmest strips). */
export const TUMBLEFORD_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('sand'),
  box: Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H }),
  size: 512, // 23 cm a texel: the zones are metres wide; the ripples and the grit are the repeating tile's
  seed: 37,
  colours: Object.freeze([0xc19a64, 0xcca670, 0xb48c5a, 0xd2ae7c]),
  angle: 0.6, // the ripple crests lie across the westerly wind
  defaults: false,
  paths: TUMBLEFORD_PATH_GROUPS,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, within: 1, colour: 0xb88d5c, amount: 0, mode: 0.25, wobble: 0 }, // the base: warm sand, the ripples a little turned down
    { near: 'noise', scale: 26, within: 0.45, colour: 0xb38556, amount: 0.35, mode: 0.3, modeAmount: 0.4 }, // broad dust-orange belts
    { near: 'noise', scale: 12, within: 0.5, colour: 0xc9a674, amount: 0.22, mode: 0.45, modeAmount: 0.7, wobble: 2 }, // pale wind-laid drifts, the ripples clearest
    { near: 'noise', scale: 6, within: 0.3, colour: 0xa98a62, amount: 0.25, mode: 0.2, modeAmount: 0.5 }, // small darker crusted patches
    { near: (x, z) => -edgeIn(x, z), from: -10, within: 8, ground: 'straw', colour: 0xa89660, amount: 0.55, modeAmount: 0.6, wobble: 3 }, // dry scrub ground toward the fences
    { near: (x, z) => rectGap(P.CACTUS_GARDEN, x, z), from: 0, within: 3, ground: 'redEarth', colour: 0xa8744c, amount: 0.6, modeAmount: 0.6, wobble: 1.8 }, // the cactus garden's rocky red earth
    { near: (x, z) => Math.hypot(x - P.LOOKOUT.x, z - P.LOOKOUT.z) - 3.5, from: 0, within: 5, colour: 0xd2b282, amount: 0.5, mode: 0.2, wobble: 1.5 }, // the lookout's pale wind-scoured rise
    { near: (x, z) => rectGap(CORRAL, x, z), from: -1, within: 1.6, ground: 'packedEarth', colour: 0x9e8058, amount: 0.7, modeAmount: 0.7, wobble: 0.8 }, // the corral's hoof-trodden floor
    { near: (x, z) => Math.abs(z - BED_Z) - P.ARROYO.width / 2, from: 0.2, within: 1.4, colour: 0x8f7454, amount: 0.65, mode: 0.3, wobble: 0.6 }, // the arroyo's dark crumbly banks
    { near: (x, z) => Math.abs(z - BED_Z) - P.ARROYO.width / 2, from: -0.2, within: 0.6, ground: 'scree', colour: 0x9a8e78, amount: 0.85, mode: 1, modeAmount: 0.8, wobble: 0.5 }, // the bed: grey gravel and bedded stones
    { near: (x, z) => wallGap(x, z), from: 0, within: 1.6, colour: 0xa88660, amount: 0.45, mode: 0.2, wobble: 0.4 }, // darker sand blown against every wall's foot
    { near: 'path', from: 0.1, within: 1.6, colour: 0xbb9564, amount: 0.4, mode: 0.25, wobble: 0.6 }, // the worn verge beside the trails
    { near: 'path', from: -0.1, within: 0.7, colour: 0xb58e60, amount: 0.75, mode: 0.12, wobble: 0.35 }, // the trails: packed sand, calm
    { near: (x, z) => lineGap(STREET, x, z), from: -0.4, within: 1.2, ground: 'packedEarth', colour: 0xa98660, amount: 0.8, modeAmount: 0.5, wobble: 0.6 }, // Main Street: trodden dust, wheel-worn
    { near: (x, z) => Math.abs(Math.abs(z - STREET[0].segs[0][1]) - 1.6) - 0.35, from: -0.2, within: 0.5, colour: 0x9a7a54, amount: 0.3, mode: 0.12, wobble: 0.2 }, // two faint wagon ruts down the street
  ]),
  key: 'tumbleford',
});

/** The sand plane: the 120 m square, found by what it is (builder.js ground()). */
const plane = (/** @type {import('three').Scene} */ scene) => /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => c.userData.ground === true && /** @type {import('three').Mesh<import('three').PlaneGeometry>} */ (c).geometry?.parameters?.width === 120));

/** Paints the plane. Returns the kit's handle, or null when there is none. */
export function paintTumblefordGround(/** @type {import('three').Scene} */ scene) {
  const sand = plane(scene);
  return sand ? makePaintedGround({ ...TUMBLEFORD_GROUND_RECIPE, onto: sand, grain: 0.55 }) : null;
}

/** The dressing's places: sandstone stones and pebbles, dry bunch-grass tufts; thicker at the trails' edges and the wall feet; never on a trail, on a collider, in the corral or on the Depot. Same every time. */
export function tumblefordDressingPlacements() {
  const solid = [...P.tumblefordColliders(), ...propColliders()];
  return dressingPlacements({
    box: { minX: B.minX + 1, maxX: B.maxX - 1, minZ: B.minZ + 1, maxZ: B.maxZ - 1 },
    seed: 61, tufts: 70, stones: 40, pebbles: 150,
    paths: [...TUMBLEFORD_PATH_GROUPS, ...keep('boards')], walls: (x, z) => wallGap(x, z), edge: 0.6,
    avoid: (x, z, r) => solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || rectGap(CORRAL, x, z) < r + 0.6 || rectGap(DEPOT, x, z) < r + 0.6 || Math.abs(z - BED_Z) < P.ARROYO.width / 2 + r || Math.abs(z - P.SIDING.z) < 1.4 + r || Math.hypot(x - P.TUMBLEFORD_SPAWN.x, z - P.TUMBLEFORD_SPAWN.z) < 2.5,
  });
}
export const SANDSTONE = Object.freeze([0xa8784f, 0xc29a6c, 0x8f6a4e, 0xd0aa7c, 0x7f5c44, 0xb48c64]);
export const DRY_TUFTS = Object.freeze([0xb5a35e, 0xa39560, 0x8d9560, 0xc2b27a, 0x9a9a58]);

/** Wraps the life's maker so the painted ground gets the life's tier, and its stones, tufts and plants come and go (and sway) with the life. @template {{ group: import('three').Object3D, dispose: () => void, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void }} L @template {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} C @param {(ctx: C) => L} createLife @param {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintTumblefordGround>>>} painted */
export function withTumblefordGround(createLife, painted) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx?.tier), paint = painted.get(ctx?.scene) ?? null;
    paint?.setTier(tier);
    const dress = makeGroundDressing({ placements: tumblefordDressingPlacements(), colours: SANDSTONE, tuftColours: DRY_TUFTS, seed: 61, tier, reducedMotion: !!ctx?.reducedMotion });
    const plants = createTumblefordPlants({ tier, reducedMotion: !!ctx?.reducedMotion });
    life.group.add(dress.object, plants.object); // ride in the life group, as the animals do
    const step = life.update, done = life.dispose;
    life.update = (dt, t, cat) => { step.call(life, dt, t, cat); plants.update(t, cat); };
    life.dispose = () => { plants.dispose(); dress.dispose(); paint?.dispose(); done.call(life); };
    return life;
  };
}
