// Geyser Basin (?kettle=1 only: no catalog row, no gate; src/world/kettlestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?kettle=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../kettle.js'), import('../kettlestages.js').then((s) => s.loadKettleStages())]).then(([w]) => w);
