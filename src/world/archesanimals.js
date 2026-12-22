// =============================================================================
// ARCHES, wild animals (beauty pass). The nature kit's own small animals for this desert, one merged kit mesh: a collared lizard (bright green, it stands out on red rock and really basks and bobs on warm slickrock), a black-tailed jackrabbit (long ears, tan, sits up) that browses beside the landing path, and the shy kit fox on the west slope. Bodies are the kit's, unchanged. Each sits 1 to 4 m
// from a path (the fox far up the slope), clear of colliders, crust gardens and rain dishes. Seeded, clock-driven, no random number, no collider, no light. LOW draws about half, LITE none; reduced motion holds
// one pleasant frame. Part of the lazy stage (archesstageb.js, through archeslife.js); nothing here runs at start-up.
// =============================================================================
import { ST } from './archesstages.js'; // ST.c: the nature kit's ground animals, their own stage (archesstagec.js)
import * as P from './archesplan.js';
import * as LP from './archeslifeplan.js';
import { archesPlantSpots } from './archesplantplan.js';

/** Collared lizard: leaf green back, a pale belly; a yellow throat comes from the kit's look. */
const COLLARED = Object.freeze({ coat: 0x5f9a3c, belly: 0xe6dc8a, size: 2.7 });
/** Jackrabbit: a sandy back, long ears with dark tips (the kit hare's own), pale belly. */
const JACK = Object.freeze({ coat: 0xa87a4c, belly: 0xbb9a70, size: 1.55 });

/** The animals' places: a pure function of the plan. The lizard and the jackrabbit sit beside the first path, where the walk starts. */
export function animalSpots() {
  const F = LP.FOX.spot;
  return [ // LOW keeps every other one: the lizard and the jackrabbit
    { kind: 'lizard', x: -33.3, z: 24.7, yaw: 5.2, look: COLLARED },
    { kind: 'fox', x: F.x, z: F.z, yaw: 1.2 },
    { kind: 'hare', x: -34.4, z: 19.8, yaw: 0.9, look: JACK },
  ];
}

/** The lizards, the jackrabbit and the kit fox: one kit mesh. `update(t, cat)` every frame; `dispose()` when the place goes. */
export function createArchesAnimals(/** @type {{ parent: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const kit = ST.c;
  if (!kit) return { info: { count: 0, triangles: 0, drawCalls: 0 }, animals: [], update() {}, dispose() {} }; // stage c not in (never so in the game): no wild animals
  const { makeAnimals, animalTier } = kit;
  const quality = ctx.tier?.bare ? 'lite' : animalTier(ctx.tier?.rung ?? 0);
  const plants = archesPlantSpots(), cols = [...P.archesColliders(), ...plants.map((p) => ({ x: p.x, z: p.z, r: 0.9 * p.scale }))], gardens = P.crustGardens(), dishes = P.potholes();
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => x > P.ARCHES_BOUNDS.minX && P.pathGap(x, z) > 0.8 && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)
    && !gardens.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6) && !dishes.some((d) => Math.hypot(x - d.x, z - d.z) < d.across / 2 + 0.4);
  const wild = makeAnimals({ animals: animalSpots(), seed: 17, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok, name: 'arches:animals' });
  ctx.parent.add(wild.object);
  return {
    info: wild.info,
    animals: wild.animals,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { wild.update(t, cat ?? null); },
    dispose() { ctx.parent.remove(wild.object); wild.dispose(); },
  };
}
