// =============================================================================
// TUMBLEFORD: THE LIFE PLAN (slice 2 data). Pure data and pure functions only:
// no THREE, no DOM, no clock, no imports beyond the slice 1 plan. What moves
// when nothing is happening, from the design spec sections 6 and 13: the old
// pony waits at the corral gate for the ride; the herd walks down Main Street
// once and as an ambient crossing (slow, in a line, never turning toward her,
// no colliders, keeping 1.5 m from her path); six prairie dogs pop up from
// burrows and retreat when she nears; a jackrabbit crosses; a hawk circles the
// Lookout; tumbleweeds roll on the wind (pooled, no colliders). The jobs are
// the spec s 8 trio: the Tumbleweed Round-up, the Calf on the Trail, the Milk
// for the Bar. The respect rules are honored (the spec s 2, binding): no gun,
// holster, knife, jail, wanted poster or fight of any kind; no sheriff,
// deputy or badge; no alcohol, cards or betting; no Native American people,
// costume or sacred place; no real town or show named; no armadillo, coyote,
// roadrunner, snake or vulture; the animals are never hunted and never hurt.
// =============================================================================

import { CORRAL, CACTUS_GARDEN, BUILDINGS } from './tumblefordplan.js';

const freeze = Object.freeze;

/** The pony s spot: at the corral gate, where the boarding and the hop-off begin (the spec s 6.1); it waits here, patient, never bolting. */
export const PONY_SPOT = freeze({ x: CORRAL.gate.x, z: CORRAL.gate.z });

/** The pony s short waiting route: a couple of steps back along the spur from the gate, so it shifts weight but never leaves the gate area. */
export const PONY_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: CORRAL.gate.x, z: CORRAL.gate.z },
  { x: CORRAL.gate.x - 2, z: CORRAL.gate.z + 1 },
  { x: CORRAL.gate.x, z: CORRAL.gate.z },
]));

/** The herd s ambient crossing: down Main Street from the east end to the west, slow and in a line, once a walk at a fixed walk second, keeping 1.5 m from her path and never turning toward her (the spec s 6.4). */
export const HERD_CROSSING = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 36, z: -14 },
  { x: 14, z: -14 },
  { x: -14, z: -14 },
  { x: -38, z: -14 },
]));

/** The prairie dogs: six burrow spots on the open flats west of the corral; they pop up and retreat when she nears, never hunted (the spec s 6.4). */
export const PRAIRIE_DOG_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -16, z: 16 },
  { x: -12, z: 19 },
  { x: -9, z: 15 },
  { x: -18, z: 21 },
  { x: -14, z: 23 },
  { x: -6, z: 18 },
]));

/** The jackrabbit s crossing: two marks on the flats between the corral and the cactus garden; it crosses and is gone, no chase (the spec s 6.4). */
export const JACKRABBIT_CROSSING = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 20, z: 24 },
  { x: 8, z: 20 },
]));

/** The hawk s circling marks under the Lookout: four points on a rough ring around the tower at ground level; the hawk circles above them and lands nowhere near her (the spec s 6.4). */
export const HAWK_RING = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 32.5, z: -4 },
  { x: 30, z: -6.5 },
  { x: 27.5, z: -4 },
  { x: 30, z: -1.5 },
]));

/** The job "Tumbleweed Round-up" (W1) start: out on the open flats where the wind first sends a rolling tumbleweed; follow, never catch (the spec s 8). */
export const JOB_WEED_START = freeze({ x: 14, z: -2 });

/** The job "Tumbleweed Round-up" (W1) end: the corral gate, where one weed is pounced into the catch pen and she reaches the gate. */
export const JOB_WEED_END = freeze({ x: CORRAL.gate.x, z: CORRAL.gate.z });

/** The job "Calf on the Trail" (W2) start: the cactus garden s west edge, where the calf bleats and the lead begins (the spec s 8); the spot varies by walk seed, this is its anchor. */
export const JOB_CALF_START = freeze({ x: CACTUS_GARDEN.minX + 8, z: CACTUS_GARDEN.minZ + 8 });

