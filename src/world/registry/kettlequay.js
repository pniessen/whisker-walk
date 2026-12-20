// Istanbul Cats (?kettlequay=1 only: no catalog row, no gate; src/world/kettlequaystages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?kettlequay=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../kettlequay.js'), import('../kettlequaystages.js').then((s) => s.loadKettlequayStages())]).then(([w]) => w);
