// Floating Market (?floatingmarket=1 only: no catalog row, no gate; src/world/floatingmarketstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?floatingmarket=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../floatingmarket.js'), import('../floatingmarketstages.js').then((s) => s.loadFloatingmarketStages())]).then(([w]) => w);