/** The job "Calf on the Trail" (W2) end: the corral, where the calf walks through the gap with both cats standing calm (the spec s 8, the needs-two moment). */
export const JOB_CALF_END = freeze({ x: CORRAL.gate.x, z: CORRAL.gate.z });

/** The job "Milk for the Bar" (W3) start: the General Store porch, where the milk can waits. */
export const JOB_MILK_START = freeze({ x: BUILDINGS[0].x, z: BUILDINGS[0].z + 4 });

/** The job "Milk for the Bar" (W3) end: the Milk Bar porch, at the counter, where the can is set down; milk and cocoa only, no bottles on shelves (the spec s 2). */
export const JOB_MILK_END = freeze({ x: BUILDINGS[1].x, z: BUILDINGS[1].z + 4 });

/** The ambient sound spots: the windmill s creak at the Lookout, the wind over the flats, the hoof sounds on the Long Trail and the calf s bleat near the garden. Calm and low; nothing can startle (the spec s 6.4). */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'windmill-creak', x: 32.5, z: -6 },
  { id: 'wind-flats', x: 10, z: -2 },
  { id: 'hooves-trail', x: 20, z: 2 },
  { id: 'calf-bleat', x: 26, z: 12 },
]));

/** The pony ride numbers the spec gives (s 6.1): vMin 1.6, vMax 4.5 m/s, lane half 0.8 m, a loop, no bumpers; the stick only nudges its pace; a ride ends at the corral in under 60 s at the slowest speed. */
export const RIDE_TIMING = freeze({
  vMin: 1.6,
  vMax: 4.5,
  laneHalfM: 0.8,
  maxRideS: 60,
});

/** The timing numbers the spec gives for the calm moments: the needs-two give-up is 90 s (nobody is stuck, solo walks never see one) and the herd keeps 1.5 m from her path (the spec s 6.4 and s 8). */
export const TIMING = freeze({
  needsTwoGiveUpS: 90,
  herdKeepOutM: 1.5,
});

/** How near she must be (metres) for each creature to notice her: it only turns to look, stands or ducks; none runs after her or away from the walk. */
export const NOTICE = freeze({ pony: 7, calf: 7, dog: 8, duckFrom: 6, duckTo: 3.5, rabbit: 9, sound: 13 });

/** How near she must be (metres) for a thing to offer a press. */
export const REACH = freeze({ pony: 2.8, calf: 2.6, burrow: 2.4, weed: 1.9 });

/** The herd's walk: it sets off down Main Street this many seconds into the walk, once, at this pace, nose to tail this far apart. A cow steps aside (sideways, never turning) so its middle stays `aside` m from her, no further north than `northZ` (the porches). */
export const HERD_WALK = freeze({ startS: 40, speed: 1.15, spacing: 3.1, aside: 1.9, northZ: -15.6 });

/** Where the tumbleweeds roll, west to east on the wind, each along its own clear lane (no building, tank, tower or cactus on any of them). They have no collider and never stop her. */
export const WEED_LANES = freeze([
  [-40, 23, -5.5], [-38, 22, -2], [-36, 20, 1.5], [-40, 18, 5], [-22, 20, 24.5], [-20, 40, 28], [-24, 38, 33], [-38, 22, 8],
].map(([fromX, toX, z]) => freeze({ from: freeze({ x: fromX, z }), to: freeze({ x: toX, z }) })));

/** The life counts: the herd is 10 cattle (the spec s 10 s budget line; s 6.4 says 8 to 12), the prairie dogs are 6, the tumbleweeds are 8 in view at a time, and there is one pony, one jackrabbit and one hawk; none of them is prey and none can be hurt (the spec s 2 and s 6.4). */
export const LIFE_COUNTS = freeze({
  cattle: 10,
  prairieDogs: 6,
  tumbleweedsInView: 8,
  ponies: 1,
  jackrabbits: 1,
  hawks: 1,
});
