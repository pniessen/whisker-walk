// Cappadocia Valley (?chimneyvale=1 only: no catalog row, no gate; src/world/chimneyvalestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?chimneyvale=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../chimneyvale.js'), import('../chimneyvalestages.js').then((s) => s.loadChimneyvaleStages())]).then(([w]) => w);
