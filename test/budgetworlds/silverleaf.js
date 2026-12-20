// silverleaf's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadSilverleafStages } = await import('../../src/world/silverleafstages.js');
await loadSilverleafStages(); // Greece's stage b (the quay, boat, hamlet, grove, garden, yard, court, temple and edges) is part of its build
export { build } from '../../src/world/silverleaf.js';
