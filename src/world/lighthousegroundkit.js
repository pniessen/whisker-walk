// Lighthouse Point: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). Two floors, both read by world x and z. The cove's sand sheet keeps its mesh and gets
// the kit's painted sand: dry pale sand and ripples in the open, a darker firm strip along the tide, wrack and shingle at the sea's edge, cobbles and fallen rock at the cliff's foot, wet rim round each pool, and one
// trodden way from where she lands to the cliff path. The plateau's grass cap gets a painted turf of its own laid flat on top (one draw, a few hundred triangles): short wind-cropped sea turf, sun-dry swells,
// bare rock at the lip, the trodden flag paths, the door yard and the ring of wear round the tower. Then one merged mesh of tufts, half-sunk stones and pebbles over both (LOW half, LITE none). Seeded, no light,
// no collider, nothing moves (reduced motion is the same picture). Lazy: only the story stage imports it.
import * as P from './lighthouseplan.js';
import { PLATEAU_PATH_LINES, vnoise } from './lighthouseparts.js';
import { COL, mix, shade } from './lighthousekit.js';
import { seasonData } from './lighthouseseason.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {import('./naturegroundpaint.js').PathGroup} PathGroup */
/** @typedef {ReturnType<typeof seasonData>} SeasonData */
const PL = P.PLATEAU, TOP = { minX: PL.minX, maxX: PL.maxX, minZ: -68, maxZ: PL.maxZ };

/** The way she walks from the landing to the cliff path's foot: a trodden strip of firm sand (a painted way, not a wall or a collider). */
export const COVE_WAY = Object.freeze({ w: 1.7, segs: Object.freeze([[14, 36, 14, 31], [14, 31, 12, 26], [12, 26, 8, 22], [8, 22, 3, 18], [3, 18, -2, 16]]) });
const CLIFF = P.CLIFF_PATH;
/** The paths the sand floor knows (the cove's way and the cliff path's two flights), and the turf's (the three flag paths). */
export const SAND_PATHS = /** @type {PathGroup[]} */ ([COVE_WAY, { w: CLIFF.width, segs: [[CLIFF.f1.x0, CLIFF.f1.z0, CLIFF.f1.x1, CLIFF.f1.z1]] }, { w: CLIFF.width, segs: [[CLIFF.f2.x0, CLIFF.f2.z0, CLIFF.f2.x1, CLIFF.f2.z1]] }]);
export const TURF_PATHS = /** @type {PathGroup[]} */ (PLATEAU_PATH_LINES.map(([pts, w]) => ({ w: /** @type {number} */ (w), segs: /** @type {number[][]} */ (pts).slice(1).map((q, i) => [/** @type {number[][]} */ (pts)[i][0], /** @type {number[][]} */ (pts)[i][1], q[0], q[1]]) })));

