// terraces's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadTerracesStages } = await import('../../src/world/terracesstages.js');
await loadTerracesStages(); // the Andean Terraces' stage b (the stone bodies, walls, flights, bridge, pool, hills and far ridges) is part of its build
export { build } from '../../src/world/terraces.js';
