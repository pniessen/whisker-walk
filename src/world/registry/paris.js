// The Zinc Quays (?paris=1 only: no catalog row, no gate; src/world/parisstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?paris=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../paris.js'), import('../parisstages.js').then((s) => s.loadParisStages())]).then(([w]) => w);
