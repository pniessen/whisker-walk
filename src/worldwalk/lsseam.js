// Where the landscape map (?landscape=1, src/worldwalk/landscape/, its own lazy chunk) meets the map's own files. Empty until the
// door has fetched that chunk and installed it; every hook reads `seam.parts` and, while it is null, does exactly what it did before.
/** @typedef {import('./landscape/index.js').LandscapeParts} LandscapeParts */
/** @type {{ parts: LandscapeParts | null }} */
export const seam = { parts: null };
