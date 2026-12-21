// The Long Hill (?hillpath=1 only: no catalog row, no gate; src/world/hillpathstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?hillpath=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../hillpath.js'), import('../hillpathstages.js').then((s) => s.loadHillpathStages())]).then(([w]) => w);
