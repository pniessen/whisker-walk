// Mangrove Boardwalk (?mangroveboardwalk=1 only: no catalog row, no gate; src/world/mangroveboardwalkstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?mangroveboardwalk=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../mangroveboardwalk.js'), import('../mangroveboardwalkstages.js').then((s) => s.loadMangroveboardwalkStages())]).then(([w]) => w);
