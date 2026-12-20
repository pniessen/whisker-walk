// Andean Terraces (its catalog row, map circle and story follow the switch, ?terraces=0 turns it off: src/terracesflag.js; src/world/terracesstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?terraces=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../terraces.js'), import('../terracesstages.js').then((s) => s.loadTerracesStages())]).then(([w]) => w);
