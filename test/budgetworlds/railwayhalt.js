// railwayhalt's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadRailwayhaltStages } = await import('../../src/world/railwayhaltstages.js');
await loadRailwayhaltStages(); // Railway Halt's stage b is part of its build
export { build } from '../../src/world/railwayhalt.js';
