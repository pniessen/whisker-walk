// Aurora Ice Bay (?aurora=1 only: no catalog row, no gate, no walks key; src/world/aurorastages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?aurora=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../aurora.js'), import('../aurorastages.js').then((s) => s.loadAuroraStages())]).then(([w]) => w);
