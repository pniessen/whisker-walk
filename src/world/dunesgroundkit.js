// Dune Oasis: the painted ground (the shared nature kit's ground, src/world/natureground*.js). The sand heightfield (dunesground.js) keeps its mesh; its material is swapped for the kit's
// painted sand, read by world x and z, so it follows every dune with no gap and no new draw: wind ripples across the whole floor (crests running north-south, across the wind), the lee faces in
// their rose-ochre shade and the sunny backs paler (the kit's relief and slope zones, from duneY), trodden tracks and the camp and court floors calm and packed, the slide runs polished smooth,
// damp sand and a green stain round the pool, dust round the gate and a rosier haze on the far dunes beyond the walk. Then a sprinkle of half-sunk stones, pebbles and dry tufts in the life.
// The paint is made at build (no tier is known yet, so HIGH); the life sets the tier (LOW: one grain sample; LITE: the colours only, no dressing).
import * as P from './dunesplan.js';
import { TRACKS, poolEdgeDist } from './dunesground.js';
import { runDist, RUNS } from './dunesboardplan.js';
import { kerbPlan } from './dunesfirst.js'; // the first view's kerb of stones beside the tracks that leave the court
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = P.DUNES_BOUNDS, H = P.GROUND_SIZE / 2;
/** The trodden tracks as the kit's paths (groups of [x1, z1, x2, z2] segments): about 1.4 m of packed sand. */
export const DUNES_TRACK_PATHS = Object.freeze(TRACKS.map((line) => Object.freeze({ w: 1.8, segs: Object.freeze(line.slice(1).map((p, i) => Object.freeze([line[i][0], line[i][1], p[0], p[1]]))) })));
/** The three slide runs as lines (the kit rasterises them over their own boxes). */
const RUN_LINES = RUNS.map((r) => ({ w: 0, segs: r.path.slice(1).map((p, i) => [r.path[i].x, r.path[i].z, p.x, p.z]) }));
const outside = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(B.minX - x, x - B.maxX, B.minZ - z, z - B.maxZ);

