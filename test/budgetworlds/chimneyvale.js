// chimneyvale's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadChimneyvaleStages } = await import('../../src/world/chimneyvalestages.js');
await loadChimneyvaleStages(); // Chimney Valley's stage b (the chimneys, wall, round houses, bakery, pottery yard, well, orchard and launch field) is part of its build
export { build } from '../../src/world/chimneyvale.js';
