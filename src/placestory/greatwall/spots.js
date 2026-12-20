// MOMO AND THE COLD BEACONS: where things stand (world/greatwallplan.js: the wall runs west to east, the south shoulder lies along it, the Gate is at the west end, the far tower at the east). Numbers only.
// Momo waits at the Gate's foot near where the walk begins; when the three beacons burn she trots east along the shoulder (z 18: clear of every stair, platform and pine) to the end of the ridge, and the magpie
// leads the cat there in five hops. Every spot is on the shoulder's own ground.
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const MOMO_HOME = P(-45, 18); // by the Gate, about 3.6 m from where the walk begins
export const RIDGE_END = P(47, 18); // the end of the ridge: she sits here to watch the wall glow
export const MAGPIE_SPOTS = Object.freeze([P(38.5, 17), P(40.8, 18.6), P(42.9, 17.2), P(44.4, 18.4), P(45.2, 16.1)]); // five hops, the last beside Momo
export const WATCH_AT = P(48.4, 16.6); // where the cat is when it is told: on Momo's far side, so the wall is behind her
