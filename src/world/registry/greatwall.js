// The Great Wall (on for everyone, ?greatwall=0 turns it off; no catalog row, no gate; src/world/greatwallstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?greatwall=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../greatwall.js'), import('../greatwallstages.js').then((s) => s.loadGreatwallStages())]).then(([w]) => w);
