// Fjord Harbour (?fjord=1 only: no catalog row, no gate; src/world/fjordstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?fjord=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../fjord.js'), import('../fjordstages.js').then((s) => s.loadFjordStages())]).then(([w]) => w);
