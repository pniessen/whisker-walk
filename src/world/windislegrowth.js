// =============================================================================
// GULL CRATER ISLE: UNDERGROWTH (a beauty pass). The shared nature kit's meadow and wildflowers (docs/nature-kit/plants.md), coloured and placed for this cool, windy volcanic island:
// two tight drifts of wind-combed grass with wild flowers through it, packed on the banks beside the arrival path where such plants really root, at a water's edge and under the foot of the hut:
//   - the cove's inland shore west of the jetty's foot, on the bank above the loop path (the cat looks up the island and sees it on her left);
//   - the cove's north shore and the boat hut's west wall, on her right.
// What grows there is what grows on every cool sea-washed turf: grass with sea campion (white), bird's-foot trefoil (yellow) and a little pink (thrift is the existing pass's),. The grass is the lawn's own green; the tufts are the kit's at height 1, never enlarged. Nothing stands on a path, the jetty, the water, the spawn, a story spot,
// a collider or near an animal's spot or its line from the arrival; nothing here is a collider or a light; no random number, no clock of its own (the life's dt). One draw (the meadow), under 2,500 triangles. LOW draws about half (the kit thins it, and does not get halved again here), LITE nothing; reduced motion holds one still frame. Lazy stage only (windislestageb.js).
// =============================================================================

import { makeMeadow } from './natureplantmeadow.js';
import * as P from './windisleplan.js';
import * as L from './easterislandlifeplan.js';
import { makeRoom } from './windislegroundtex.js';
import { rockBarkLevel } from './windislerock.js';

/** The two drifts (boxes; the room test and the kit's own thinning shape them). */
export const DRIFTS = Object.freeze([
  Object.freeze({ minX: -9.8, maxX: -6.2, minZ: 15.8, maxZ: 19.2 }), // the cove's inland bank west of the jetty's foot, above the loop's west leg
  Object.freeze({ minX: 3.6, maxX: 7.6, minZ: 15.4, maxZ: 18.4 }), // the bank above the loop road north of the jetty foot, in line with the hut (the slip bank)
]);
export const LIMITS = Object.freeze({ tris: 2500, draws: 1, tufts: 62 });
const FLOWER_COLOURS = [0xf4f1e6, 0xf2d23c, 0xe8789f]; // sea campion, bird's-foot trefoil, a pink
const GRASS = 0x8cb066; // the lawn's own green (windislepaint.js's colours are 0x93bb6d to 0xa7c97a: a shade deeper so blades read against it)

/** The animals' spots and their routes (the plan's, and the kit gulls' own). */
const ANIMALS = () => [
  L.PUMICE.spot, ...L.PUMICE.route.flat(), L.CRAB.spot, ...L.CRAB.route.flat(),
  ...L.GULLS.flatMap((g) => [g.spot, ...g.route.flat()]),
  { x: -5.5, z: 22.5 }, { x: -7.2, z: 21.5 }, { x: -4.5, z: 24.5 }, // windislebirds.js GULL_SPOTS
];
const segDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
};

/** Where a plant may root: dry open land clear of everything (the ground pass's own test), 2 m from any animal and 1.3 m from the arrival's line to it. */
export function makeOk() {
  const room = makeRoom(), animals = ANIMALS(), s = P.WINDISLE_SPAWN;
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    if (!room(x, z, 0.55) || P.pathGap(x, z) < 0.7) return false;
    return animals.every((a) => Math.hypot(x - a.x, z - a.z) > 2 && segDist(x, z, s.x, s.z, a.x, a.z) > 1.3);
  };
}

/** The meadow's options (both drifts as one patch: the kit thins it toward every edge `ok` makes). */
export function meadowOptions() {
  const ok = makeOk();
  return {
    area: { minX: DRIFTS[0].minX, maxX: DRIFTS[1].maxX, minZ: DRIFTS[0].minZ, maxZ: DRIFTS[1].maxZ },
    ok: (/** @type {number} */ x, /** @type {number} */ z) => DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) && ok(x, z),
    count: LIMITS.tufts, edge: 0.5, flowers: 0.7, colours: FLOWER_COLOURS, grass: GRASS, height: 1, seed: 9,
  };
}

/**
 * Adds the undergrowth to a life object. Nothing at LITE.
 * @param {{ group?: import('three').Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addUndergrowth(life, ctx) {
  const level = rockBarkLevel(ctx?.tier), scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const still = !!ctx?.reducedMotion;
  const meadow = makeMeadow({ ...meadowOptions(), tier: level, reducedMotion: still });
  meadow.object.name = 'windisle:meadow';
  scene.add(meadow.object);
  let clock = 0, done = false;
  return {
    ...life, meadow,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      meadow.update(clock, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(meadow.object);
      meadow.dispose();
    },
  };
}
