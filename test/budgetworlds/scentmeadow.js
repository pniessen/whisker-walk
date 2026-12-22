// scentmeadow's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadScentmeadowStages } = await import('../../src/world/scentmeadowstages.js');
await loadScentmeadowStages(); // Scent Meadow's stage b is part of its build
export { build } from '../../src/world/scentmeadow.js';
