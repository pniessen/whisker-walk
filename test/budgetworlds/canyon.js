// canyon's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadCanyonStages } = await import('../../src/world/canyonstages.js');
await loadCanyonStages(); // Rock Canyon's stage b (the floor, the stair, the terrace, the walls, the facades, the water and the stone) is part of its build
export { build } from '../../src/world/canyon.js';
