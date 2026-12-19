// =============================================================================
// PLACE JOBS, ANDEAN TERRACES: WHERE THINGS ARE (lazy jobs chunk only). Numbers only, read from the world's own pure files (terracesplan.js, terraceslifeplan.js: no THREE), so a job and the picture can
// never disagree. x east, z south; the terraces' bounds are -30..30 both ways. Read with src/world/terraces.js and test/terraces.contract.test.js.
//   terraces-lead   Lead the llamas down   listen (the mother calls in the pen), lead (the young llama and the family follow down the stairs and the bridge), listen (they drink)
//   terraces-maize  Maize for the pen      listen (a light at the store), carry (the bundle), carry (up two flights, over the bridge, to the pen's trough)
//   terraces-sun    The sun-stone          listen (at the standing stone), listen (watch the shadow swing into the groove), then it chimes
// =============================================================================
import * as P from '../../world/terracesplan.js';
import * as L from '../../world/terraceslifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- terraces-lead ----
export const PEN_LISTEN = pt(P.PEN.x, P.PEN.z + 2.8); // just inside the pen's gate, where the mother's call is heard
export const PEN_LISTEN_R = 3;
export const LEAD_START = pt(L.LLAMAS[0].home.x, L.LLAMAS[0].home.z); // the young llama
export const HERD_HOME = pt(L.POOL_BANK.x, L.POOL_BANK.z); // the pool's north bank
export const HERD_HOME_R = 2.4;
export const LEAD_NEAR = 2.2;
export const LEAD_FAR = 7;
export const LEAD_CALL = 15;
export const LEAD_SPEED = L.HERD.leadSpeed;
export const DRINK_HOLD = 2;
export const POOL_AT = pt(P.POOL.x, P.POOL.z);

// ---- terraces-maize ----
export const STORE_LISTEN = pt(P.ANCHORS.store.x, P.ANCHORS.store.z);
export const STORE_LISTEN_R = 3.2;
export const MAIZE_AT = pt(L.MAIZE_BUNDLE.x, L.MAIZE_BUNDLE.z);
export const MAIZE_R = 1.5;
export const TROUGH_AT = Object.freeze({ x: L.TROUGH.x, z: L.TROUGH.z, y: L.TROUGH.y });
export const TROUGH_R = 1.6;

// ---- terraces-door (the needs-two moment is MOMENTS['terraces-door'], src/jobs/needstwo.js: two sun marks, a stone door in the fourth terrace's north wall) ----
export const DOOR_AT = pt(-1, -17.7);
export const DOOR_LISTEN = pt(-1, -14.8); // in front of the door, between the two sun marks
export const DOOR_LISTEN_R = 3.4;
export const DOOR_LOOK_HOLD = 2;

// ---- terraces-sun ----
export const STONE_AT = pt(P.STANDING_STONE.x, P.STANDING_STONE.z);
export const STONE_SPOT = L.STONE_SPOT;
export const STONE_R = 3;
export const WATCH_R = 80; // the watching step is done wherever she is when the shadow lies in the groove (nobody is stuck: she may wander off)
export const SUN_WAIT = L.SUN_WAIT; // seconds from the step's start (the loop restarted at its rising half) to the shadow in the groove
export const GLOW_HOLD = 2.5; // seconds the groove glows and rings before the finish
export const GROOVE_END = L.GROOVE_END;
