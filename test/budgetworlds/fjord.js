// fjord's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadFjordStages } = await import('../../src/world/fjordstages.js');
await loadFjordStages(); // Fjord Harbour's stage b (the village, the jetty, the shelf's stone, the niche, the bluff, the cove and the scatter) is part of its build
export { build } from '../../src/world/fjord.js';
