// The cat she walks: her made cat, otherwise the equipped preset (cat stats spec 15.1). Import-free, so skills.js's
// side (catstats/held.js) and customcats.js can share the one rule.

/** @param {{ equipped: { cat: string, custom?: string | null } }} state @returns {string} */
export const walkedCatId = (state) => state.equipped.custom ?? state.equipped.cat;
