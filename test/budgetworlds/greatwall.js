// greatwall's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadGreatwallStages } = await import('../../src/world/greatwallstages.js');
await loadGreatwallStages(); // the Great Wall's stage b (the hill, the wall, the towers, the court, the pines and the far ridges) is part of its build
export { build } from '../../src/world/greatwall.js';
