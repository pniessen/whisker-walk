// Castle Hill (on for everyone, ?castlehill=0 turns it off; no gate; src/world/castlehillstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?castlehill=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../castlehill.js'), import('../castlehillstages.js').then((s) => s.loadCastlehillStages())]).then(([w]) => w);
