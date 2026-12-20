// Alpine Village (?alpine=1 only: no catalog row, no gate; src/world/alpinestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?alpine=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../alpine.js'), import('../alpinestages.js').then((s) => s.loadAlpineStages())]).then(([w]) => w);
