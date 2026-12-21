// hillpath's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadHillpathStages } = await import('../../src/world/hillpathstages.js');
await loadHillpathStages(); // The Long Hill's stage b is part of its build
export { build } from '../../src/world/hillpath.js';
