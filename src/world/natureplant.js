// NATURE KIT, PLANTS: the one door. A world imports what it needs from here (and only a world that uses it loads these files: they are never in the start-up code).
//   makeGrassClump, makeFlowers, makeReeds, makeFern  (natureplantflora.js; the wildflower heads are natureplantheads.js)   makeShrub, makeTreeCrown  (natureplantwoody.js; the far shapes and shadow stand-ins natureplantfar.js)
//   makeMeadow  (natureplantmeadow.js)   makeVine  (natureplantvine.js)
// Every builder: makeX({ placements: [{ x, z, y?, yaw?, scale?, colour? }], colours?, seed?, tier?, reducedMotion?, near?, keep?, shadow? }) -> { object, update(t, cat), dispose() }. Guide: docs/nature-kit/plants.md.
export { makeGrassClump, makeFlowers, makeReeds, makeFern } from './natureplantflora.js';
export { makeShrub, makeTreeCrown } from './natureplantwoody.js';
export { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
export { makeVine } from './natureplantvine.js';
export { tierName } from './natureplantbase.js';
