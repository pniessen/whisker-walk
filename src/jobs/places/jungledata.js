// =============================================================================
// PLACE JOBS, THE JUNGLE LODGE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z; y is the world's own height.
// Read with src/world/jungleplan.js (the ring, the lodge, the grove, the river and its log bridge, the canopy hill), src/world/junglewingplan.js (the low branch of the canopy walk's tree) and
// test/jobsjungle.test.js, which holds every number here equal to the world's own and walks every point on foot. THE NEST sits on the low branch (one hop of 1 m, no skill): the canopy walk's
// own planks (6.2 m) are only for looking at (junglewingplan.js: "she cannot climb it"), so the nest is the walk's tree's lowest limb.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const P3 = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => Object.freeze({ x, y, z });

export const SPAWN = P(0, 32); // the stone ring, facing north
export const BRANCH_Y = 2.32; // the low branch's top (junglewingplan.js branchY(): the hill's 1.32 and the branch's 1.0)

// THE CHICK: a baby parrot on the ground in the fruit grove (the grove is jungleplan.js GROVE: x -26, z 2, r 8), peeping. It hops east, north of the lodge, to the log bridge's south end.
export const CHICK_START = P(-24, 4.2);
/** @type {readonly { x: number, z: number, stop?: number }[]} */
export const CHICK_PATH = Object.freeze([
  Object.freeze({ x: -24, z: 4.2 }),
  Object.freeze({ x: -17, z: 5.5, stop: 1.2 }),
  Object.freeze({ x: -9, z: 4.5 }),
  Object.freeze({ x: -1, z: 3.5, stop: 1.2 }),
  Object.freeze({ x: 6, z: 1.5 }),
  Object.freeze({ x: 9.2, z: -0.4 }),
]);
export const CHICK_END = CHICK_PATH[CHICK_PATH.length - 1];
export const CHICK_SPEED = 1.9;
export const CHICK_SCALE = 1.4; // times the item's own mesh (itemmeshes.js parrotchick: about 0.45 m): the chick that hops is the chick she picks up, a little bigger so it reads across the grove
export const HOP_LEN = 0.5; // m of ground per hop
export const LISTEN_WHERE = Object.freeze({ x: -19.5, z: 5.5, r: 4.5 }); // in the grove's east side, the chick within 5 m
export const FOLLOW_WHERE = Object.freeze({ x: CHICK_END.x, z: CHICK_END.z, r: 2.2 });
export const FOLLOW_RETRY = P(-14, 5);
export const GRAB_WHERE = Object.freeze({ x: CHICK_END.x, z: CHICK_END.z, r: 1.6 });

// THE NEST: a bowl of twigs on the low branch, a metre in from its outer end. She delivers standing on the branch (the perch, 1.0 m over the hill).
export const PERCH = P3(26, BRANCH_Y, -26.5);
export const NEST_AT = P3(26.55, BRANCH_Y + 0.02, -27.05);
export const NEST_WHERE = Object.freeze({ x: PERCH.x, z: PERCH.z, r: 1.3, y: BRANCH_Y });
export const NEST_TREE = P(28.3, -28.3);
export const PARROT_PERCH = P3(NEST_AT.x + 0.8, BRANCH_Y + 0.35, NEST_AT.z - 0.7); // where the guide lands, on the trunk side of the nest, calling (the cat stands on the other side, at PERCH)
export const SIBLING_AT = P3(NEST_AT.x - 0.1, NEST_AT.y + 0.2, NEST_AT.z + 0.1); // a chick of the nest's own, peeping from the twigs (the finish puts the one she carries beside it)

// THE GUIDE PARROT (the world's macaw 0, driven): it starts in the air north-east of the spawn, dives low to the cat, circles her once, then leads, always above the next place, waiting when she falls behind.
export const GUIDE_FROM = P3(11, 6.5, 21);
export const GUIDE_ROUTE = Object.freeze([P3(-9, 3.6, 26), P3(-16.5, 3.8, 17), P3(-19, 3.8, 9.5), P3(-23.5, 3.4, 5)]); // west round the lodge to the grove
export const NEST_ROUTE = Object.freeze([P3(10, 3.4, -5), P3(13.5, 3.6, -14), P3(20, 4.2, -21), P3(25, 4.6, -25.2)]); // over the log bridge and up the hill to the nest
export const SWOOP_AT = 4.5; // m in front of the cat: the guide circles there, where the camera sees it
export const CIRCLE_SECS = 3.2;
export const LEAD_FAR = 9; // m: the cat has fallen this far behind and the parrot circles in place
export const LEAD_NEAR = 5;
export const GUIDE_SPEED = 4.5;
export const SWOOP_SPEED = 8;

// THE PARENT PARROT (the world's macaw 1, driven): circles above the canopy walk's tree, calling, and comes down to the nest when the cat is near.
export const MUM_HIGH = Object.freeze({ x: 29, z: -27.5, y: 9, r: 3.2 });
export const MUM_NEAR = Object.freeze({ x: NEST_AT.x, z: NEST_AT.z, y: BRANCH_Y + 1.9, r: 1.5 });
export const MUM_COMES = 16; // m from the nest: she comes down

export const GLIMPSE = Object.freeze([
  Object.freeze({ x: -17, y: 2.2, z: 9, lookX: CHICK_START.x, lookY: 0.4, lookZ: CHICK_START.z }), // the chick in the grove
  Object.freeze({ x: 17.5, y: 4.2, z: -15.5, lookX: NEST_AT.x, lookY: BRANCH_Y + 0.6, lookZ: NEST_AT.z }), // the nest on the low branch, a parrot over it
]);
