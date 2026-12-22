// Red Rock Desert (?redrockdesert=1 only: no catalog row, no gate; src/world/redrockdesertstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?redrockdesert=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../redrockdesert.js'), import('../redrockdesertstages.js').then((s) => s.loadRedrockdesertStages())]).then(([w]) => w);
