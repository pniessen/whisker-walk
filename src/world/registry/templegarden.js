// Temple Garden (?templegarden=1 only: no catalog row, no gate; src/world/templegardenstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?templegarden=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../templegarden.js'), import('../templegardenstages.js').then((s) => s.loadTemplegardenStages())]).then(([w]) => w);
