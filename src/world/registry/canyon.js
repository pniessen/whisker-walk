// Rock Canyon (?canyon=1 only: no catalog row, no gate; src/world/canyonstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?canyon=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../canyon.js'), import('../canyonstages.js').then((s) => s.loadCanyonStages())]).then(([w]) => w);
