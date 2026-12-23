// Red Rock Desert: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The sand plane keeps its mesh (redrockdesert.js); its material is swapped
// for the kit's painted sand, read by world x and z: warm sand with broad red-rock and pale bleached sweeps and a faint pavement of small stones on the Flats, slickrock in the Stone Windows, the dry wash's
// pale pebbly bed, a damp rim round the rock pool, the nine potholes with pale lips and dark cracked-mud floors, the living crust's dark skin, litter under the juniper, and the paths' own calm, clear strip.
// Then one merged mesh of dry tufts, half-sunk red sandstone and pebbles (thicker at the path edges) in the life. The flat sheets that stood in for these (wash ribbon, pool rim, dishes, crust discs, shade)
// are gone from redrockdesert.js: the floor carries them. Seeded, no light, no collider, nothing moves. Lazy: only the stage imports it.
import * as P from './redrockdesertplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const R = P.ROCK_POOL, W = P.DRY_WASH, C = P.CRUST, H = P.POTHOLES, J = P.JUNIPER_SHADE;
/** The wash's two reaches (the old ribbon's own bend). */
const WASH = [{ w: 3.2, segs: [[W.from.x, W.from.z, (W.from.x + W.to.x) / 2 + 3, (W.from.z + W.to.z) / 2 - 2], [(W.from.x + W.to.x) / 2 + 3, (W.from.z + W.to.z) / 2 - 2, W.to.x, W.to.z]] }];
/** The nine potholes (the plan's own spiral): { x, z, r }. */
const HOLES = Array.from({ length: H.count }, (_, i) => {
  const a = i * 2.39996, d = H.r * Math.sqrt((i + 0.5) / H.count), across = 0.8 + ((i * 5) % 9) * 0.2125;
  return { x: H.x + Math.cos(a) * d, z: H.z + Math.sin(a) * d, r: across / 2 };
});
/** Metres from the pool's waterline (a circle about its uneven rim, 3.15 to 3.41 m; negative under the water): round, so the damp bank and the wet lip follow the round pool, never the plan's square. */
export const poolGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - (R.minX + R.maxX) / 2, z - (R.minZ + R.maxZ) / 2) - 3.3;
const holeGap = (/** @type {number} */ x, /** @type {number} */ z) => HOLES.reduce((m, h) => Math.min(m, Math.hypot(x - h.x, z - h.z) - h.r), 99);
const crustGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - C.x, z - C.z) - C.r;
const shadeGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - J.x, z - J.z) - 2.4;
/** Look round two: bare slickrock pads in the middle flats ({ x, z, r, a }: a is the joints' heading), each crossed by two dark joints, and one animal's line of tracks across the open sand. */
const PADS = [[16, 8, 3.2, 0.4], [-9, 4, 2.6, 1.2], [-24, -10, 3.6, 0.2], [30, -8, 2.8, 2.0], [-33, 18, 3, 0.9], [4, 24, 2.4, 1.6], [20, -22, 3.4, 0.7], [-16, -28, 2.6, 2.4], [44, 2, 2.6, 1.1], [-44, 4, 3, 0.5]];
const padGap = (/** @type {number} */ x, /** @type {number} */ z) => PADS.reduce((m, p) => Math.min(m, Math.hypot(x - p[0], (z - p[1]) * 1.25) - p[2]), 99);
const seg = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const JOINTS = PADS.flatMap(([px, pz, r, a]) => [0, 1.45].map((turn) => { const c = Math.cos(a + turn) * r * 0.85, s = Math.sin(a + turn) * r * 0.85 / 1.25, o = turn ? 0.25 * r : 0; return [px - c + o, pz - s, px + c + o, pz + s]; }));
const jointGap = (/** @type {number} */ x, /** @type {number} */ z) => (padGap(x, z) > 0.5 ? 9 : JOINTS.reduce((m, j) => Math.min(m, seg(x, z, j[0], j[1], j[2], j[3])), 99));
const PRINTS = Array.from({ length: 46 }, (_, i) => { const t = i * 0.62, side = i % 2 ? 0.13 : -0.13; return [-6 + t * 0.92 + Math.sin(t * 0.35) * 1.4 + side * 0.4, 30 - t * 0.38 + side]; }); // a fox-sized trail, left-right, wandering east
const trackGap = (/** @type {number} */ x, /** @type {number} */ z) => (Math.abs(z - 22) > 10 ? 9 : PRINTS.reduce((m, p) => Math.min(m, Math.hypot(x - p[0], z - p[1])), 99) - 0.09);