/** Signed distance to the plateau's footprint: negative inside, metres outside (its cliffs run on to the north, so z has no top edge to the walk). */
const sdPlateau = (/** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(PL.minX - x, x - PL.maxX), dz = Math.max(TOP.minZ - z, z - PL.maxZ);
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
};
/** Metres from the nearest sea, negative in it (the east sea from x 36, the west from x -40), and from each rock pool. */
const seaGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(P.SEA_EAST.minX - x, x - P.SEA_WEST.maxX);
const poolGap = (/** @type {number} */ x, /** @type {number} */ z) => P.POOLS.reduce((m, p) => Math.min(m, Math.hypot(x - p.x, z - p.z) - p.r), 99);
const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(seaGap(x, z), poolGap(x, z));
const hex = (/** @type {number[]} */ a) => a;

/** The sand's recipe: the whole 140 m sheet edge to edge (the seas cover its far parts). */
export function sandRecipe() {
  return {
    ground: /** @type {const} */ ('sand'),
    box: { minX: -70, maxX: 70, minZ: -70, maxZ: 70 },
    size: 768, seed: 61, angle: 0.5, defaults: false, grain: 0.3,
    colours: hex([0xddc79c, 0xd4bc8e, 0xe2cda4, 0xcbb386]),
    paths: SAND_PATHS,
    walls: sdPlateau, // the cliff's foot: fallen rock and cobbles
    water: waterGap,
    zones: /** @type {Zone[]} */ ([
      { near: () => 0, within: 1, colour: 0xdbc59a, amount: 0, mode: 0, modeAmount: 1, wobble: 0 }, // open sand: calm (no pattern); ripples only at the tide
      { near: 'noise', scale: 7, within: 0.62, ground: 'dampSand', amount: 0.25, modeAmount: 0, wobble: 2 }, // long swells of firmer, damper sand
      { near: seaGap, from: 0, within: 7, ground: 'dampSand', amount: 0.75, mode: 0.5, modeAmount: 0.8, wobble: 2.5 }, // the tide's firm strip
      { near: (x, z) => seaGap(x, z) - 3.4, from: 0, within: 2, ground: 'shingle', amount: 0.45, wobble: 1.5 }, // wrack and shingle at the foam line
      { near: (x, z) => sdPlateau(x, z) - 0.5, from: 0, within: 4.5, ground: 'shingle', amount: 0.6, wobble: 1.6 }, // cobbles at the cliff's foot
      { near: 'noise', scale: 3.5, within: 0.58, ground: 'scree', amount: 0.3, modeAmount: 0 }, // broken rock showing through the sand
      { near: (x, z) => poolGap(x, z) - 1.6, from: 0, within: 1.1, colour: 0xa49a82, amount: 0.5, modeAmount: 0, wobble: 0.7 }, // the rock shelf's soft outer edge
      { near: (x, z) => poolGap(x, z) - 0.15, from: 0.85, within: 1.5, colour: 0x8a877a, amount: 0.92, modeAmount: 0, wobble: 0.55 }, // each pool's shelf of grey rock, bedded, not a disc
      { near: (x, z) => poolGap(x, z), from: 0.1, within: 0.9, colour: 0x6f7168, amount: 0.85, modeAmount: 0, wobble: 0.4 }, // dark and wet at the water
      { near: 'path', from: 0.15, within: 1.0, colour: 0xe8d9b4, amount: 0.22, modeAmount: 0, wobble: 0.5 }, // a ridge of dry pale sand along each side of the way
      { near: 'path', from: -0.3, within: 0.15, colour: 0xc2a574, amount: 0.95, mode: 0, modeAmount: 1, wobble: 0.2 }, // the way itself: firm, a shade darker than the dry sand, calm
    ]),
    key: 'lighthouse-sand',
  };
}

const LAWN_K = 1; // the evening's dusk tint and the lawn texture darken the old cap's colours by about this much on screen
/** The turf's recipe: the plateau's flat top (the season's own greens and sun-dry colour). */
export function turfRecipe(/** @type {SeasonData} */ sd) {
  const K = LAWN_K, g = sd.greens, dry = shade(sd.dry, K), swell = (/** @type {number} */ x, /** @type {number} */ z) => vnoise(x, z, 7, 21) * 0.7 + vnoise(x, z, 2.6, 25) * 0.3; // the old grass cap's own swells (its salt 21), so each part of the lawn keeps its brightness
  return {
    ground: /** @type {const} */ ('turf'),
    box: TOP,
    size: 768, seed: 67, cell: 6, defaults: false, grain: 0.22, heightAt: () => P.PLATEAU_Y,
    colours: hex([mix(g[2], g[0], 0.6), mix(g[2], g[1], 0.6), g[2], mix(g[2], g[3], 0.6)].map((c) => shade(c, K))),
    paths: TURF_PATHS,
    walls: (/** @type {number} */ x, /** @type {number} */ z) => -sdPlateau(x, z), // the lip of the cliff, from inside
    zones: /** @type {Zone[]} */ ([
      { near: () => 0, within: 1, colour: g[0], amount: 0, mode: 0, modeAmount: 1, wobble: 0 }, // open turf: no crack pattern
      { near: (x, z) => (0.62 - swell(x, z)) * 12, from: -2, within: 2, colour: dry, amount: 0.9, modeAmount: 0, wobble: 0 }, // sun-dry where the swell is high
      { near: (x, z) => (swell(x, z) - 0.3) * 12, from: -2, within: 2, colour: shade(0x5e8244, K), amount: 0.5, modeAmount: 0, wobble: 0 }, // deeper green in the hollows
      { near: (x, z) => -sdPlateau(x, z) - 0.2, from: 0, within: 3.2, ground: 'scree', amount: 0.55, modeAmount: 0.3, wobble: 2 }, // bare rock and thin soil at the windy lip
      { near: (x, z) => Math.hypot(x - P.TOWER.x, z - P.TOWER.z) - 4.2, from: 0, within: 1.8, colour: 0xa4985f, amount: 0.3, modeAmount: 0, wobble: 1.4 }, // worn round the tower's foot
      { near: (x, z) => Math.hypot(x - P.KEEPER_DOOR.x, z - P.KEEPER_DOOR.z) - 1.4, from: 0, within: 1.8, colour: 0xaa9a64, amount: 0.45, modeAmount: 0, wobble: 1 }, // the door yard
      { near: (x, z) => Math.hypot(x - P.BELL.x, z - P.BELL.z) - 0.6, from: 0, within: 1.3, colour: 0xa4985f, amount: 0.4, modeAmount: 0, wobble: 0.8 }, // trodden at the bell post
      { near: 'path', from: 0.2, within: 1.5, colour: 0x8f9158, amount: 0.3, modeAmount: 0, wobble: 0.8 }, // a worn, dry edge to the flag paths
      { near: 'path', from: -0.2, within: 0.35, colour: 0xbca06f, amount: 0.95, mode: 0, modeAmount: 1, wobble: 0.3 }, // the flag paths: pale, calm
    ]),
    key: `lighthouse-turf-${sd.dry}`,
  };
}

const COLLIDERS = P.LIGHTHOUSE_COLLIDERS;
const SPOTS = [P.BENCH, P.BELL, P.FLAGPOLE, P.LIGHTHOUSE_SPAWN, ...P.LIGHTHOUSE_BOXES, ...P.LIGHTHOUSE_COLLECTIBLES, ...P.LIGHTHOUSE_PERCHES].map((s) => ({ x: s.x, z: s.z }));
const near = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {readonly { x: number, z: number, r?: number }[]} */ list, /** @type {number} */ gap) => list.some((c) => Math.hypot(x - c.x, z - c.z) < gap + r + (c.r ?? 0));
const flatAt = (/** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ y) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(ground.y(x + dx, z + dz) - y) < 0.01);

/** Seeded places for the tufts, stones and pebbles of both floors: never on a path, in water, on a collider or story spot, or where the ground is not level (a ramp, the gallery, the cave's mouth). Same every time. */
export function lighthouseDressingPlacements(/** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {SeasonData} */ sd) {
  const bad = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => near(x, z, r, COLLIDERS, 0.3) || near(x, z, r, SPOTS, 1.2);
  const top = dressingPlacements({
    box: { minX: PL.minX + 1.5, maxX: PL.maxX - 1.5, minZ: PL.minZ + 2, maxZ: PL.maxZ - 1.2 },
    seed: 71, tufts: 16, stones: 12, pebbles: 40, paths: TURF_PATHS, walls: (x, z) => -sdPlateau(x, z),
    avoid: (x, z, r) => bad(x, z, r) || !flatAt(ground, x, z, r + 0.4, P.PLATEAU_Y) || (x > P.GARDEN.minX - 1.2 && x < P.GARDEN.maxX + 1.2 && z > P.GARDEN.minZ - 5 && z < P.GARDEN.maxZ + 1.2) || Math.hypot(x - P.TOWER.x, z - P.TOWER.z) < 6.4,
  });
  const shore = dressingPlacements({
    box: { minX: PL.maxX + 1.2, maxX: P.SEA_EAST.minX - 2.5, minZ: P.LIGHTHOUSE_BOUNDS.minZ + 2, maxZ: P.LIGHTHOUSE_BOUNDS.maxZ - 1.5 },
    seed: 73, tufts: 4, stones: 14, pebbles: 78, paths: SAND_PATHS, walls: sdPlateau, water: waterGap,
    avoid: (x, z, r) => bad(x, z, r) || !flatAt(ground, x, z, r + 0.4, 0) || P.POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.shallow + 1.5 + r) || (x < PL.maxX + 5 && z > CLIFF.f1.z0 - 3 && z < CLIFF.f1.z0 + 3) || (x < PL.maxX + 1 && z > P.CAVE.minZ - 2 && z < P.CAVE.maxZ + 2),
  });
  const g = sd.greens;
  return [...top.map((p, i) => (p.kind === 'tuft' ? { ...p, colour: g[i % g.length] } : p)), ...shore.map((p) => (p.kind === 'tuft' ? { ...p, colour: COL.grass[3] } : p))];
}

/** Paints the cove's sand sheet (the scene's one ground mesh) and lays the plateau's turf; returns a handle with tier and dispose, or null when the sheet is not there. */
export function createLighthouseGround(/** @type {{ scene: import('three').Scene, ground: { y: (x: number, z: number) => number }, tier?: unknown, reducedMotion?: boolean, season?: string }} */ ctx) {
  const sd = seasonData(/** @type {Parameters<typeof seasonData>[0]} */ (ctx.season));
  const sheet = /** @type {import('three').Mesh | undefined} */ (ctx.scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground));
  if (!sheet) return null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  const sand = makePaintedGround({ ...sandRecipe(), onto: sheet, tier });
  const turf = makePaintedGround({ ...turfRecipe(sd), tier });
  const dress = makeGroundDressing({ placements: lighthouseDressingPlacements(ctx.ground, sd), colours: COL.rock, seed: 71, tier, reducedMotion: !!ctx.reducedMotion, heightAt: ctx.ground.y });
  ctx.scene.add(turf.object, dress.object);
  return {
    sand, turf, dress,
    triangles: turf.stats.triangles + dress.stats.triangles,
    dispose() { dress.dispose(); turf.dispose(); sand.dispose(); },
  };
}