/** The recipe: the drawn sand's whole 220 m square, edge to edge (ripples are the ground's own pattern; the zones are this place's). */
export const DUNES_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('sand'),
  box: Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H }),
  size: 768, // 29 cm a texel over 220 m: the streaks and the tracks' edges are fine; the ripples and the grit are the repeating tile's
  seed: 23,
  colours: Object.freeze([P.LOOK.sand, 0xe6c68c, 0xd5a96e, 0xf0d6a2]),
  heightAt: P.duneY,
  relief: 0.5, // the sun's side of a dune paler, the far side darker, whatever the light
  angle: 0.12, // the ripples' crests run nearly north-south, across the westerly wind
  defaults: false, // this place's own zones, below, in its own colours
  paths: DUNES_TRACK_PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 46, within: 0.5, colour: 0xdcae72, amount: 0.2, modeAmount: 0, wobble: 10 }, // broad warm ochre sweeps across whole dunes
    { near: 'noise', scale: 31, within: 0.55, colour: 0xf6e7bf, amount: 0.3, modeAmount: 0, wobble: 6 }, // broad pale, wind-bleached sweeps
    { near: 'noise', scale: 4.2, within: 0.66, colour: 0x8f6a4a, amount: 0.14, modeAmount: 0.6, wobble: 1.5 }, // dark heavy-mineral streaks (garnet, magnetite) in the ripple troughs
    { near: 'noise', scale: 13, within: 0.6, colour: 0xf3e2b6, amount: 0.16, modeAmount: 0 }, // pale pans
    { near: 'slope', facing: [1, 0], from: 0.08, within: 0.45, colour: P.LOOK.lee, amount: 0.6, mode: 0.3 }, // the lee faces (east): rose-ochre, steeper, too steep to ripple much
    { near: 'slope', facing: [-1, 0], from: 0.04, within: 0.3, colour: 0xf0d298, amount: 0.3, modeAmount: 0 }, // the long sunny backs
    { near: (x, z) => outside(x, z), from: 0, within: 30, colour: 0xd9a47a, amount: 0.35, modeAmount: 0, wobble: 8 }, // the far dunes go rosy in the haze
    { near: (x, z) => Math.hypot(x - P.GATE.x, z - P.GATE.z) - 5, within: 4, colour: 0xd8bd8e, amount: 0.4, modeAmount: 0.5, wobble: 1.2 }, // dust off the gate's flagstones
    { near: RUN_LINES, from: 1.8, within: 3.8, colour: 0xe9cf98, amount: 0.45, mode: 0.2, wobble: 0.6 }, // the slide runs: the board has smoothed and polished the sand
    { near: (x, z) => poolEdgeDist(x, z), within: 4.5, ground: 'moss', amount: 0.25, modeAmount: 0, wobble: 2 }, // a green stain on the shore
    { near: (x, z) => poolEdgeDist(x, z), within: 3.2, colour: P.LOOK.wet, amount: 0.9, mode: 0.25, wobble: 0.8 }, // damp sand, darkest at the water
    { near: (x, z) => Math.hypot(x - P.CAMP.x, z - P.CAMP.z) - P.CAMP.r, from: -1, within: 2, colour: 0xb48a58, amount: 0.8, mode: 0.16, wobble: 1 }, // the camp floor, trodden flat
    { near: (x, z) => Math.hypot(x - P.COURT.x, z - P.COURT.z) - P.COURT.r, from: -2, within: 1, colour: P.LOOK.packed, amount: 0.5, mode: 0.22, wobble: 1 }, // the arrival court
    { near: 'path', from: 0.2, within: 2.6, colour: 0xc99a62, amount: 0.4, mode: 0.3, wobble: 1.3 }, // scuffed sand along the track edges, broken ripples
    { near: 'path', from: -0.1, within: 1.3, colour: 0xb2834f, amount: 0.8, mode: 0.12, wobble: 0.5 }, // the tracks: packed, calm, and the clearest strip
  ]),
  key: 'dunes',
});

/** Paints the sand (the scene's 'dunes:ground'). Returns the kit's handle, or null when there is no sand. */
export function paintDunesGround(/** @type {import('three').Scene} */ scene) {
  const sand = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('dunes:ground'));
  return sand ? makePaintedGround({ ...DUNES_GROUND_RECIPE, onto: sand, grain: 0.5 }) : null;
}

const SOLID = P.dunesColliders();
/** The dressing's places: warm sandstone stones and pebbles, a few dry tufts; thicker at the tracks' edges; never on a track, in the pool, on a collider or the camp floor. Same every time. */
export function dunesDressingPlacements() {
  return dressingPlacements({
    box: { minX: B.minX + 2, maxX: B.maxX - 2, minZ: B.minZ + 2, maxZ: B.maxZ - 2 },
    seed: 31, tufts: 52, stones: 70, pebbles: 190,
    paths: DUNES_TRACK_PATHS, water: (x, z) => poolEdgeDist(x, z), heightAt: P.duneY, edge: 0.6,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || Math.hypot(x - P.CAMP.x, z - P.CAMP.z) < P.CAMP.r || runDist(x, z) < 2.2,
  }).concat(kerbPlan().map((k) => ({ ...k, y: P.duneY(k.x, k.z) })));
}
export const SANDSTONE = Object.freeze([0xb89870, 0xa88660, 0xc4a47c, 0x9a7a58, 0xd0b48c, 0x8c6e50]);
export const DRY_TUFTS = Object.freeze([0xb2a46a, 0x9c9d5c, 0xc2b27a, 0xa8985e]);

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withDunesGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintDunesGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: dunesDressingPlacements(), colours: SANDSTONE, tuftColours: DRY_TUFTS, seed: 31, tier, reducedMotion: !!ctx.reducedMotion, heightAt: P.duneY });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
