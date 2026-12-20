// castlehill's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadCastlehillStages } = await import('../../src/world/castlehillstages.js');
await loadCastlehillStages(); // Castle Hill's stage b (the hill, the causeway, the castle, the courtyard, the meadow's hedge and far hills) is part of its build
export { build } from '../../src/world/castlehill.js';
