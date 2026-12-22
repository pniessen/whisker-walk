// redwoodfog's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadRedwoodfogStages } = await import('../../src/world/redwoodfogstages.js');
await loadRedwoodfogStages(); // Redwood Fog's stage b is part of its build
export { build } from '../../src/world/redwoodfog.js';
