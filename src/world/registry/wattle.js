// Australia (?wattle=1 only: no catalog row, no gate; src/world/wattlestages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?wattle=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../wattle.js'), import('../wattlestages.js').then((s) => s.loadWattleStages())]).then(([w]) => w);
