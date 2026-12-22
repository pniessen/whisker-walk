// Himalayan Trail (?himalayantrail=1 only: no catalog row, no gate; src/world/himalayantrailstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?himalayantrail=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../himalayantrail.js'), import('../himalayantrailstages.js').then((s) => s.loadHimalayantrailStages())]).then(([w]) => w);
