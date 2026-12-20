// Night Market (?nightmarket=1 only: no catalog row, no gate; src/world/nightmarketstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?nightmarket=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../nightmarket.js'), import('../nightmarketstages.js').then((s) => s.loadNightmarketStages())]).then(([w]) => w);
