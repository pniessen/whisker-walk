// Scottish Highlands (?scottishhighlands=1 only: no catalog row, no gate; src/world/scottishhighlandsstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?scottishhighlands=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../scottishhighlands.js'), import('../scottishhighlandsstages.js').then((s) => s.loadScottishhighlandsStages())]).then(([w]) => w);
