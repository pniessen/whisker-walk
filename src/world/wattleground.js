// WATTLE CREEK: THE PAINTED GROUND (beauty pass: ground texture, round 2). The world's own ground mesh keeps its place (no new draw); its material is swapped for the shared nature kit's painted red
// earth (src/world/natureground*.js, docs/nature-kit/ground.md), read by world x and z over the whole 120 m floor, edge to edge: clods and fine cracks in the red loam, soil that changes from place to
// place (pale wind-drifted dust, dark clay-pan, iron-red, stony "gibber" ground with bedded stones), a pale dry shoulder along the worn track, pale sand in the creek bed, curled-mud silt round the
// billabong and the rock pool, scree at the bluff's foot, litter of bark and gum leaf under the gums, a trodden yard at the Station. Then ONE merged mesh of half-sunk ironstone stones, quartz
// pebbles and a few dry tufts (the kit's dressing), thicker beside the track, never on a path, a collider, a pool, the bluff, the yard or a place of interest. True of dry Australian plain country:
// gibber of ironstone on red loam, rounded quartz in a sandy creek bed, silt that dries and curls, ghost gums that shed bark and leaf.
// Nothing moves (reduced motion is the same picture); no light, no collider, no see-through layer, no random number. Rungs: LOW half the dressing and less grain, LITE the colours only.
import * as P from './wattleplan.js';
import { creekDist } from './wattleland.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = P.WATTLE_BOUNDS, LR = P.LEANING_ROCK, ST = P.STATION, L = P.LOOK;
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
const BLUFF = { minX: LR.x - LR.w / 2, maxX: LR.x + LR.w / 2, minZ: LR.z - LR.d / 2, maxZ: LR.z + LR.d / 2 };
const YARD = { minX: ST.x - ST.yardW / 2, maxX: ST.x + ST.yardW / 2, minZ: ST.z - ST.yardD / 2, maxZ: ST.z + ST.yardD / 2 };
/** How far (x, z) is outside an ellipse pool, in metres (negative inside). */
const poolGap = (/** @type {{ x: number, z: number, rx: number, rz: number }} */ w, /** @type {number} */ x, /** @type {number} */ z) => (Math.hypot((x - w.x) / w.rx, (z - w.z) / w.rz) - 1) * Math.min(w.rx, w.rz);
const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(poolGap(P.BILLABONG, x, z), poolGap(P.ROCK_POOL, x, z));
const GUMS = [...P.ghostGums(), ...P.groveGums()];
const TREES = GUMS.map((g) => ({ x: g.x, z: g.z, r: Math.round(30 * g.s) / 100 }));
/** The three land tracks as the painter's paths (the creek's two lines are drawn as the dry bed); the first starts a metre in, so the painted track ends where the drawn ribbon's rounded end does. */
const PATHS = P.PATHS.slice(0, 3).map((g, i) => (i ? g : { w: g.w, segs: g.segs.map((s, k) => (k ? s : [s[0] + 1.2, s[1], s[2], s[3]])) }));

