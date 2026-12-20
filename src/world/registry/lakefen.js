// Lake and Fen at Dusk (on for everyone; ?lakefen=0 turns it off; src/world/lakefenstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?lakefen=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../lakefen.js'), import('../lakefenstages.js').then((s) => s.loadLakefenStages())]).then(([w]) => w);
