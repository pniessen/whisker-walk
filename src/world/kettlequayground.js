// Kettle Quay: the painted ground (the shared nature kit's ground, src/world/natureground*.js). The old floor was flat sheets: the lawn's flagstone, one cream slab for the quay, 4 m chequers of
// terracotta on the roofs, sand strips for the paths. Now ONE colour map paints them all, read by world x and z: the lawn's mesh and the stage's merged ground sheets share one painted material
// (no new draw call). Worn warm paving with faint flagstones in the lanes and a wet, darker kerb along the water; trodden earth and plane-leaf litter in the tea garden; sun-faded terracotta on
// the roofs with a darker ridge row every 8 m; a dusty, mossy foot at every wall; a darker verge and a pale, calm, clear path. The washing steps keep their tread lines. Then one merged mesh
// of weed tufts, half-sunk stones and pebbles in the life (thicker at wall feet and path edges; never on a path, a collider, a plate, a riser or the water).
// The paint is made at build (the tier is not known yet: HIGH); the life sets the tier (LOW: one grain sample and half the dressing; LITE: the colours only, no dressing). No light, no collider,
// no random number, no motion: reduced motion is the same picture. Part of the lazy stage (kettlequaystageb.js).
import * as R from './istanbulcatsplan.js';
import { hash01 } from './hashmath.js';
import * as P from './kettlequayplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {import('./naturegroundmat.js').TierLike} TierLike */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */
const rectGap = (/** @type {Rect} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
const box = (/** @type {{ x: number, z: number, w: number, d: number }} */ b) => ({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 });

/** A smooth value noise, 0 to 1, in blobs about 4 m across (hash lattice, no random number). */
const lat = (/** @type {number} */ a, /** @type {number} */ b) => hash01(a, b, 77);
const blot = (/** @type {number} */ x, /** @type {number} */ z) => {
  const gx = x / 4 + 100, gz = z / 4 + 100, x0 = Math.floor(gx), z0 = Math.floor(gz), u = (gx - x0) ** 2 * (3 - 2 * (gx - x0)), v = (gz - z0) ** 2 * (3 - 2 * (gz - z0));
  return lat(x0, z0) * (1 - u) * (1 - v) + lat(x0 + 1, z0) * u * (1 - v) + lat(x0, z0 + 1) * (1 - u) * v + lat(x0 + 1, z0 + 1) * u * v;
};
const inRect = (/** @type {Rect} */ r, /** @type {number} */ x, /** @type {number} */ z) => rectGap(r, x, z) === 0;

const T = R.TERRACES, S = R.STEPS, G = R.GARDEN, Q = R.QUAY;
const GARDEN_BOX = box(G), STEPS_BOX = box({ x: S.x, z: S.z, w: S.w, d: S.d }), BLOCK_BOXES = R.BLOCKS.map(box);
const TREES = R.gardenTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(40 * t.s) / 100 }));
const PARAPET_X = [T.minX + 0.15, T.maxX - 0.15];
/** Where each roof band's ridge rows lie (kettlequayland.js's tiledTop: cells about 4 m, a ridge on the north edge of every other row, a hand in from it). */
const RIDGES = P.TERRACE_BANDS.flatMap((b) => {
  const d = Math.abs(b.z1 - b.z0) - 0.1, n = Math.max(1, Math.round(d / 4)), cz = (b.z0 + b.z1) / 2;
  return Array.from({ length: n }, (_, j) => j).filter((j) => j % 2 === 0).map((j) => cz - d / 2 + ((j + 0.5) * d) / n - d / n / 2 + 0.3);
});
/** The roof tiles' courses: a line along every roof every 0.5 m (four texels of the map, so they never beat). */
const COURSES = Array.from({ length: 55 }, (_, k) => T.minZ + 0.5 + k * 0.5);
/** The washing steps' tread lines, 1.2 m apart (as kettlequayland.js's drawSteps lays them). */
const TREADS = Array.from({ length: Math.ceil((S.d - 1.7) / 1.2) }, (_, k) => S.z - S.d / 2 + 1.2 + k * 1.2).filter((z) => z < S.z + S.d / 2 - 0.5);
/** How far (x, z) is from a wall's foot: the house blocks and the roofs' parapets. */
export const wallGap = (/** @type {number} */ x, /** @type {number} */ z) => {
  let d = Math.min(...BLOCK_BOXES.map((b) => rectGap(b, x, z)));
  if (z < -14 && z > T.minZ) d = Math.min(d, Math.abs(x - PARAPET_X[0]), Math.abs(x - PARAPET_X[1]), Math.abs(z + 14.15), Math.abs(z + 24.15), Math.abs(z + 34.15), Math.abs(z - (T.minZ + 0.15)));
  return d;
};

