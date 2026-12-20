// Sunreed (?sunreed=1 only: no catalog row, no gate; src/world/sunreedstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?sunreed=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../sunreed.js'), import('../sunreedstages.js').then((s) => s.loadSunreedStages())]).then(([w]) => w);
