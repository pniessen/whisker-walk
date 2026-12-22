// tidepoolcove's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadTidepoolcoveStages } = await import('../../src/world/tidepoolcovestages.js');
await loadTidepoolcoveStages(); // Tidepool Cove's stage b is part of its build
export { build } from '../../src/world/tidepoolcove.js';
