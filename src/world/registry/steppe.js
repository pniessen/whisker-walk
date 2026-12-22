// Steppe (?steppe=1 only: no catalog row, no gate; src/world/steppestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?steppe=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../steppe.js'), import('../steppestages.js').then((s) => s.loadSteppeStages())]).then(([w]) => w);
