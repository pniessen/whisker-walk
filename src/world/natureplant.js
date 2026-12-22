// NATURE KIT, PLANTS: the one door. A world imports what it needs from here (and only a world that uses it loads these files: they are never in the start-up code).
//   makeGrassClump, makeFlowers, makeReeds, makeFern  (natureplantflora.js; the wildflower heads are natureplantheads.js)   makeTreeCrown  (natureplantwoody.js; makeShrub natureplantshrub.js; the far shapes and shadow stand-ins natureplantfar.js)
//   makeMeadow  (natureplantmeadow.js)   makeVine  (natureplantvine.js; shrubPlan and vinePlan give a shrub's or a climber's stems and leaves, for tests)
// Every builder: makeX({ placements: [{ x, z, y?, yaw?, scale?, colour? }], colours?, seed?, tier?, reducedMotion?, near?, keep?, shadow? }) -> { object, update(t, cat), dispose() }. Guide: docs/nature-kit/plants.md.
export { makeGrassClump, makeFlowers, makeReeds, makeFern } from './natureplantflora.js';
export { makeTreeCrown } from './natureplantwoody.js';
export { makeShrub, shrubPlan } from './natureplantshrub.js';
export { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
export { makeVine, vinePlan } from './natureplantvine.js';
export { tierName } from './natureplantbase.js';
