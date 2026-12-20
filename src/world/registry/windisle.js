// Gull Crater Isle (?windisle=1 only: no catalog row, no gate; src/world/windislestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?windisle=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../windisle.js'), import('../windislestages.js').then((s) => s.loadWindisleStages())]).then(([w]) => w);
