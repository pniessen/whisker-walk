// Clockbend (on for everyone, ?clockbend=0 turns it off; no gate; src/world/clockbendstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?clockbend=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../clockbend.js'), import('../clockbendstages.js').then((s) => s.loadClockbendStages())]).then(([w]) => w);
