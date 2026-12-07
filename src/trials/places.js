// The movement-skill trials' courses, one lazy file per place (src/trials/courses/<area>.js): a walk downloads only its own
// place's courses (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 5.1). Long Leap's two courses are
// still in courses.js. scripts/buildjson.mjs keeps every file here out of start-up.

/** @typedef {import('../types/trials.js').Course} Course */

/** @type {Readonly<Record<string, () => Promise<{ COURSES: readonly Course[] }>>>} */
export const PLACE_FILES = Object.freeze({
  neighborhood: () => import('./courses/neighborhood.js'),
  roofs: () => import('./courses/roofs.js'),
  park: () => import('./courses/park.js'),
  seaside: () => import('./courses/seaside.js'),
  farm: () => import('./courses/farm.js'),
});

/**
 * The courses a place's own file holds, or none.
 * @param {string} areaId
 * @returns {Promise<readonly Course[]>}
 */
export async function placeCourses(areaId) {
  const load = Object.hasOwn(PLACE_FILES, areaId) ? PLACE_FILES[areaId] : null;
  return load ? (await load()).COURSES : [];
}
