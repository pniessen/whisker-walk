// Venice (its catalog row, gate and map circle follow the switch, ?venice=0 turns it off: src/venflag.js; src/world/venicestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?venice=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../venice.js'), import('../venicestages.js').then((s) => s.loadVeniceStages())]).then(([w]) => w);
