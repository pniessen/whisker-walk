// Harvest Hollow (on for everyone, ?hollow=0 turns it off; no walks key; slice 1 is the walkable place; src/world/hollowstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?hollow=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../hollow.js'), import('../hollowstages.js').then((s) => s.loadHollowStages())]).then(([w]) => w);
