// scottishhighlands's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadScottishhighlandsStages } = await import('../../src/world/scottishhighlandsstages.js');
await loadScottishhighlandsStages(); // Scottish Highlands's stage b is part of its build
export { build } from '../../src/world/scottishhighlands.js';
