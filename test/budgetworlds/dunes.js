// dunes's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadDunesStages } = await import('../../src/world/dunesstages.js');
await loadDunesStages(); // Dune Oasis's stage b (palms, camp, gate, rocks, flora, far buttes) is part of its build
export { build } from '../../src/world/dunes.js';
