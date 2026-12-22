// himalayantrail's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadHimalayantrailStages } = await import('../../src/world/himalayantrailstages.js');
await loadHimalayantrailStages(); // Himalayan Trail's stage b is part of its build
export { build } from '../../src/world/himalayantrail.js';
