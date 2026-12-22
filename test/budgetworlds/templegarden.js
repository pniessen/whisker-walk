// templegarden's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadTemplegardenStages } = await import('../../src/world/templegardenstages.js');
await loadTemplegardenStages(); // Temple Garden's stage b is part of its build
export { build } from '../../src/world/templegarden.js';
