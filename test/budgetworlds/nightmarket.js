// nightmarket's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadNightmarketStages } = await import('../../src/world/nightmarketstages.js');
await loadNightmarketStages(); // the Night Market's stage b (the blocks, stalls, stairs, roof, temple step and lantern field) is part of its build
export { build } from '../../src/world/nightmarket.js';
