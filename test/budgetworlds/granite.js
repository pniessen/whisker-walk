// granite's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadGraniteStages } = await import('../../src/world/granitestages.js');
await loadGraniteStages(); // Granite Valley's stage b (the ramps, camp, grove, trees and the far dome) is part of its build
export { build } from '../../src/world/granite.js';
