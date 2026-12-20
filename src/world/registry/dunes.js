// Dune Oasis (its catalog row, map circle follow the switch, ?dunes=0 turns it off: src/dunesflag.js; src/world/dunesstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?dunes=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../dunes.js'), import('../dunesstages.js').then((s) => s.loadDunesStages())]).then(([w]) => w);