/** The recipe: the 120 m floor, edge to edge. Colours are the red earth the plan names (LOOK.earth and earthShade), so the plain is as bright as before. */
export const WATTLE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('redEarth'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 768, // 16 cm a texel: the zones are metres wide and soft; the clods and the grain are the repeating tile's
  seed: 41,
  colours: Object.freeze([0x9b543d, 0x864637, 0xa45d41, 0x8c4838]), // a touch darker than LOOK.earth: the kit's pattern and the dust lift it back to the old plain's brightness
  patches: 1,
  defaults: false, // this place's own zones, below
  paths: PATHS,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, from: 0, within: 1, colour: 0x9b543d, amount: 0, mode: 0, wobble: 0.5 }, // the whole floor: soft clods, no crack plates (cracks only in the silt round the pools)
    { near: 'noise', scale: 12, within: 0.62, colour: 0xaa6648, amount: 0.24, modeAmount: 0, wobble: 3 }, // pale wind-drifted dust, in big soft pans
    { near: 'noise', scale: 8, within: 0.66, colour: 0x8a4a38, amount: 0.2, modeAmount: 0, wobble: 2 }, // dark clay-pan where water once stood
    { near: 'noise', scale: 9, within: 0.7, colour: 0x8a5a44, amount: 0.5, mode: 0.95, modeAmount: 1, wobble: 2 }, // gibber: stony ground, ironstone pebbles bedded in the loam
    { near: (x, z) => rectGap(BLUFF, x, z), within: 5, colour: 0x8f6a52, amount: 0.62, mode: 0.9, wobble: 1.4 }, // scree and rubble at the bluff's foot
    { near: (x, z) => creekDist(x, z) - P.CREEK.width / 2, from: -0.3, within: 1.6, ground: 'sand', amount: 0.9, modeAmount: 0.7, wobble: 0.8 }, // the dry creek's pale sand, rippled
    { near: (x, z) => creekDist(x, z) - P.CREEK.width / 2, from: 0.4, within: 3.2, colour: 0xc88660, amount: 0.3, modeAmount: 0, wobble: 1.5 }, // the bank's dusty lip
    { near: (x, z) => waterGap(x, z), from: 0.5, within: 5.2, ground: 'mud', amount: 0.45, modeAmount: 0.6, wobble: 1.4 }, // silt, dark and curled, round the pools
    { near: (x, z) => waterGap(x, z), from: -0.5, within: 1.4, colour: 0x6a5240, amount: 0.8, mode: 0.2, wobble: 0.5 }, // wet at the water's edge
    { near: 'tree', from: 0, within: 2.4, ground: 'litter', amount: 0.58, wobble: 0.9 }, // bark and gum leaf under the gums
    { near: (x, z) => rectGap(YARD, x, z), within: 2.4, colour: 0x8d5a3e, amount: 0.7, mode: 0.14, wobble: 0.8 }, // the yard's trodden earth
    { near: (x, z) => Math.hypot(x - ST.x - 6, z - ST.z + 4) - 4, within: 2, ground: 'straw', amount: 0.4, modeAmount: 0.3, wobble: 1.2 }, // dry pasture grass near the homestead
    { near: 'path', from: 0.1, within: 1.5, colour: 0xb87a56, amount: 0.22, modeAmount: 0, wobble: 0.7 }, // the track's dusty shoulder, close in so the track's edge stays crisp
    { near: 'path', from: -0.6, within: 0.0, colour: 0xc99a74, amount: 0.9, mode: 0.12, wobble: 0.3 }, // the track itself: packed, calm, the clearest strip (inside the drawn ribbon)
  ]),
  key: 'wattle',
});

/** Paints the plain (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is no ground. */
export function paintWattleGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...WATTLE_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

const SOLID = P.wattleColliders();
const SPOTS = [...P.WATTLE_POIS, P.WATTLE_SPAWN];
/** The counts of the dressing on the high rung (the kit caps them, LOW halves them, LITE none): 60 stones x 21 + 80 pebbles x 6 + 10 tufts x 54 = 2,280 triangles, one draw. */
export const WATTLE_DRESS = Object.freeze({ stones: 60, pebbles: 80, tufts: 10 });
/** The dressing's places: seeded, thicker at the tracks' edges and the tree feet; never on a path, a collider, a pool, the bluff, the yard or a place of interest. Same every time. */
export function wattleDressingPlacements() {
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.5, maxZ: B.maxZ - 1.5 },
    seed: 53, ...WATTLE_DRESS, paths: P.PATHS, water: waterGap, trees: TREES, edge: 0.9,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || rectGap(BLUFF, x, z) < 1 + r || rectGap(YARD, x, z) < 0.6 + r || SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 1.6),
  });
}
export const IRONSTONE = Object.freeze([0x5e3b2d, 0x6e4636, 0x7a5040, 0x4e3226, 0x86604a, 0xc9b79a]); // dark ironstone and rust, one pale quartz in six
export const DRY_TUFTS = Object.freeze([0xb2a46a, 0x9aa87a, 0xc2b27a, 0xa8985e]);

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withWattleGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintWattleGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: wattleDressingPlacements(), colours: IRONSTONE, tuftColours: DRY_TUFTS, seed: 53, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