/** The recipe: the sand plane's whole 200 m square, edge to edge. */
export const REDROCKDESERT_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('sand'),
  box: Object.freeze({ minX: -100, maxX: 100, minZ: -140, maxZ: 60 }),
  size: 1024, // 20 cm a texel over 200 m: the zones' edges are fine; the ripples and the grit are the repeating tile's
  seed: 57,
  colours: Object.freeze([0xe19879, 0xd78d6f, 0xe6a487, 0xd0856a]),
  angle: 0.5,
  defaults: false, // this place's own zones, below, in its own colours
  paths: P.PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: () => -3, within: 1, colour: 0xb0704f, amount: 0, mode: 0, modeAmount: 1 }, // open floor is calm: a soft base, no pattern (fully, not by chance)
    { near: 'noise', scale: 46, within: 0.8, colour: 0xb0704f, amount: 0, mode: 0.38, modeAmount: 1 }, // the wind's ripples gather in a few broad, soft drifts...
    { near: 'noise', scale: 21, within: 0.86, colour: 0xb0704f, amount: 0, mode: 0.38, modeAmount: 1 }, // ...and a smaller scatter of them; each fades out softly into bare, calm sand
    { near: 'noise', scale: 44, within: 0.5, colour: 0xcc7a5a, amount: 0.38, modeAmount: 0, wobble: 10 }, // broad red-rock sweeps through the sand
    { near: 'noise', scale: 27, within: 0.55, colour: 0xcf9b78, amount: 0.2, modeAmount: 0, wobble: 7 }, // broad pale, bleached sweeps
    { near: 'noise', scale: 9, within: 0.6, colour: 0xb56b52, amount: 0.2, modeAmount: 0, wobble: 3 }, // soft darker blotches: iron-stained sand
    { near: 'noise', scale: 5, within: 0.7, ground: 'shingle', amount: 0.1, modeAmount: 0, wobble: 1.5 }, // a faint desert pavement of small stones in a few patches
    { near: (x, z) => z + 40, from: -2, within: 7, colour: 0xc2744c, amount: 0.55, modeAmount: 0, wobble: 3 }, // the Stone Windows: pale red slickrock
    { near: (x, z) => z + 52, from: -4, within: 9, ground: 'scree', amount: 0.12, modeAmount: 0.1, wobble: 2 }, // broken sandstone grit scattered on the slickrock
    { near: WASH, from: 0.2, within: 1.2, ground: 'shingle', amount: 0.08, mode: 0.3, modeAmount: 0.3, wobble: 0.9 }, // the dry wash: a few pebbles, not a grey cobbled road
    { near: WASH, from: 0.8, within: 2.8, colour: 0xd6a47c, amount: 0.4, modeAmount: 0, wobble: 1.6 }, // washed sand, still warm
    { near: WASH, from: -0.2, within: 1.2, colour: 0xa87658, amount: 0.45, modeAmount: 0, wobble: 0.6 }, // its channel, a shade darker red-brown
    { near: poolGap, from: 0.2, within: 2.4, ground: 'dampSand', amount: 0.55, mode: 0.12, modeAmount: 1, wobble: 0.9 }, // the damp ring round the rock pool
    { near: poolGap, from: -0.2, within: 0.8, colour: 0x7a5440, amount: 0.75, mode: 0, wobble: 0.4 }, // its dark wet lip (calm, no pale stones: the lip boulders are the stones)
    { near: holeGap, from: 0, within: 0.4, colour: 0xe6c49e, amount: 0.9, mode: 0, wobble: 0.15 }, // each pothole's pale lip
    { near: holeGap, from: -0.15, within: 0.3, colour: 0x9a6a4e, amount: 0.7, mode: 0, modeAmount: 1, wobble: 0.12 }, // its floor of dried, cracked mud
    { near: holeGap, from: -0.15, within: 0.3, colour: 0x8f5238, amount: 0.8, wobble: 0.1 },
    { near: crustGap, from: -0.2, within: 0.9, colour: 0x4e4538, amount: 0.8, mode: 0.55, wobble: 0.5 }, // the living crust: dark, knobbly skin
    { near: crustGap, from: -1.2, within: 0.6, ground: 'moss', amount: 0.25, wobble: 0.4 }, // greenish where it is oldest
    { near: shadeGap, from: -0.4, within: 1.8, ground: 'litter', amount: 0.5, wobble: 0.6 }, // juniper litter under Mosey's tree
    { near: WASH, from: 1.1, within: 0.9, ground: 'shingle', amount: 0.1, mode: 0.2, modeAmount: 0.4, wobble: 0.7 }, // the wash's banks: a thin line of washed-up stones at its edge (a sprinkle only)
    { near: padGap, from: -0.4, within: 0.9, colour: 0xe7b994, amount: 0.85, mode: 0, modeAmount: 1, wobble: 1.1 }, // bare slickrock pads in the flats, pale cream-orange and smooth
    { near: jointGap, from: 0, within: 0.16, colour: 0x6e3a2a, amount: 0.85, mode: 0, wobble: 0.08 }, // the dark joints across each pad
    { near: trackGap, from: 0, within: 0.08, colour: 0x9c5c42, amount: 0.55, mode: 0, wobble: 0.03 }, // a line of small tracks across the sand
    { near: 'path', from: -0.1, within: 1.9, colour: 0xd8a47c, amount: 0.7, mode: 0.1, wobble: 0.7 }, // the paths: packed, warm, calm and the clearest strip, fading softly into the red sand (never a pale ribbon)
  ]),
  key: 'redrockdesert',
});

