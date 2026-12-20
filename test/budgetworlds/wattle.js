// wattle's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadWattleStages } = await import('../../src/world/wattlestages.js');
await loadWattleStages(); // Wattle Creek's stage b (the bluff, trees, scatter, Station corner and fences) is part of its build
export { build } from '../../src/world/wattle.js';
