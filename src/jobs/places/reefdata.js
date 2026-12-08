// =============================================================================
// PLACE JOBS, THE REEF: WHERE THINGS ARE (task 21). Plain numbers; a lazy jobs-chunk file that imports nothing from src/world/ (a Reef stage must not be pulled into the
// jobs chunk): every number copied from the Reef's own plan is held equal by test/jobsreef.test.js. North is -z, heights are metres over the seabed unless a name says "world y".
// =============================================================================
export const SPAWN = Object.freeze({ x: 0, z: 36 });
export const BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
export const FLOAT_MAX = 2.2; // placephysics.js reef.floatMax
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- R1: Sela's lost hatchling --------------------------------------------------------------------------------------------
// Sela circles at the Kelp Garden's east edge (its middle is (-24, 16), radius 12) and keeps turning toward the kelp, where her little one hides.
export const SELA_HOME = P(-12.5, 17); // the middle of her circle, and where she waits at the end
export const SELA_LOOP = Object.freeze([P(-12.5, 13.5), P(-4, 23), P(-12.5, 20.5), P(-16, 17)]); // (one corner of her circle swings out toward the arch, into view from the spawn)
export const SELA_LIFT = 1.5; // metres over the seabed she swims at (reefcritters.js)
export const SELA_TO = P(-9.5, 19); // step 1 ends within 4 m of here
export const HATCH = Object.freeze([P(-18, 13), P(-21.5, 20), P(-26.5, 16)]); // the three clumps she checks; the hatchling is in the last
export const HATCH_LIFT = 1.4;
export const HATCH_SCALE = 0.8; // of Sela's own model (which is drawn 1.15 times its plan): a 0.7 m shell, flippers spanning about 1.6 m
export const HATCH_PATH = Object.freeze([P(-26.5, 16), P(-28.5, 22), P(-23.5, 26), P(-20.5, 22.5)]); // darts through the kelp to the open sand
export const HATCH_HIDES = Object.freeze([P(-29.5, 19), P(-25, 24.5)]);
export const HATCH_END = HATCH_PATH.at(-1);
export const HATCH_HOME = P(-14.3, 18.3); // where the hatchling counts as home: 2.2 m short of Sela, on the way it comes (it trails the cat by 2.5 m, so she walks right up to Sela)
export const R1_RETRY = Object.freeze({ search: P(-14.5, 17.5), follow: P(-24.5, 18.5), lead: P(-17.5, 21) });
export const OFFSHORE = P(-40, 11); // the two swim off toward the Kelp Garden's far side, into the fog

// ---- R2: the divers' camera -----------------------------------------------------------------------------------------------
// The coral den's octopus (reefseals.js OCTOPI[0]) holds the camera. (The design's (-36.3, -24.5) and (7, -10) are the moray eels' cracks, not octopus dens.)
export const DEN = Object.freeze({ id: 0, x: 10.5, z: -7, yaw: 0.67 });
export const MOUTH = P(DEN.x + Math.sin(DEN.yaw) * 0.9, DEN.z + Math.cos(DEN.yaw) * 0.9); // reefseals.js denMouth
export const SIDE = P(DEN.x, DEN.z - 1.9); // behind the den, on its north side (outside both of the octopus's looks): where the sneak ends. From there the next hand-off looks away from the den toward the glass
export const R2_TO = P(15, -1.5); // step 1 ends within 3.5 m of here, off to the side of the den's view
export const R2_RETRY = P(14.5, -2.5);
export const GLASS = Object.freeze({ x: 11, z: -28 }); // the job's sea-glass (lilac): well clear of the collectible reef-8 at (6, -24), which stays collectible
export const CAMERA_AT = P(DEN.x + Math.sin(DEN.yaw) * 1.9, DEN.z + Math.cos(DEN.yaw) * 1.9); // where the swapped camera lies
export const DIVER_PIN = Object.freeze({ x: 22, z: -1, level: 3.0 }); // the two drifting divers hover here, over the sand east of the Coral Garden
export const DIVER_WHERE = Object.freeze({ x: 22, z: -1, y: 2.51, r: 2.2 }); // world y: the seabed there (0.61) plus 1.9, inside the float (0 to 2.2)

// ---- R3: the dark lanterns ------------------------------------------------------------------------------------------------
export const LANTERNS = Object.freeze([P(12.5, -15.5), P(16.6, -19.6), P(21.2, -16.4)]); // reefwing.js LANTERNS (touch radius 1.8)
export const LANTERN_MID = P(16.8, -17.2);
export const CAVE_MOUTH = P(-37.2, -37); // reefdeep.js GLOW: the cleft's long axis is z -37, its mouth at x -39.2, its floor ends at -44.1
export const CAVE_BACK = P(-41.5, -37);
export const CAVE_GLOW = P(-42, -37);
export const SCHOOL_START = P(-42.3, -37);
export const SCHOOL_LIFT = 1.4;
export const R3_RETRY = Object.freeze({ reach: P(-36.5, -37), lead: P(-30, -36) });
export const PERMS = Object.freeze([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((p) => Object.freeze(p)));

// ---- the lures that lead the eye from the spawn (the Docks' runner rat, under the sea) ------------------------------------------------
export const LURE_ROUTE = Object.freeze([P(-2, 31.5), P(-5, 27.5), P(-22, 8), P(-32, -14), P(-38, -30), P(-41.5, -37)]); // R3: one glowing fish out of the arch's side to the Glow Cave
export const DIVER_FROM = P(5, 29); // R2: the divers first hover above the spawn court, then swim on toward the den and wait over DIVER_PIN
export const TRAIL_FROM = P(6, 27);
export const LURE_HATCH = Object.freeze([P(-1, 31.5), P(-3.5, 27), P(-8, 21), P(-12, 18.5)]); // R1: a small olive fish darts from the arch toward Sela
