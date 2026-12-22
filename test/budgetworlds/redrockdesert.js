// redrockdesert's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadRedrockdesertStages } = await import('../../src/world/redrockdesertstages.js');
await loadRedrockdesertStages(); // Red Rock Desert's stage b is part of its build
export { build } from '../../src/world/redrockdesert.js';
