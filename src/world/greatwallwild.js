// THE GREAT WALL: WILD ANIMALS (a beauty pass). Built from the shared animals kit (natureanimals.js; docs/nature-kit/animals.md), coloured and placed for this ridge.
// True to the place: the rock squirrel (Pere David's rock squirrel, Sciurotamias davidianus) is the small rodent of the rocky hill country and the old wall's own stones near Beijing: warm brown above,
// rufous below, a bushy tail it carries up over its back. Three of them sit up on the grass beside the paved trail on the south shoulder, one to three metres off it, in view of the cat from the
// arrival to the first tower, and look round, groom and sit up when she comes near; they go a little way off, calmly, and come back. Nothing chases and nothing is frightened.
// Budget: ONE draw call (the kit's one mesh), about 2,400 triangles at the high tier, no light, no collider, no shadow, nothing see-through. Placement is a hash of the place (hash01), no random number;
// the motion is the kit's, driven by the walk's own seconds; under reduced motion each holds one still frame. LOW draws every other one, LITE (bare, or rung 7 and more) none.
// Part of the lazy life stage (greatwallstagelife.js); nothing here runs at start-up.
import { makeAnimals } from './natureanimals.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { trailZ } from './greatwallpath.js';
import { stoneLevel } from './greatwallstone.js';

/** The rock squirrel on the kit's squirrel: a warm tawny-brown coat and a rufous belly, so it shows against the green grass. */
export const ROCK_SQUIRREL = Object.freeze({ coat: 0xa4592e, belly: 0xd9b07c });
/** Each squirrel's place: [x along the trail, metres off the trail's middle (north is negative)]. Alternate sides, a stretch apart, none beside the first tower's foot. */
const SIDES = Object.freeze([[-44, -2.3], [-39, 2.1], [-33.5, -2.4]]);
const SCALE = 2.3, SEED = 41, NEAR = 5;
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Where the three stand (a hash of the place round each anchor): the grass either side of the trail. */
export const SQUIRREL_SPOTS = Object.freeze(SIDES.map(([x0, off], k) => { const x = r2(x0 + (hash01(k, 1, 31) - 0.5) * 1.2); return Object.freeze({ x, z: r2(trailZ(x) + off + (hash01(k, 2, 31) - 0.5) * 0.4) }); }));

/** The patch they keep to: the shoulder along the first stretch of the trail. */
export const PATCH = Object.freeze({ minX: -46, maxX: -26, minZ: 11.5, maxZ: 19.6 });
const COLS = P.greatwallColliders().filter((c) => c.x > PATCH.minX - 4 && c.x < PATCH.maxX + 4 && c.z > PATCH.minZ - 4 && c.z < PATCH.maxZ + 4);
/** Is a spot free for a squirrel: inside the patch, more than a metre from every collider, and a metre and a half from the trail's middle. */
export const free = (/** @type {number} */ x, /** @type {number} */ z) => x > PATCH.minX && x < PATCH.maxX && z > PATCH.minZ && z < PATCH.maxZ && Math.abs(z - trailZ(x)) > 1.5 && !COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1);

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @param {import('three').Scene} scene @param {Tier} tier @param {boolean} [reducedMotion] */
export function addWild(scene, tier, reducedMotion = false) {
  const quality = stoneLevel(tier);
  const wild = makeAnimals({
    animals: SQUIRREL_SPOTS.map((s, i) => ({ kind: 'squirrel', x: s.x, z: s.z, yaw: 2.2 + i * 1.9, scale: SCALE, look: { ...ROCK_SQUIRREL, near: NEAR } })),
    seed: SEED, quality, reducedMotion, ground: (x) => P.shoulderY(x), ok: free, name: 'greatwall:squirrels',
  });
  scene.add(wild.object);
  let clock = 0;
  return {
    wild,
    info: wild.info,
    /** @param {number} dt the frame's seconds @param {{ x: number, z: number } | null | undefined} cat */
    update(dt, cat) {
      if (reducedMotion) return;
      clock += Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
      wild.update(clock, cat ?? null);
    },
    dispose() { wild.dispose(); },
  };
}
