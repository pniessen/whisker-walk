// polder's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadPolderStages } = await import('../../src/world/polderstages.js');
await loadPolderStages(); // Tulip Polder's stage b (the dyke, fields, ditches, paths, mill, barn, bridges, barge and trees) is part of its build
export { build } from '../../src/world/polder.js';
