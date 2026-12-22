// Redwood Fog (?redwoodfog=1 only: no catalog row, no gate; src/world/redwoodfogstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?redwoodfog=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../redwoodfog.js'), import('../redwoodfogstages.js').then((s) => s.loadRedwoodfogStages())]).then(([w]) => w);
