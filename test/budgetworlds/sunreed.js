// sunreed's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadSunreedStages } = await import('../../src/world/sunreedstages.js');
await loadSunreedStages(); // Sunreed's stage b (the village, palms, monuments and far bank) is part of its build
export { build } from '../../src/world/sunreed.js';
