// tumbleford's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadTumblefordStages } = await import('../../src/world/tumblefordstages.js');
await loadTumblefordStages(); // Tumbleford's stage b is part of its build
export { build } from '../../src/world/tumbleford.js';
