// Tulip Polder (on for everyone, ?polder=0 turns it off; no gate; src/world/polderstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?polder=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../polder.js'), import('../polderstages.js').then((s) => s.loadPolderStages())]).then(([w]) => w);
