// =============================================================================
// PLACE JOBS, THE CRYSTAL CAVE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z; y is the world's own height.
// Read with src/world/crystalplan.js (the spawn court, the return arch), src/world/crystalgrottoplan.js (the forge's stone shelf, the cave's one hop-up ledge outside the pool) and
// test/jobscrystal.test.js, which holds every number here equal to the world's own and walks every point on foot. NO new static geometry: the mother bat hangs under the return arch's lintel,
// the pup clings to the forge shelf, and the drift is a handful of the cave's own glow-bugs.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const P3 = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => Object.freeze({ x, y, z });

export const SPAWN = P(0, 28); // the spawn court, facing north to the return arch
export const ARCH = P(0, 24.5); // the gate: the cat must stay clear of it (GATE_REACH 1.6 m), never walk into it
export const ARCH_LINTEL_Y = 3.06; // the underside of the lintel's pale plate (crystalparts.js drawSpawn: h 3.4 - 0.25 - 0.09)
export const MOTHER_AT = P3(0, 2.6, 25.15); // hanging upside down under the lintel, in front of the arch's door of light

// THE FIRST STEP: the listen spot is the hall's mouth itself, the very point the job is noticed from (noticeR 5.5), so she walks 3.5 m or more to it from any side.
// THE DRIFT: ten of the cave's own glow-bugs rest low just past the hall's mouth, lift off when she gets there and drift west along the hall to the forge, waiting when she falls behind.
export const HALL_LOOK = P(-14, 24); // where Lumi turns (the dark side hall)
export const LUMI_PAUSE = P(-10.8, 26.1); // where Lumi drifts to ahead of the cat and waits, glowing: the west hall's mouth, just past the listen spot (the first lead)
export const HALL_MOUTH = P(-9.5, 25.2); // a little way into the hall: the faint pup squeak comes from here, the first step's picture looks this way, and the listen spot is here
/** @type {readonly { x: number, z: number, stop?: number }[]} */
export const BUG_PATH = Object.freeze([
  Object.freeze({ x: -10.6, z: 24.9 }),
  Object.freeze({ x: -14.8, z: 24, stop: 1 }),
  Object.freeze({ x: -18.2, z: 23 }),
  Object.freeze({ x: -20.8, z: 22.2 }),
]);
export const BUG_START = BUG_PATH[0];
export const BUG_END = BUG_PATH[BUG_PATH.length - 1];
export const BUG_SPEED = 1.7;
export const BUG_COUNT = 10; // at most 12 (the world's flag), and fewer than the lowest rung's bugs (14)
export const BUG_RING = 0.8; // m: the drift's loose ring
export const BUG_HEIGHT = 1.5; // m over the floor
export const BUG_REST = 0.25; // m over the floor while they wait to be found (step 1)
export const LISTEN_WHERE = Object.freeze({ x: HALL_MOUTH.x, z: HALL_MOUTH.z, r: 2 });
export const FOLLOW_WHERE = Object.freeze({ x: BUG_END.x, z: BUG_END.z, r: 2.2 });
export const FOLLOW_RETRY = P(-7, 27);

// THE PUP: clings to the forge's stone shelf (a hop of 0.6 m from the floor beside it; one metre over the floor's own zero, under the 1.6 m a cat climbs: no skill).
export const SHELF = Object.freeze({ x: -24.4, z: 19.6, y: 1.0 });
export const SHELF_FROM = P(-24.4, 20.7); // the floor she hops from
export const SHELF_TOP = 1.41; // the drawn top of the shelf: the floor at the golden mouse (0.41) plus the shelf's 1.0 m (crystalgrottoparts.js), a little over the perch's 1.0 the climb rules use
export const PUP_AT = P3(-23.9, SHELF_TOP + 0.4, 19.6); // on the shelf's east end (the golden mouse sits at its west end), wings half open over the stone
export const REACH_WHERE = Object.freeze({ x: SHELF.x, z: SHELF.z, y: SHELF.y, r: 1.6 });
export const REACH_RETRY = P(-22.2, 22.6);

// THE WAY HOME: the pup flutters after her back across the hall to its mother; it stops short of the arch and she must never be led into the gate.
export const PUP_HOME = P(-1, 26.9);
export const LEAD_WHERE = Object.freeze({ x: 0, z: 27.5, r: 2.6 });
export const LEAD = Object.freeze({ near: 1.4, far: 7, call: 11, speed: 2.6 });
export const PUP_HOVER = 1.15; // m over the floor while it flutters

export const MOTHER_SCALE = 1.5;
export const PUP_SCALE = 1.2; // (0.6 at least: a pup the child can spot)
export const PUP_PERCH_SCALE = 1.9; // bigger than life while it clings to the shelf, to be seen in the pink glare; back to PUP_SCALE once it flies after her
export const LUMI_SOFT = 0.75, LUMI_FLARE = 2.2; // her glow while she waits to be found, and when the cat gets there
export const ARCH_MARK_HEIGHT = 12; // m: the shared cue pillar at the arch while the pup follows (step 4)
export const LUMI_HOLD = 7; // s she stays turned and bright
export const LUMI_WAIT = 16; // s she waits at the hall's mouth (the first step only) before she is hers again

export const GLIMPSE = Object.freeze([
  Object.freeze({ x: -7, y: 2.6, z: 33, lookX: PUP_AT.x, lookY: 1.5, lookZ: PUP_AT.z }), // the pup on the shelf, far across the hall
  Object.freeze({ x: 0.5, y: 2.2, z: 32.5, lookX: MOTHER_AT.x, lookY: 2.5, lookZ: MOTHER_AT.z }), // the mother under the arch, where it ends
]);
