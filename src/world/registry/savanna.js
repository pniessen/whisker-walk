// Sunset Savanna (on for everyone, ?savanna=0 turns it off;  slice 1 is layout + trail; src/world/savannastages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?savanna=1 still starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../savanna.js'), import('../savannastages.js').then((s) => s.loadSavannaStages())]).then(([w]) => w);