/** The recipe: the walk's whole floor, edge to edge, with a margin. */
export const KETTLEQUAY_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('slabs'),
  box: Object.freeze({ minX: -56, maxX: 56, minZ: -50, maxZ: 46 }),
  size: 896, // 12.5 cm a texel: the zones are metres wide and soft; the tread and ridge lines are traced on their own lines
  seed: 41,
  colours: Object.freeze([0xb8a380, 0xad9877, 0xc0ad89, 0xa39070]),
  paths: R.PATHS,
  walls: wallGap,
  trees: TREES,
  defaults: false,
  patches: 0.7,
  zones: /** @type {Zone[]} */ ([
    { near: () => -9, from: -5, within: 0, amount: 0, mode: 0.32, wobble: 0 }, // open floor: only a faint flagstone (the pattern is dialled down; the roofs, the garden and every path switch it off)
    { near: (x, z) => rectGap(Q, x, z), from: -0.1, within: 0.25, colour: 0xd4c498, amount: 0.92, mode: 0.3, wobble: 0.2 }, // the quay's old paving
    { near: (x, z) => 35.6 - z, from: 0.1, within: 1.9, colour: 0xab9c78, amount: 0.4, mode: 0.36, wobble: 1 }, // the kerb: damp, darker, the joints showing
    { near: (x, z) => rectGap(STEPS_BOX, x, z), from: -0.1, within: 0.25, colour: 0xdacba6, amount: 0.95, mode: 0.12, wobble: 0.2 }, // the washing steps' stone
    { near: (x, z) => rectGap(GARDEN_BOX, x, z), from: -0.1, within: 0.6, colour: 0xf0ddb2, amount: 0.9, mode: 0.06, wobble: 0.7 }, // the tea garden: beaten earth
    { near: (x, z) => (inRect(GARDEN_BOX, x, z) ? (0.66 - blot(x, z)) * 3 : 9), from: 0, within: 0.7, ground: 'meadow', amount: 0.26, mode: 0.06, wobble: 0.3 }, // worn grass patches under the plane trees
    { near: (x, z) => z + 14, from: -0.35, within: 0.1, ground: 'redEarth', amount: 0.85, mode: 0, wobble: 0.1 }, // the roofs: terracotta, sun-faded
    { near: (x, z) => z + 14, from: -0.35, within: 0.1, colour: 0xd89464, amount: 0.43, mode: 0, wobble: 0.1 }, // lifted a little (the old roofs were brighter)
    { near: [{ w: 0.08, segs: COURSES.map((z) => [T.minX + 0.4, z, T.maxX - 0.4, z]) }], from: 0.0, within: 0.12, colour: 0x9a5236, amount: 0.3, mode: 0, wobble: 0.04 }, // the tile courses, 0.5 m apart
    { near: [{ w: 0.32, segs: RIDGES.map((z) => [T.minX + 0.4, z, T.maxX - 0.4, z]) }], from: 0.02, within: 0.3, colour: 0x8a4a34, amount: 0.55, mode: 0, wobble: 0.1 }, // the ridge rows
    { near: 'noise', scale: 5, within: 0.74, colour: 0xd3c5a0, amount: 0.22, modeAmount: 0 }, // sun-bleached patches
    { near: 'noise', scale: 7, within: 0.78, colour: 0x93836a, amount: 0.1, modeAmount: 0 }, // damp, dusty patches
    { near: 'tree', within: 1.7, ground: 'litter', amount: 0.6, wobble: 0.7, mode: 0.05 }, // plane leaves round the trunks
    { near: 'wall', within: 1.0, colour: 0xa89878, amount: 0.4, wobble: 0.6, mode: 0 }, // dust at every wall's foot
    { near: 'wall', from: 0, within: 0.45, ground: 'moss', amount: 0.22, wobble: 0.4, mode: 0 }, // and a little damp green
    { near: 'path', from: 0.05, within: 0.55, colour: 0xa08c66, amount: 0.4, wobble: 0.3, mode: 0.1 }, // the worn verge
    { near: 'path', from: -0.2, within: 0.05, colour: 0xe6d6a8, amount: 0.96, wobble: 0.12, mode: 0 }, // the path: pale, calm, clear
    { near: [{ w: 0.1, segs: TREADS.map((z) => [S.x - S.w / 2 + 0.1, z, S.x + S.w / 2 - 0.1, z]) }], from: 0.0, within: 0.1, colour: 0x98865f, amount: 0.6, mode: 0, wobble: 0.05 }, // the tread lines
  ]),
  key: 'kettlequay',
});

