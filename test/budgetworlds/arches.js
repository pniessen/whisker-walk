// arches's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadArchesStages } = await import('../../src/world/archesstages.js');
await loadArchesStages(); // Arches' stage b (the fins, arches, Balanced Rock, bowl, potholes, crust gardens, rim, wall and far cards) is part of its build
export { build } from '../../src/world/arches.js';
