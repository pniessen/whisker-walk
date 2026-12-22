// starobservatory's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadStarobservatoryStages } = await import('../../src/world/starobservatorystages.js');
await loadStarobservatoryStages(); // Star Observatory's stage b is part of its build
export { build } from '../../src/world/starobservatory.js';
