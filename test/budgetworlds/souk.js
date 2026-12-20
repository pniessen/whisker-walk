// souk's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadSoukStages } = await import('../../src/world/soukstages.js');
await loadSoukStages(); // the Souk's stage b (the walls, the shops, the roof, the courtyard and the fountain) is part of its build
export { build } from '../../src/world/souk.js';
