// Pirate Cove (?piratecove=1 only: no catalog row, no gate; src/world/piratecovestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?piratecove=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../piratecove.js'), import('../piratecovestages.js').then((s) => s.loadPiratecoveStages())]).then(([w]) => w);
