// Canal Lock (?canallock=1 only: no catalog row, no gate; src/world/canallockstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?canallock=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../canallock.js'), import('../canallockstages.js').then((s) => s.loadCanallockStages())]).then(([w]) => w);
