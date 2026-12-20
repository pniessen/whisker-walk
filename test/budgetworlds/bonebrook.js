// bonebrook's entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { loadBonebrookStages } = await import('../../src/world/bonebrookstages.js');
await loadBonebrookStages(); // Bonebrook Valley's stage b (the bones, tent, ribs, nest and ferns) is part of its build; its life (herd and Digby) is built per walk and is not in this count
export { build } from '../../src/world/bonebrook.js';
