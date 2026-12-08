// THE OLD HOUSE STORY, WHERE EVERYTHING IS (lazy story chunk). Pure numbers and checks: no THREE. x east, z south, y the paws' height (ground 0, upstairs 2.4,
// attic 4.2, cellar -1.8). `face` is the way the little artist looked, as [x, z]. Held to the house's plan by test/housestory.test.js.
const f = Object.freeze;
/** @param {number} x @param {number} z @param {number} y @param {number[]} face */
const at = (x, z, y, face) => f({ x, z, y, face: f(face) });
const NORTH = [0, -1];
const SOUTH = [0, 1];
const EAST = [1, 0];
const WEST = [-1, 0];
// South, turned a little to the east: on a phone held upright the view is narrow, and this way the globe is in it from the bookcase's top.
const SOUTH_BY_GLOBE = [Math.sin(0.19), Math.cos(0.19)];

export const CAT_AT = f({ x: 2.8, z: 3.2, y: 0 }); // the cushion, east of the foot of the main stair
export const CAT_YAW = 2.84; // she faces the front door (the model faces -z)
export const CUSHION_H = 0.1;
export const SEAT = f({ r: 0.35 }); // her collider

export const SPOT = f({ near: 1.2, high: 0.5, turn: Math.PI / 4, greet: 3, hint: 2, ask: 1.5, leave: 2.6 });

// The five corner drawings, then three nap drawings. `like`: a look-alike corner that matches the shapes and fails on the second clue.
// `floor` names where it is for her head and ears after two misses.
export const CORNERS = f([
  f({ id: 'chair', spot: at(-9.6, 4.8, 0, WEST), like: at(12.8, 8.8, 0, WEST), floor: 'library' }),
  f({ id: 'table', spot: at(9, -1.2, 0, NORTH), like: at(9, -5.3, 0, SOUTH), floor: 'kitchen' }),
  f({ id: 'high', spot: at(-9.3, 2.55, 2.25, SOUTH_BY_GLOBE), like: at(-12.4, 2.55, 2.25, SOUTH), floor: 'library' }),
  f({ id: 'barrels', spot: at(22.4, -0.55, -1.8, EAST), like: at(27.1, -0.55, -1.8, WEST), floor: 'cellar' }),
  f({ id: 'mirror', spot: at(-19.2, -11, 4.2, WEST), like: at(-20.4, -14.6, 4.2, [-Math.SQRT1_2, Math.SQRT1_2]), floor: 'attic' }),
]);
export const NAPS = f([
  f({ id: 'clock', spot: at(-2.9, 3.7, 0, NORTH), floor: 'hall' }),
  f({ id: 'piano', spot: at(8.7, 9.8, 0, SOUTH), floor: 'parlour' }),
  f({ id: 'bed', spot: at(-1.6, -12, 2.4, EAST), floor: 'bedroom' }),
]);

// Where she turns her head and ears for a room: the way there as seen from her cushion (the stairs for the floors above, the kitchen for the cellar).
export const LOOKS = f({
  hall: f({ x: 0, y: 0.8, z: 8 }),
  library: f({ x: -9, y: 0.6, z: 7 }),
  parlour: f({ x: 10, y: 0.4, z: 7 }),
  kitchen: f({ x: 8, y: 0.4, z: -3 }),
  bedroom: f({ x: 0, y: 3.2, z: -4 }),
  upstairs: f({ x: 0, y: 3.2, z: -4 }),
  attic: f({ x: -1.5, y: 5, z: -4 }),
  cellar: f({ x: 12, y: -1.5, z: -5 }),
});

// The two little doors. `wall` is the point on the wall's face, `out` the way into the room. `step`: walk into here to go through; `land`: where she comes out.
/** @param {string} level @param {number[]} wall @param {number[]} out @param {number} y */
const door = (level, wall, out, y) => f({
  level, y, wall: f({ x: wall[0], z: wall[1] }), out: f(out),
  step: f({ x: wall[0] + out[0] * 0.7, z: wall[1] + out[1] * 0.7 }),
  land: f({ x: wall[0] + out[0] * 1.4, z: wall[1] + out[1] * 1.4 }),
});
export const DOORS = f({
  kitchen: door('ground', [4.1, -5.5], EAST, 0),
  attic: door('attic', [-19, -6.1], NORTH, 4.2),
});
export const DOOR = f({ through: 0.4, ask: 1.3, fade: 0.3 });

