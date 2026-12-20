// hollow's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadHollowStages } = await import('../../src/world/hollowstages.js');
await loadHollowStages(); // the orchard, patch, scarecrow, burrow and leaf piles (stage b) are part of the Hollow's build
export { build } from '../../src/world/hollow.js';
