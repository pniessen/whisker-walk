// Where the Odd Sock Mystery's things are: pure numbers on the open lawn between the side street and the dog's yard (x east, z south,
// y over the grass). Everything is clear of the area's colliders, finds, errand flags and job zones (test/sockstory.test.js).
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// The washing line (it runs along x) and the woman beside its east post.
export const POSTS = Object.freeze([pt(22, -5), pt(26, -5)]);
export const LINE_Y = 0.95;
export const WOMAN = Object.freeze({ x: 27.4, z: -5.4, yaw: -1.9 });
export const BOARD = pt(27.1, -6.5); // where she lays out what she has: the peg thread, the drag line and the stub

// Chapter 1: the two clues and the far end of the sock's trail.
export const PEG = pt(23.2, -4.6);
export const DRAG_FROM = pt(24.6, -5.3);
export const TRAIL_END = pt(23.4, -11.2);
export const WRONG_TRAILS = Object.freeze([
  Object.freeze({ from: pt(22.6, -5.5), to: pt(20.2, -14.4) }),
  Object.freeze({ from: pt(25.4, -5.5), to: pt(29.4, -1.4) }),
]);

// Chapter 2: one patch of bare earth for each suspect. The dog's is on his own lawn, near its open edge (3.1 m from the
// middle of a 4 m yard: a creeping cat is unseen there, a trotting one is chased off).
export const SUSPECTS = Object.freeze(/** @type {const} */ (['dog', 'squirrel', 'mouse']));
export const PATCHES = Object.freeze({ dog: pt(22.3, -20.95), squirrel: pt(32.5, -16.8), mouse: pt(17.4, -9.2) });
export const AWAY_R = 15, AWAY_S = 20; // a patch changes once she has been this far from it for this long

// Chapter 3: the porch. A raised floor on four posts with a roof over it, open toward the line (+z), a wall at the back.
export const PORCH = Object.freeze({ x: 30.2, z: -11.1, w: 3.2, d: 2.0, deck: 0.68, roof: 1.32 });
export const NEST = pt(31.0, -11.7);
export const BLOCK_AT = pt(30.4, -10.8); // where the mouse stands in her way
export const ROOF_PERCHES = Object.freeze([
  Object.freeze({ x: 29.4, z: -10.35, y: 1.35, kind: 'roof' }),
  Object.freeze({ x: 30.9, z: -11.2, y: 1.38, kind: 'roof' }),
]);
export const CRACK = pt(30.9, -11.2); // the gap between the roof boards (the squirrel's case)
export const HOLLOW = pt(20, -7.15); // the foot of the oak at (20, -8): the wrong place to look

// The soft things lying about once the nest is found. Only the pompom is soft, dry and small.
export const SOFT = Object.freeze({ pompom: pt(24.6, -15.4), flannel: pt(20.6, -12.4), towel: pt(27.2, -14.6) });

// The squirrel's case: nut shells from the line to the porch, and a few at the oak.
export const SHELLS = Object.freeze([pt(26.4, -6.6), pt(27.3, -7.7), pt(28.2, -8.6), pt(28.9, -9.5), pt(29.5, -9.9)]);
export const OAK_SHELLS = Object.freeze([pt(19.7, -7.0), pt(20.4, -7.1)]);

// The story's own lawn. A place job never lays its things here (the seed job and the gate job are west of it), so on it she may
// carry the story's things while a job waits; off it, a running job gets her mouth back.
export const LAWN = Object.freeze({ minX: 15, maxX: 36, minZ: -23, maxZ: 0 });

// How near she must be.
export const R = Object.freeze({
  woman: 1.4, clue: 0.9, end: 1.1, patch: 1.0, thing: 0.85, nest: 1.25, porch: 2.4, hollow: 1.0, crack: 1.5,
});
