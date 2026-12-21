// paris's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadParisStages } = await import('../../src/world/parisstages.js');
await loadParisStages(); // The Zinc Quays's stage b is part of its build
export { build } from '../../src/world/paris.js';