/** @type {WeakMap<import('three').Scene, ReturnType<typeof makePaintedGround>>} */
export const painted = new WeakMap(); // each build's painted ground, tiered and dressed by that scene's life

/** Paints the sand (the scene's one ground mesh that is not a trail). Returns the kit's handle, or null when there is none. */
export function paintRedrockdesertGround(/** @type {import('three').Scene} */ scene) {
  const sand = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  const paint = sand ? makePaintedGround({ ...REDROCKDESERT_GROUND_RECIPE, onto: sand, grain: 0.4 }) : null;
  if (paint) painted.set(scene, paint);
  return paint;
}

export const RED_SANDSTONE = Object.freeze([0xb4694a, 0xa65a3e, 0xc47e5a, 0x94503a, 0xcf9470, 0xb07a5a]);
export const DRY_TUFTS = Object.freeze([0xb8aa72, 0xa8a068, 0xc4b682, 0x9c9868]);

const SOLID = P.redrockdesertColliders();
/** The dressing's places: never on a path, a collider, the pool, a pothole or the crust, the wash's channel, the fins, the Gap, the landing shelf or the spawn. Same every time. */
export function redrockdesertDressingPlacements() {
  const B = P.REDROCKDESERT_BOUNDS, F = P.FINS;
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.5, maxZ: B.maxZ - 1.5 },
    seed: 59, tufts: 14, stones: 38, pebbles: 150, // 2,454 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: P.PATHS, water: poolGap, edge: 0.6,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || holeGap(x, z) < r + 0.3 || crustGap(x, z) < 2 + r
      || (x > F.cols[0] - 1.5 && x < F.cols[F.cols.length - 1] + 1.5 && z > F.maxZ - 1.5 && z < F.minZ + 1.5)
      || (x > P.RIM.gapMinX - 2 && x < P.RIM.gapMaxX + 2 && Math.abs(z - P.RIM.z) < 3) || Math.hypot(x - P.LANDING_SHELF.x, z - P.LANDING_SHELF.z) < 3
      || Math.hypot(x - P.REDROCKDESERT_SPAWN.x, z - P.REDROCKDESERT_SPAWN.z) < 4 || shadeGap(x, z) < r,
  });
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here); the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withRedrockdesertGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const paint = painted.get(ctx.scene) ?? null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  paint?.setTier(tier);
  const dress = makeGroundDressing({ placements: redrockdesertDressingPlacements(), colours: RED_SANDSTONE, tuftColours: DRY_TUFTS, seed: 59, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); paint?.dispose(); painted.delete(ctx.scene); done.call(life); };
  return life;
}
