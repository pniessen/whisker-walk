// Bonebrook Valley (on for everyone, ?bonebrook=0 turns it off; no gate, no walks key; src/world/bonebrookstages.js).
// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?bonebrook=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../bonebrook.js'), import('../bonebrookstages.js').then((s) => s.loadBonebrookStages())]).then(([w]) => w);
