// =============================================================================
// CENOTE PUEBLO: slice 2 LIFE plan (pure data). Where the five iguanas sun, where the dog
// sleeps, the single motmot, the ambient sound spots, and the counts the spec gives. PURE
// DATA; imports only the slice 1 plan file (src/world/cenotepuebloplan.js) and never copies
// its numbers. No THREE, no clock, no DOM, no Math.random, no words: slice 2 has no story
// text. Cultural care (the spec's section 10 is binding): C1 no people shown and none in
// costume, so the cast is animals only; C2 the bell is a plain well-bell on a post, no
// ritual; C3 the cenote is a village swimming hole, not a ritual pool; C7 real animals only
// doing real things (iguanas sun on walls, a dog sleeps, a motmot perches), no spirit
// animal, no talking statue, no animal in clothing. The swallows are sky life and the fish
// shoal underwater: they have no walkable ground, so they are counts only, not points. Miel
// the village cat is the story lead (slice 3), not slice 2 life, so she is not placed here.
// North is -z, east is +x, metres.
//
//   N: the plaza and well-bell at the top; the motmot perches on the plaza floor
//   ~ the lane climbs from the pool to the plaza ~: the dog sleeps at the blue door
//   THE IGUANA WALL (22, -22): five iguanas sun along its low top
//   THE CENOTE (0, 40): the water; the fish shoal below; the swallows swoop over it
//   S: the spawn on the north apron (slice 1); the water sound sits at the water's edge
// =============================================================================

import { CENOTE, DOORWAY, IGUANA_WALL, LANE, PLAZA, ROOT_STAIRS } from './cenotepuebloplan.js';

const freeze = Object.freeze;

// ---- The five iguanas: spiny-tailed iguanas sun on the low garden wall's top along its 10 m run
// (spec section 7 and job J1 name five iguanas). Each is a sun spot on or just off the wall top,
// clear of the wall's two end colliders. J1 (soft paws) searches these same spots: iguanas
// shuffle away if she runs past and stay if she walks. ----
/** The five iguanas: sun spots along the iguana wall top and just off it. { x, z } metres. */
export const IGUANAS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: IGUANA_WALL.x - 3, z: IGUANA_WALL.z }, // on the wall top, west of centre
  { x: IGUANA_WALL.x - 1, z: IGUANA_WALL.z }, // on the wall top, mid west
  { x: IGUANA_WALL.x + 1, z: IGUANA_WALL.z }, // on the wall top, mid east
  { x: IGUANA_WALL.x + 3, z: IGUANA_WALL.z }, // on the wall top, east of centre, clear of the east end collider
  { x: IGUANA_WALL.x, z: IGUANA_WALL.z - 2.5 }, // just off the wall into open ground along the lane side
]));

// ---- The sleeping dog: one friendly dog lies on the step by the blue door (spec section 3 and job
// J2; whether it can lie on a doorstep is slice 2 code, not a point here). Its spot is at the
// doorway step, on open ground, clear of every house collider. ----
/** The sleeping dog: one spot on the step at the blue door. { x, z } metres. */
export const DOG_SPOT = freeze({ x: DOORWAY.x, z: DOORWAY.z });

// ---- The motmot: one motmot (a real regional bird) perches on the plaza floor near the bell post,
// its tail a slow swing (the motion is slice 2 code). Its spot is on open plaza ground, clear of
// the well and the bell post colliders. ----
/** The motmot: one perch spot on the plaza floor, clear of the well and bell post. { x, z } metres. */
export const MOTMOT_SPOT = freeze({ x: PLAZA.x + 1, z: PLAZA.z + 2 });

// ---- Ambient sound spots (positions only; every sound is slice 2 code): the well-bell knock (one
// plain, small, wooden-knock-and-metal sound — no church tone, no chant, spec section 10 C10),
// the water at its dry edge, and the birds and wind on the lane. Each spot is on dry walkable
// ground clear of every collider. ----
/** The ambient sound spots: the well-bell knock, the water at its edge, and the birds and wind on the lane. { x, z } metres. */
export const SOUND_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: PLAZA.x + 1, z: PLAZA.z }, // the well-bell knock, heard at the post on the plaza floor
  { x: CENOTE.x, z: CENOTE.z - CENOTE.r - 1.2 }, // the water, heard from the dry apron at the water's edge
  { x: LANE.from[0], z: LANE.from[1] - 20 }, // the birds and wind on the lane, at its first landing
]));

// ---- The jobs (spec section 6). J1 "Soft paws" is a search over IGUANAS; its start is the lane's
// foot, where the search begins. J2 "Cool drink": a ripe fig (plain, unnamed) is carried from the
// fig tree at the cenote terrace up to the dog on the lower landing, who is waking. J3 "Two hands
// on the bell" is optional and cut first (the budget is not measured), so it has no points here.
// ----
/** Job J1 (soft paws) start: the lane's foot, where the iguana search begins. { x, z } metres. */
export const JOB_IGUANA_START = freeze({ x: LANE.from[0], z: LANE.from[1] });
/** Job J2 (cool drink) start: the fig tree at the west fig-and-bench terrace, on the terrace path. { x, z } metres. */
const W_STAIR = /** @type {{ x: number, z: number }} */ (ROOT_STAIRS.find((s) => s.id === 'W'));
export const JOB_FIG_START = freeze({ x: W_STAIR.x - 4, z: W_STAIR.z });
/** Job J2 (cool drink) end: the dog on the lower landing by the blue door, who is waking. { x, z } metres. */
export const JOB_FIG_END = freeze({ x: DOORWAY.x, z: DOORWAY.z });

// ---- The counts the spec section 7 and the slice 2 row name: five iguanas, one dog, one motmot,
// six swallows (sky life) and about eight fish (one instanced mesh, underwater). The swallows and
// the fish have no walkable ground, so they are counts only; Miel is the story lead (slice 3). ----
/** The slice 2 life counts the spec names: iguanas, dog, motmot, swallows and fish. */
export const LIFE_COUNTS = freeze({ iguanas: 5, dog: 1, motmot: 1, swallows: 6, fish: 8 });
