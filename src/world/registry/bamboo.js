// Bamboo Mist (?bamboo=1 only: no catalog row, no gate; src/world/bamboostages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?bamboo=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../bamboo.js'), import('../bamboostages.js').then((s) => s.loadBambooStages())]).then(([w]) => w);
