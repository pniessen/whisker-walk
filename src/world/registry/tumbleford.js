// Tumbleford (?tumbleford=1 only: no catalog row, no gate; src/world/tumblefordstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?tumbleford=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../tumbleford.js'), import('../tumblefordstages.js').then((s) => s.loadTumblefordStages())]).then(([w]) => w);
