// Railway Halt (?railwayhalt=1 only: no catalog row, no gate; src/world/railwayhaltstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?railwayhalt=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../railwayhalt.js'), import('../railwayhaltstages.js').then((s) => s.loadRailwayhaltStages())]).then(([w]) => w);
