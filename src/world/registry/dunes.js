// Dune Oasis (?dunes=1 only: no catalog row, no gate; src/world/dunesstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?dunes=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../dunes.js'), import('../dunesstages.js').then((s) => s.loadDunesStages())]).then(([w]) => w);
