// =============================================================================
// PLACE JOBS, LIGHTHOUSE POINT: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z.
// Read with src/world/lighthouseplan.js (the cove, the six rock pools, the high pool ledge, the cliff path, the keeper's cottage) and test/jobslighthouse.test.js, which holds every
// number here equal to the world's own and walks every point. The cove and the pools are flat (y 0); the cottage stands on the plateau (y 6), up the cliff path.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(14, 36); // the cove beach, facing north
export const PLATEAU_Y = 6;

// The keeper's cottage: its door is on the east side; her cat paces there (src/world/lighthousecats.js, KEEPER_DOOR) and the keeper stands by it in this job.
export const DOOR = P(-28, -7);
export const KEEPER_AT = P(-28.4, -9);
export const KEEPER_FACES = P(-24, -2); // she looks down the path the cat comes up
export const DELIVER = Object.freeze({ x: -27.2, z: -7.1, r: 3 }); // the front of the house

// BISCUIT, the keeper's cat (adopted: lighthousecats.js honours userData.jobHeld). She comes out from behind the boat to meet the cat, sits, looks and mews toward the crab and the pools.
export const BISC_FROM = P(9.4, 33.6);
export const BISC_MEET = P(15.2, 31.4); // ~5 m in front of the spawn, a little left of straight on
export const BISC_TAG = 4.5; // m she keeps from the cat while the cat follows the crab (she trots after it, never ahead)
export const BISC_FAR = 7.5; // m behind which the cat has fallen: she waits and looks back
export const LEAD = Object.freeze([P(1.5, 14.8), P(-6, 15.5), P(-14, 15.5), P(-25, 15.5), P(-25, 10), P(-25, 4), P(-27.2, -4.6)]); // the cliff path then the plateau, a few metres at a time
export const BISC_LEAD_SPEED = 2.7;
export const BISC_SIT = P(-27.2, -5.8); // where she sits at the door in the finish, facing it

// THE CRAB (the job's own: the cove's little sprite crabs and the pool's crab moment sit this walk out). It starts east of the spawn, scuttles to its hole in plain view, then leads
// the cat to the ledge by the first rock pool, climbs it with the glasses, and when she is up there drops them and slips into the pool.
export const CRAB_FROM = P(21.4, 33.4);
/** @type {readonly { x: number, z: number, stop?: number }[]} */ export const CRAB_PATH = Object.freeze([P(18.3, 29.5), Object.freeze({ x: 15.4, z: 26.6, stop: 0.9 }), P(12.8, 23.4), Object.freeze({ x: 10.6, z: 19.6, stop: 0.9 }), P(9.4, 16.6), P(7.9, 14.4)]);
export const CRAB_SPEED = 2.3;
export const CRAB_RETRY = P(15.8, 31.6);
export const LEDGE = Object.freeze({ x: 6, z: 12, y: 0.72, r: 0.75 }); // the high pool ledge (a perch, LIGHTHOUSE_PERCHES): a boulder a cat with no skill hops onto; a golden mouse sits on its top
export const LEDGE_TOP = P(6.4, 12.3); // where the crab waits on it (the golden mouse is at the ledge's middle, (6, 12): the crab sits clear of it, and so do the glasses)
export const LEDGE_WHERE = Object.freeze({ x: 6, z: 12, r: 1.4, y: 0.72 });
export const LEDGE_RETRY = P(8.9, 15.2);
export const DROP = P(8.4, 13.6); // the glasses fall in the sand at the ledge's foot, beside the first pool (12, 14)
export const POOL_RIM = P(10.6, 13.9); // the crab's way out: into the first pool
export const POOL = Object.freeze({ x: 12, z: 14, r: 1.8 });
