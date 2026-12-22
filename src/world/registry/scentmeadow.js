// Scent Meadow (?scentmeadow=1 only: no catalog row, no gate, no walks key; src/world/scentmeadowstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?scentmeadow=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../scentmeadow.js'), import('../scentmeadowstages.js').then((s) => s.loadScentmeadowStages())]).then(([w]) => w);
