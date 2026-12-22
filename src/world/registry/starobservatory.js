// Star Observatory (?starobservatory=1 only: no catalog row, no gate; src/world/starobservatorystages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?starobservatory=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../starobservatory.js'), import('../starobservatorystages.js').then((s) => s.loadStarobservatoryStages())]).then(([w]) => w);
