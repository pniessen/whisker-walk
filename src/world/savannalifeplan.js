// =============================================================================
// SUNSET SAVANNA: THE LIFE PLAN (slice 2 data). Pure data and pure functions
// only: no THREE, no DOM, no clock, no imports beyond the slice 1 plan. What
// moves when nothing is happening, from the design spec sections 2, 4, 5a and
// 10: three herd species walk seeded routes on the plains (near under 25 m,
// mid to 70 m, far dots over 70 m; the route is the same whether or not you
// see it); the near animals drink at the hole s mud ring; a lost calf strays
// on the east plain and is led home without ever entering the water; the
// tall-grass butterfly lives in the stalk patch; birds perch in the acacia
// grove. The jobs are the spec s 4 trio for slice 2: A (count the herd from
// the lookout), B (lead a lost calf home), C (stalk a butterfly in tall
// grass). The care rules are honored (the spec s 11, binding): the herds are
// wild but ignore the cat and are never hunted; the cub is a cub and no
// predator behaviour exists; the dust storm is the only danger and it does
// not hurt; no fail, no stuck, nothing frightening near the water.
// =============================================================================

import { HOLE, KOPJE, KOPJE_DEN, TALL_GRASS_PATCH, ACACIAS, trailDistance } from './savannaplan.js';

const freeze = Object.freeze;

/** The first herd s route (the wildebeest-like): a wide southern loop on the plains, seeded, always outside the hole and the colliders (the spec s 5a). */
export const HERD_ROUTE_A = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -30, z: 14 },
  { x: -18, z: 30 },
  { x: 2, z: 34 },
  { x: 20, z: 28 },
  { x: 28, z: 14 },
]));

/** The second herd s route (the zebra-like): a north arc on the far plain, away from the kopje and the hole (the spec s 5a). */
export const HERD_ROUTE_B = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -12, z: -34 },
  { x: 4, z: -38 },
  { x: 20, z: -32 },
  { x: 30, z: -20 },
]));

/** The third herd s route (the gazelle-like): an eastern loop on the flats (the spec s 5a). */
export const HERD_ROUTE_C = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 38, z: 2 },
  { x: 36, z: -10 },
  { x: 30, z: -18 },
  { x: 34, z: 10 },
]));

/** The near-animal drink spots: four points on the pale mud ring round the hole, just outside the water s edge, where the herds come to drink at sundown (the spec s 2 and s 13.5). */
export const DRINK_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 10.8, z: 0 },
  { x: -7.6, z: -7.6 },
  { x: 0, z: 10.8 },
  { x: -10.6, z: 2.2 },
]));

/** The calf s stray spot: where the lost calf stands on the east plain, away from the herds and the water, waiting for a calm cat (the spec s 4 B). */
export const CALF_SPOT = freeze({ x: 26, z: -30 });

/** The calf s lead route: home to the herds, curving north around the hole so it never enters the water (the spec s 4 B keep-out). */
export const CALF_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 26, z: -30 },
  { x: 20, z: -18 },
  { x: 14, z: -8 },
  { x: 12, z: 2 },
  { x: 16, z: 12 },
  { x: 24, z: 20 },
]));

/** The butterfly s spot: in the tall-grass patch, where the stalk errand finds it (the spec s 4 C). */
export const BUTTERFLY_SPOT = freeze({ x: 42, z: 34 });

/** The butterfly s short flutter route: two marks inside the tall-grass patch, a slow wander the cat creeps after (the spec s 4 C). */
export const BUTTERFLY_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 42, z: 34 },
  { x: 38, z: 31 },
  { x: 42, z: 34 },
]));

/** The job "Count the herd from the lookout" (A) start: the foot of the lookout rock, where the climb begins (the spec s 4 A). */
export const JOB_PHOTO_START = freeze({ x: -23.5, z: -26 });

/** The job "Count the herd from the lookout" (A) end: the kopje s top perch itself, where the photo is taken; the top is a perch, not a standing spot, so the point sits on the rock it names (the spec s 4 A). */
export const JOB_PHOTO_END = freeze({ x: KOPJE.tiers[2].x, z: KOPJE.tiers[2].z });

/** The job "Lead a lost calf home" (B) start: the stray spot on the east plain, where she walks near it softly (the spec s 4 B). */
export const JOB_CALF_START = freeze({ x: 26, z: -30 });

/** The job "Lead a lost calf home" (B) end: the herd s drinking ring, where the calf rejoins them and the herd lows (the spec s 4 B). */
export const JOB_CALF_END = freeze({ x: 10.8, z: 0 });

/** The job "Stalk a butterfly in tall grass" (C) start: the tall-grass patch s edge, where the creep begins (the spec s 4 C). */
export const JOB_STALK_START = freeze({ x: 38, z: 31 });

/** The ambient sound spots: the hole s low bank (the drinking herd), the den at the kopje s foot (the cub s squeak) and the acacia grove (the birds). Calm and low; nothing can startle (the spec s 2 and s 3). */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'hole-lows', x: 0, z: 12.6 },
  { id: 'den-squeak', x: -35, z: -19.5 },
  { id: 'bird-grove', x: 24, z: -14 },
]));

/** The timing numbers the spec gives for the life: the herd s LOD bands (near under 25 m, mid to 70 m, far dots over 70 m), the mud ring the near animals stand on, and the stalk s pounce range of 1.8 m (the spec s 5a, s 2, s 4 C). */
export const LIFE_TIMING = freeze({
  nearM: 25,
  midM: 70,
  mudR: HOLE.mudR,
  pounceR: 1.8,
});

/** The life counts: at most 12 near animals at the hole (three InstancedMesh draws, one per species), 60 mid silhouettes, and the far herd is one pooled Points draw; the near count is a ceiling, never a puzzle to get right (the spec s 5a). */
export const LIFE_COUNTS = freeze({
  nearAnimalsMax: 12,
  midAnimalsMax: 60,
  farHerdDraws: 1,
});
