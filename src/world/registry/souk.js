// Marrakech Souk (?souk=1 only: no catalog row, no gate; src/world/soukstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?souk=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../souk.js'), import('../soukstages.js').then((s) => s.loadSoukStages())]).then(([w]) => w);