/** Paints the lawn and the stage's ground sheets with one material. Returns a handle (`setTier`, `dispose`), or null when there is no lawn. */
export function paintKettlequayGround(/** @type {import('three').Scene} */ scene) {
  const meshes = /** @type {import('three').Mesh[]} */ (scene.children.filter((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  const lawn = meshes.find((m) => !m.name.startsWith('kettlequay:')), sheets = meshes.find((m) => m.name === 'kettlequay:ground');
  if (!lawn) return null;
  const floor = makePaintedGround({ ...KETTLEQUAY_GROUND_RECIPE, onto: lawn, grain: 0.5 });
  const sheetsBefore = sheets?.material;
  if (sheets) sheets.material = floor.material;
  return {
    setTier: floor.setTier,
    dispose() { if (sheets && sheetsBefore && sheets.material === floor.material) sheets.material = sheetsBefore; floor.dispose(); },
  };
}

const GROUND = P.createKettlequayGround();
const SOLID = R.istanbulCatsColliders();
const PLATE_SPOTS = [R.FISH_CORNER, ...R.ISTANBULCATS_POIS];
/** The ground's height under a dressing piece: the world's own, a hand above the sheet. */
const topAt = (/** @type {number} */ x, /** @type {number} */ z) => GROUND.y(x, z) + 0.012;
/** True where a piece may not stand: a collider, a plate, a riser (the ground jumps), a stair rail, the ferry's berth, the water's edge, inside a house block. */
function avoid(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = R.ISTANBULCATS_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > Q.maxZ - 1.2) return true;
  if (SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3)) return true;
  if (PLATE_SPOTS.some((p) => Math.hypot(x - p.x, z - p.z) < 1.1)) return true;
  if (BLOCK_BOXES.some((b) => rectGap(b, x, z) < r + 0.1)) return true;
  if (x > R.FERRY.x - R.FERRY.w / 2 - 1 && x < R.FERRY.x + R.FERRY.w / 2 + 1 && z > R.FERRY.z - R.FERRY.d / 2 - 1.5) return true;
  if (z > S.z - S.d / 2 - 0.5 && z < S.z + S.d / 2 + 0.5 && Math.abs(Math.abs(x - S.x) - S.w / 2) < 0.7) return true; // the steps' low walls
  const y = GROUND.y(x, z);
  for (const [dx, dz] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (Math.abs(GROUND.y(x + dx, z + dz) - y) > 0.05) return true; // a riser or a ramp's foot
  if (z < -14 && z > T.minZ && wallGap(x, z) < 0.5) return true; // not against a parapet's face
  return false;
}

/** One zone's places: `tufts`, `stones` and `pebbles` in its own rectangle, thicker at wall feet and path edges (same every time). */
function zonePlacements(/** @type {Rect} */ rect, /** @type {number} */ seed, /** @type {number} */ tufts, /** @type {number} */ stones, /** @type {number} */ pebbles) {
  return dressingPlacements({ box: rect, seed, tufts, stones, pebbles, paths: R.PATHS, walls: wallGap, trees: TREES, avoid, heightAt: topAt });
}
/** The dressing's places over the whole walk: the quay, the lane and steps, the garden and the three roofs. About 1,800 triangles on HIGH. */
export function kettlequayDressingPlacements() {
  return [
    ...zonePlacements({ minX: -47, maxX: 47, minZ: 24, maxZ: 35 }, 51, 2, 6, 14),
    ...zonePlacements({ minX: -47, maxX: 0, minZ: -14, maxZ: 24 }, 52, 4, 7, 24),
    ...zonePlacements({ minX: 12, maxX: 47, minZ: -8, maxZ: 24 }, 53, 5, 6, 22),
    ...zonePlacements({ minX: -47, maxX: 47, minZ: -41, maxZ: -14 }, 54, 8, 11, 40),
  ];
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} L */
export function withGround(/** @type {L} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintKettlequayGround>} */ painted) {
  const tier = /** @type {TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: kettlequayDressingPlacements(), seed: 41, tier, reducedMotion: !!ctx.reducedMotion, heightAt: topAt, colours: [0x9a9082, 0x8c8474, 0xa89e8c, 0x7d7668, 0xb0a590], tuftColours: [0x8a9a58, 0x9aa664, 0x7d8e50, 0xb2a46a, 0xa4a05c] });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
