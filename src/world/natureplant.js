// NATURE KIT, PLANTS: the one door. A world imports what it needs from here (and only a world that uses it loads these files: they are never in the start-up code).
//   makeGrassClump, makeFlowers, makeReeds, makeFern  (natureplantflora.js)   makeShrub, makeTreeCrown  (natureplantwoody.js)
// Every builder: makeX({ placements: [{ x, z, y?, yaw?, scale?, colour? }], colours?, seed?, tier?, reducedMotion?, near? }) -> { object, update(t, cat), dispose() }. Guide: docs/nature-kit/plants.md.
export { makeGrassClump, makeFlowers, makeReeds, makeFern } from './natureplantflora.js';
export { makeShrub, makeTreeCrown } from './natureplantwoody.js';
export { tierName } from './natureplantbase.js';
