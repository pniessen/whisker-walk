// Tidepool Cove (?tidepoolcove=1 only: no catalog row, no gate; src/world/tidepoolcovestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?tidepoolcove=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../tidepoolcove.js'), import('../tidepoolcovestages.js').then((s) => s.loadTidepoolcoveStages())]).then(([w]) => w);
