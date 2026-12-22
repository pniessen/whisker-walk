// Tiny Town (?tinytown=1 only: no catalog row, no gate; src/world/tinytownstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?tinytown=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../tinytown.js'), import('../tinytownstages.js').then((s) => s.loadTinytownStages())]).then(([w]) => w);
