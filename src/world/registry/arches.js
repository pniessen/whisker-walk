// Arches (?arches=1 only: no catalog row, no gate; src/world/archesstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?arches=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../arches.js'), import('../archesstages.js').then((s) => s.loadArchesStages())]).then(([w]) => w);
