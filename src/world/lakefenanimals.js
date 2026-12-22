// LAKE AND FEN AT DUSK: WILD ANIMALS (a beauty pass). The shore was empty of anything that lives there. Two kinds the shared animals kit (docs/nature-kit/animals.md) draws as one joined body each,
// both true to a still northern lake: a pair of OTTERS on the east shore bank (where the east way round runs close to the water; one dark chestnut coat that stands out on the green bank) and a pair of
// TOAD on the dry grass at the jetty's root (the camp trail passes within two metres: a warm brown warty back on green). Each is 1 to 4 m from a path, below the cat's height, on dry ground (never
// in the water, on a path, in a tent, a tree or a log seat). The kit does the motion: they look round, groom and doze, look up at the cat and shuffle calmly aside when she comes close (the toad walks off).
// ONE draw call for the whole group (the kit merges), no light, no collider, no glowing points. Seeded (the kit's seed), no clock but the walk's own, no Math.random. Reduced motion holds one pleasant
// still frame; LOW draws half with leaner bodies; LITE (bare, rung 6 and up) none. Part of the lazy stage (lakefenstageb.js chains addAnimals onto the life slot; the kit is stage c).
import { ST } from './lakefenstages.js';
import * as P from './lakefenplan.js';
import { waterClearance } from './water.js';

export const ANIMALS_TRI_CAP = 2500;
export const ANIMALS_SEED = 0x1a77;
/** @typedef {{ kind: 'otter' | 'toad', x: number, z: number, yaw: number, scale: number, look?: object }} Placement */
/** Where they live: yaw 0 faces +z (south), -PI/2 faces west (the water for the otters), PI faces north. */
export const ANIMAL_PLACES = /** @type {readonly Placement[]} */ (Object.freeze([
  { kind: 'otter', x: 25.4, z: 4.6, yaw: -1.35, scale: 1.7, look: { colours: [0x7a4d2e, 0xb08a66] } },
  { kind: 'otter', x: 26.1, z: -8.4, yaw: -1.9, scale: 1.7, look: { colours: [0x6f4529, 0xa88360] } },
  { kind: 'toad', x: 7.6, z: 14.4, yaw: 2.2, scale: 3, look: { colours: [0x7a5a34, 0xd8c8a0] } },
].map((p) => Object.freeze(p))));
const WATERS = P.lakefenWaters();
const ROUND = [...P.lakefenColliders().map((c) => [c.x, c.z, c.r + 0.5]), ...P.TENTS.map((t) => [t.x, t.z, 2.4]), ...P.LOGS.map((l) => [l.x, l.z, 1.5])];

/** May an animal stand or step at (x, z)? Inside the zone, off the paths and the jetty, on dry ground, clear of anything solid. */
export function animalFree(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.LAKEFEN_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.pathGap(x, z) < 0.6 || waterClearance(WATERS, x, z) < 0.6) return false;
  return !ROUND.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);
}

/** The quality as the kit's tier: LITE (bare, rung 6 up) none, LOW half. */
export function animalQuality(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const W = ST.c;
  if (!W || tier?.bare) return 'lite';
  const t = W.animalTier(tier?.rung ?? 0);
  return tier?.name === 'low' && t === 'high' ? 'low' : t;
}

export function addAnimals(/** @type {ReturnType<typeof import('./lakefenlife.js').createLakefenLife>} */ life, /** @type {{ scene?: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null } | undefined} */ ctx) {
  const W = ST.c, quality = animalQuality(ctx?.tier);
  if (!W || !life.group || quality === 'lite') return life;
  const wild = W.makeAnimals({ animals: ANIMAL_PLACES.map((p) => ({ ...p })), seed: ANIMALS_SEED, quality, reducedMotion: !!ctx?.reducedMotion, ground: () => 0, ok: animalFree, name: 'lakefen:animals' });
  wild.object.userData.noMerge = true;
  life.group.add(wild.object);
  let done = false;
  return {
    ...life,
    wild,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) {
      life.update(dt, t, cat, camera);
      wild.update(life.time(), cat ? { x: cat.x, z: cat.z } : null);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(wild.object);
      wild.dispose();
    },
  };
}
