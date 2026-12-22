// piratecove's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadPiratecoveStages } = await import('../../src/world/piratecovestages.js');
await loadPiratecoveStages(); // Pirate Cove's stage b is part of its build
export { build } from '../../src/world/piratecove.js';
