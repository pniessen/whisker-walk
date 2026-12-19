// QUILLA AND THE HIDING CLOUD: where things stand (world/terracesplan.js: north is -z, the pool on the water terrace in the south, the high terrace in the north). Numbers only, read from the world's own plan.
// Quilla, a baby llama, stands on the high terrace's ledge; three veils of cloud hide the way up (the bridge's, the fourth terrace's, the ledge's); the herd is in the pen on the fourth terrace.
import { BRIDGE, PEN, ANCHORS, TERRACE_LEVELS } from '../../world/terracesplan.js';
import { PEN_GATE } from '../../world/terraceslifeplan.js';

const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const LEDGE = P(ANCHORS.ledge.x, ANCHORS.ledge.z); // where Quilla stands, hidden, on the high terrace
export const BRIDGE_MID = Object.freeze({ x: 0, z: BRIDGE.z, y: BRIDGE.y });
export const QUILLA_HOME = P(PEN.x - 0.2, PEN.z + 2.0); // beside the young llama, just inside the pen's gate
export const HOME_GATE = P(PEN_GATE.x, PEN_GATE.z);
/** The three veils: a soft cloud over the way up, each lifting in its turn. `y` is the terrace it lies on, `r` how far it spreads, `reach` how near she must come to lift it. */
export const VEILS = Object.freeze([
  Object.freeze({ id: 'bridge', x: 11, z: -2, y: TERRACE_LEVELS[2], r: 5, reach: 0 }), // over the east half of the third terrace and the stair up: lifts while she is on the bridge
  Object.freeze({ id: 'fourth', x: -4, z: -13.5, y: TERRACE_LEVELS[3], r: 6, reach: 11 }), // over the fourth terrace's west end, where the stair to the high terrace is
  Object.freeze({ id: 'ledge', x: LEDGE.x - 1, z: LEDGE.z + 1, y: TERRACE_LEVELS[4], r: 5.5, reach: 9 }), // over the ledge, round Quilla
]);
