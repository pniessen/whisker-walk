// Where the Driftwood Raft's things are at the Seaside (index.js). Data only. The frame lies on the sand between the boardwalk
// and the water at the south end, away from the pools Mochi's later chapter wants; the sandbar is out past the pier's end.
const at = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const RAFT = at(23.5, -30.5);
// three heaps of sand over the frame, dug away one by one
export const DIGS = Object.freeze([at(22.05, -30.3), at(23.8, -29.25), at(23.85, -31.75)]);
// the driftwood planks along the tide line
export const PLANKS = Object.freeze([at(23.8, 32), at(23.6, 11), at(23.9, -17)]);
// where each plank goes on the frame, west to east (offsets are along x)
export const SLOTS = Object.freeze([-0.7, 0, 0.7].map((dx) => at(RAFT.x + dx, RAFT.z)));
export const SANDBAR = at(52, -14);
export const R = Object.freeze({ dig: 1, lay: 1.4 });
// the look from the frame out to the sandbar, once it is dug free
export const GLIMPSE = Object.freeze([
  Object.freeze({ x: 20.5, y: 3.2, z: -32.5, lookX: SANDBAR.x, lookY: 0.5, lookZ: SANDBAR.z }),
  Object.freeze({ x: 33, y: 3.4, z: -20, lookX: SANDBAR.x, lookY: 0.5, lookZ: SANDBAR.z }),
]);
