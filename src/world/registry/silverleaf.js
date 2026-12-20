// Greece (?silverleaf=1 only: no catalog row, no gate; src/world/silverleafstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?silverleaf=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../silverleaf.js'), import('../silverleafstages.js').then((s) => s.loadSilverleafStages())]).then(([w]) => w);
