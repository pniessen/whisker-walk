// SHARED NATURE KIT, water and drift: the one door. A world's LAZY stage imports from here, so only a world that uses the kit downloads it (never start-up). Docs: docs/nature-kit/water.md.
export { makeShoreline } from './naturewatershore.js';
export { makeStones, makeWaterPlants, shallowSpots } from './naturewaterbed.js';
export { makeRipples } from './naturewaterripples.js';
export { makeFall } from './naturewaterfall.js';
export { makeDrift } from './naturedrift.js';
export { makeMist, MIST_MAX } from './naturedriftmist.js';
export { tierOf, inspect } from './naturewatercore.js';
