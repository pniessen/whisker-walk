// Lavender Valley (?lavender=1 only: no catalog row, no gate; src/world/lavenderstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?lavender=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../lavender.js'), import('../lavenderstages.js').then((s) => s.loadLavenderStages())]).then(([w]) => w);
