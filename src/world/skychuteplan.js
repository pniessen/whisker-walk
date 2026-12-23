// =============================================================================
// SKYREACH: THE PARACHUTE'S PLAN (off with ?skychute=0). Pure data and pure helpers, no three.js: the third cloud high above the gap, its pad on island A,
// the rack, the step, the target cushion on B, the safe spots a drift may end on, the six cloud rings and the five toys' places. The rules are skychute.js;
// the meshes skychuteparts.js and skyreachtoyparts.js; the walk's side skychutestage.js. Read by the tests (test/skychute*.test.js) too.
//
// Every spot here is clear: well inside a rim, off the path, the pads, the stones, the flowers, the bell and the cushion (the plan test sweeps them).
// =============================================================================

import { rimPuffs } from './skyreachplan.js';

const freeze = Object.freeze;

// The third cloud: a round cloud 30 m up, high above the gap and a little north of the line between the islands (A reaches x 12.6 at z -8, B starts at x 27).
export const CLOUD_C = freeze({ id: 'C', x: 21, z: -8, rx: 4.5, rz: 4.5, r: 4.5, top: 30 });
// Its rim of puffs, the colliders that keep her on it (the walk's floor, CLOUD_C_FLOOR given as skyreach.js `floors`, holds her up there: src/floors.js).
export const CLOUD_C_COLLIDERS = freeze(rimPuffs(CLOUD_C).map((p) => freeze({ x: p.x, z: p.z, r: p.r })));
export const CLOUD_C_FLOOR = freeze({ x: CLOUD_C.x, z: CLOUD_C.z, r: CLOUD_C.r, top: CLOUD_C.top });

// The round-and-round updraft on island A, north-east of the path; the soft way back down from the cloud.
export const PAD_C = freeze({ id: 'pad-c', x: 8, z: -8, r: 1.6 });
export const ARRIVE_C = freeze({ x: 18.6, z: -7.6, yaw: -Math.PI / 2 }); // she steps off the spiral facing east, at the far view
export const DOWN_C = freeze({ id: 'down-c', x: 18.6, z: -10, r: 1.1 }); // the down-draft on the cloud: it spirals her back to pad C (never stuck up there)
export const RACK = freeze({ x: 21.5, z: -11.2 }); // three parachutes on pegs
export const CORNER = freeze({ x: 21.5, z: -4.9 }); // the cosy corner: a cushion and the view south over both islands
export const STEP = freeze({ x: 24.3, z: -8 }); // the soft jumping-off step on the east rim, facing B
export const STEP_EDGE = freeze({ x: 25.6, z: -8 }); // where her paws leave the cloud
export const REACH_C = freeze({ pad: 1.6, down: 1.2, rack: 1.9, step: 1.8, corner: 1.8 });

// The big target cushion on B: three circles, the closer to the middle the bigger the petal puff.
export const TARGET = freeze({ x: 35.5, z: -3.5 });
export const CIRCLES = freeze([0.6, 1.2, 1.8]);
export const TARGET_R = 2.1; // the cushion's own edge: a landing on the target stays inside it

// Other safe spots a drift may end on (the nearest free one, if she steered far from the target): clear grass on B and the east end of A.
export const SAFE_SPOTS = freeze([TARGET, freeze({ x: 33.4, z: 1.2 }), freeze({ x: 38.2, z: -0.4 }), freeze({ x: 12.4, z: -5.2 }), freeze({ x: 11.8, z: 4.6 })]);

// The three parachutes on the rack: a paw print, a rainbow, bumble-bee stripes.
export const CHUTES = freeze([
  freeze({ id: 'paw', colours: freeze([0xf6a6b8, 0xfff3f0]), at: freeze({ x: 20.6, z: -11.4 }) }),
  freeze({ id: 'rainbow', colours: freeze([0xf27b7b, 0xf6b26b, 0xf7e27a, 0x8fd18f, 0x7fb4e8, 0xb59ae6]), at: freeze({ x: 21.5, z: -11.6 }) }),
  freeze({ id: 'bee', colours: freeze([0xf7d64a, 0x3b3530]), at: freeze({ x: 22.4, z: -11.4 }) }),
]);

// The toys (island A, both cats): where each stands and how far it hears her.
export const HARP = freeze({ x0: -3.6, x1: 0.6, z: 4.9, strings: 8, reach: 1.5 }); // a low frame of strings along the grass: walk beside it
export const DRUMS = freeze([freeze({ x: 6.2, z: 5.8, r: 0.85, note: 0 }), freeze({ x: 7.9, z: 7.4, r: 0.8, note: 1 }), freeze({ x: 9.7, z: 6.3, r: 0.75, note: 2 })]);
export const PINWHEELS = freeze([[-3, -9.4], [-1.8, -8.4], [-0.6, -9.6], [0.6, -8.6], [-2.4, -10.6], [-0.2, -10.8]].map(([x, z]) => freeze({ x, z })));
export const PINWHEEL_REACH = 2.4;
export const VANE = freeze({ x: -6.4, z: -9, reach: 2.2 });
export const PIPE = freeze({ x: -6.2, z: 8.2, reach: 2.2 });

/** @param {{ x: number, z: number }} a @param {number} x @param {number} z */
export const near = (a, x, z) => Math.hypot(x - a.x, z - a.z);
/** Is (x, z) on the third cloud's top (inside the rim)? @param {number} x @param {number} z */
export const onCloudC = (x, z) => near(CLOUD_C, x, z) < CLOUD_C.r - 0.2;
