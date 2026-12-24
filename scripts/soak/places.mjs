// The places the soak can walk into, read from the game's own tables (src/regions.js) so a new world can
// never be forgotten. No browser: the region flags default ON in a browser (no ?x=0), so a stub
// `location` with an empty query gives the same answer in Node.
//
// Left out, on purpose:
//  - skyreach: behind the dev switch ?skyreach=1, not a place a child walks into (test/soakargs.test.js).
//  - (scottishhighlands is on for everyone since 2026-12-24: ?scottishhighlands=0 takes it out of REGIONS by itself, and
//    the soak walks it like any other place.)

// The 28 places the soak knew first; they keep their order (the rotation and old seeds depend on it).
export const SOAKED_BEFORE = Object.freeze([
  'reef', 'moon', 'neighborhood', 'park', 'farm', 'fair', 'roofs', 'market', 'house', 'seaside', 'lighthouse',
  'treehouse', 'greenhouse', 'crystal', 'snowville', 'jungle', 'venice', 'savanna', 'hollow', 'lakefen', 'terraces', 'docks', 'dunes', 'woods', 'river', 'moor', 'pines', 'gorge',
]);
export const NOT_WALKABLE = Object.freeze({ skyreach: 'dev switch ?skyreach=1, not a place a child walks into' });

const had = Object.prototype.hasOwnProperty.call(globalThis, 'location');
const saved = globalThis.location;
if (!had) globalThis.location = { search: '' };
let regions;
try {
  ({ REGIONS: regions } = await import('../../src/regions.js'));
} finally {
  if (!had) delete globalThis.location;
  else globalThis.location = saved;
}

export const GAME_PLACES = Object.freeze(regions.flatMap((r) => r.members || []));
const walkable = GAME_PLACES.filter((p) => !(p in NOT_WALKABLE));
const first = SOAKED_BEFORE.filter((p) => walkable.includes(p));
export const ALL_PLACES = Object.freeze([...first, ...walkable.filter((p) => !first.includes(p))]);
// Never soaked before: the plan puts these first.
export const NEW_WORLDS = Object.freeze(ALL_PLACES.filter((p) => !SOAKED_BEFORE.includes(p)));
