// Where things stand in the Park for the Blackbirds' Tree (world/park.js: the oak at (4.5, 27.3) with its branch perch at y 2.1,
// the bench (3, 26), the fountain (0, 20) and its r 3 collider, the pond (-14, 2) r 7, the bushes (10, 18) and (-10, 26), the lamp
// posts (2, 40) and (-12, 10), the gate at (0, 45)). All y values are over the ground (the Park is flat).
/** @typedef {{ x: number, y: number, z: number }} At */

export const OAK = Object.freeze({ x: 4.5, z: 27.3 });
export const BRANCH_Y = 2.1;
export const NEST = Object.freeze({ x: 4.05, y: 2.3, z: 26.5 }); // on the oak's south-west limb, in view from the gate
export const SONG = Object.freeze({ x: 3.3, y: 3.85, z: 28.1 }); // the cock's singing branch
export const TOP = Object.freeze({ x: 4.6, y: 5.0, z: 27.6 }); // the very top
export const HIGH = Object.freeze({ x: 5.9, y: 4.4, z: 28.4 }); // a higher branch, where they go to scold
export const LAMP = Object.freeze({ x: 2, y: 3.62, z: 40 }); // the magpie's lamp post
export const HOPS = Object.freeze([{ x: 6.3, y: 3.1, z: 31 }, { x: 5.2, y: 3.4, z: 28.7 }, { x: 4.4, y: 2.6, z: 26.9 }]); // branch to branch to the nest
export const GONE = Object.freeze({ x: 24, y: 9, z: 72 }); // where a bird flies off to
export const GATE = Object.freeze({ x: 1.5, y: 1.9, z: 41.5 });
export const BENCHES = Object.freeze([{ x: 3, y: 0.58, z: 26 }, { x: -4, y: 0.58, z: 14 }, { x: -10, y: 0.58, z: -20 }]);
/** The three soft things lying about the Park (day 1), on the ground beside a bench, the fountain's rim and in long grass. */
export const LIES = Object.freeze({ wool: { x: -2.9, z: 15 }, moss: { x: 3.4, z: 22.9 }, feather: { x: -8, z: 32.5 } });
export const BUSHES = Object.freeze([{ x: 10, z: 18 }, { x: -10, z: 26 }]);
/** The fledglings: where each starts on the lawn, the bush it must be herded to. */
export const FLEDGE = Object.freeze([{ from: { x: 6.5, z: 22.5 }, bush: 0 }, { from: { x: -5.5, z: 30.5 }, bush: 1 }]);
/** Where the whole family waits on the lawn for the first flight. */
export const FAMILY = Object.freeze([{ x: 7.2, z: 24.2 }, { x: 8, z: 25.6 }, { x: 6.4, z: 25.8 }, { x: 7.4, z: 26.9 }]);
/** Round things a fledgling must never hop into: [x, z, radius]. */
export const KEEP_OUT = Object.freeze([[-14, 2, 8.5], [0, 20, 4.2], [4.5, 27.3, 0.9], [3, 26, 0.9], [6, 38, 2.6]]);
export const BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -45, maxZ: 46 });
export const CLOSE = Object.freeze({ nearOak: 6, still: 5, scold: 4.5 });
