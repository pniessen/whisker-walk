// mangroveboardwalk's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadMangroveboardwalkStages } = await import('../../src/world/mangroveboardwalkstages.js');
await loadMangroveboardwalkStages(); // Mangrove Boardwalk's stage b is part of its build
export { build } from '../../src/world/mangroveboardwalk.js';