// flags bits
export const BIT = f({ corner: (/** @type {number} */ i) => 1 << i, passage: 1 << 5, nap: (/** @type {number} */ i) => 1 << (6 + i) });
export const TORN = 6; // slot codes: 0 nothing (go to the cushion), 1..5 a corner drawing, 6 the torn one, 7..9 a nap drawing
export const NAP_SLOT = 7;

/** The first corner drawing not solved, or -1. */
export const nextCorner = (/** @type {number} */ flags) => CORNERS.findIndex((_, i) => !(flags & BIT.corner(i)));
/** The drawing a slot number stands for, or null (the torn one and 0 have no spot). */
export const spotOfSlot = (/** @type {number} */ slot) => (slot >= 1 && slot <= CORNERS.length ? CORNERS[slot - 1] : slot >= NAP_SLOT && slot < NAP_SLOT + NAPS.length ? NAPS[slot - NAP_SLOT] : null);

/** The slot as the flags allow it: a drawing already solved, or not yet reachable, is 0. @param {number} slot @param {number} flags */
export function cleanSlot(slot, flags) {
  const next = nextCorner(flags);
  if (slot >= 1 && slot <= CORNERS.length) return slot - 1 === next ? slot : 0;
  if (slot === TORN) return next < 0 && !(flags & BIT.passage) ? slot : 0;
  if (slot >= NAP_SLOT && slot < NAP_SLOT + NAPS.length) return flags & BIT.passage ? slot : 0;
  return 0;
}

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// The angle between a facing (any length) and the spot's, 0..PI.
export function turnBetween(/** @type {{ x: number, z: number }} */ way, /** @type {readonly number[]} */ face) {
  const len = Math.hypot(way.x, way.z) * Math.hypot(face[0], face[1]);
  if (!(len > 1e-9)) return Math.PI;
  return Math.acos(Math.max(-1, Math.min(1, (way.x * face[0] + way.z * face[1]) / len)));
}

/**
 * The spot check: within `near`, paws at the artist's height, and facing within `turn` of the right way. Every facing given is tried (the cat's and the
 * camera's) and the closer one counts.
 * @param {{ x: number, z: number, y: number, face: readonly number[] }} spot @param {{ x: number, y: number, z: number }} paws @param {...({ x: number, z: number } | null | undefined)} ways
 */
export function onSpot(spot, paws, ...ways) {
  if (dist(spot, paws) > SPOT.near || Math.abs(paws.y - spot.y) > SPOT.high) return false;
  return ways.some((w) => !!w && turnBetween(w, spot.face) <= SPOT.turn);
}

// The way a cat group (the model faces -z) is looking.
export const facingOf = (/** @type {number} */ yaw) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
export const yawOf = (/** @type {number} */ x, /** @type {number} */ z) => Math.atan2(-x, -z);

// What her hint may point at: the house's own discoveries (not found on this walk) and its golden mice (never found). Room or floor only.
export const FINDS = f([
  f({ key: 'house-find-clock', where: 'hall' }),
  f({ key: 'house-find-piano', where: 'parlour' }),
  f({ key: 'house-find-window', where: 'attic' }),
  f({ key: 'house-find-bookcase', where: 'library' }),
  f({ key: 'house-find-cushion', where: 'parlour' }),
  f({ key: 'house-find-toys', where: 'attic' }),
]);
export const GOLD = f([
  f({ id: 'gm-house-1', where: 'library' }),
  f({ id: 'gm-house-2', where: 'bedroom' }),
  f({ id: 'gm-house-3', where: 'cellar' }),
  f({ id: 'gm-house-4', where: 'upstairs' }),
  f({ id: 'gm-house-5', where: 'upstairs' }),
]);

/** The room or floor of one thing not found yet, or null when there is nothing. @param {(key: string) => number} seen this walk's count of a key @param {readonly string[]} golden @param {() => number} rng */
export function hintFor(seen, golden, rng) {
  const left = [...FINDS.filter((x) => !seen(x.key)), ...GOLD.filter((x) => !golden.includes(x.id))];
  return left.length ? left[Math.min(left.length - 1, Math.floor(rng() * left.length))].where : null;
}

// Is she in the right place, facing the right way, for the drawing she has in hand (slot n)? Her own facing or the camera's, the closer one.
export function rightCorner(/** @type {number} */ n, /** @type {number} */ flags, /** @type {Parameters<typeof onSpot>[1]} */ paws, /** @type {Parameters<typeof onSpot>[2]} */ facing, /** @type {Parameters<typeof onSpot>[3]} */ camera) {
  const target = spotOfSlot(n);
  return !!target && cleanSlot(n, flags) === n && onSpot(target.spot, paws, facing, camera);
}
