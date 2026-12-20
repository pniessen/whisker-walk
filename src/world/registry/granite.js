// Granite Valley (its catalog row and signpost follow the switch, ?granite=0 turns it off: src/graniteflag.js; src/world/granitestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?granite=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../granite.js'), import('../granitestages.js').then((s) => s.loadGraniteStages())]).then(([w]) => w);
