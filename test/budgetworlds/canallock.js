// canallock's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadCanallockStages } = await import('../../src/world/canallockstages.js');
await loadCanallockStages(); // Canal Lock's stage b (the terrace, the lock, the boats, the cottage, the willows, the hedge and the far fields) is part of its build
export { build } from '../../src/world/canallock.js';
