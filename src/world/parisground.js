// The Zinc Quays: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The lawn (paris.js: the garden, the towpath, the river bed) keeps its mesh; its
// material is swapped for the kit's painted floor, read by world x and z, so it costs no new draw: raked warm gravel in the carousel garden (fine and calm, no big pebbles, a few grass-tufted patches), edge-to-edge
// flagstones on the towpath with damp green at the river wall and the parapet's foot, a damp mossy ring and wet stones round the pond, leaf litter under the plane trees (a plane sheds big pale leaves and bark
// flakes onto gravel), scree at the wall feet, trodden earth at the path edges. Then ONE merged mesh of a few tufts, half-sunk stones and pebbles in the life (thicker at the path edges, the wall feet and the
// tree feet; warm limestone tones, not grey), about 2,300 triangles. The paint is made at build (no tier is known yet: HIGH); the life sets the tier (LOW: half the dressing; LITE: colours only, none).
import * as P from './parisplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const BOX = Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }); // the lawn is builder.ground(120)
const TREES = P.planeTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(40 * t.s) / 100 }));
const GRAVEL = [0xdacda8, 0xd0c39c, 0xe0d4b0, 0xcbbd96]; // the raked gravel's own palette: the old tint's warm cream, in four tones // the raked gravel's own palette: the old tint's warm cream, in four tones
const absZ = (/** @type {number} */ z, /** @type {number} */ at) => Math.abs(z - at);
/** Metres past the garden's gravel (negative inside it): the whole carousel garden, edge to edge. */
const toGarden = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(Math.abs(x) - 43, absZ(z, -25) - 12);
/** Metres past the towpath's flagstones (negative inside): the strip between the parapet and the quay's front wall. */
const toTowpath = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(Math.abs(x) - 43, absZ(z, 4.75) - 2.9);

/** The recipe: the lawn's whole 120 m square, edge to edge. */
export const PARIS_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('packedEarth'), // fine, calm gravel: the pattern is faint grit, no big pebbles
  box: BOX,
  size: 768, // 16 cm a texel
  seed: 41,
  colours: GRAVEL,
  paths: P.PATHS,
  walls: (/** @type {number} */ x, /** @type {number} */ z) => Math.min(absZ(z, P.NORTH_WALL.z) - 0.4, absZ(z, P.PARAPET.z) - 0.35, P.LEVELS.quayEdgeZ - z), // the north wall, the parapet, the quay's front wall
  water: (/** @type {number} */ x, /** @type {number} */ z) => Math.min(Math.max(P.RIVER.minZ - z, z - P.RIVER.maxZ), Math.hypot(x - P.POND.x, z - P.POND.z) - P.POND.r), // the river and the pond
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: () => -5, within: 1, colour: GRAVEL[0], amount: 0, mode: 0.03, modeAmount: 1 }, // the raking is calm all over: grit only, no cracks (the zones below set their own texture)
    { near: 'noise', scale: 7, within: 0.62, ground: 'meadow', amount: 0.4, modeAmount: 0.3 }, // the grass that has crept into the gravel
    { near: 'noise', scale: 3.4, within: 0.7, colour: 0xc6b58a, amount: 0.3, modeAmount: 0 }, // darker, damper raking
    { near: toTowpath, within: 0.6, ground: 'slabs', amount: 0.9, wobble: 0.2 }, // the towpath: cobbled stone edge to edge
    { near: toTowpath, within: 0.6, colour: 0xe0d0aa, amount: 0.55, modeAmount: 0, wobble: 0.2 }, // in the quay's warm stone, as bright as it was
    { near: (x, z) => -Math.min(toGarden(x, z), toTowpath(x, z)), from: -1.5, within: -0.2, ground: 'meadow', amount: 0.9, wobble: 1.5 }, // warm grass out past the garden's and the towpath's ends
  ]),
  key: 'paris',
});

/** Paints the lawn (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is no lawn. */
export function paintParisGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...PARIS_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

const WARM_STONES = [0xb9ab8c, 0xa89b80, 0xc7bba0, 0x9c917a, 0xb0a48a, 0xd0c4a8]; // limestone and river cobble in the gravel's own warmth
const WARM_TUFTS = [0x88a85a, 0x9aa764, 0x7aa05c, 0xb2a46a, 0x6f9a4e];
/** @type {{ x: number, z: number, r: number }[] | null} */ let solid = null;
/** The dressing's places: a few tufts, stones and pebbles on the garden's gravel, never on a path, a collider, the pond or the carousel's ring. Same every time. */
export function parisDressingPlacements() {
  solid ??= P.quaysColliders();
  const S = solid;
  return dressingPlacements({
    box: { minX: -39, maxX: 39, minZ: -34.5, maxZ: -13.4 },
    seed: 53, tufts: 20, stones: 24, pebbles: 120,
    paths: P.PATHS, walls: PARIS_GROUND_RECIPE.walls, trees: TREES, water: PARIS_GROUND_RECIPE.water,
    avoid: (x, z, r) => S.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || Math.hypot(x - P.CAROUSEL.x, z - P.CAROUSEL.z) < P.CAROUSEL.r + 1 + r,
  });
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintParisGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: parisDressingPlacements(), seed: 53, tier, reducedMotion: !!ctx.reducedMotion, colours: WARM_STONES, tuftColours: WARM_TUFTS });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
