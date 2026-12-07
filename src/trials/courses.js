// The skill trials' courses (docs/superpowers/specs/2026-12-03-skill-trials-design.md §6.4): plain data in the lazy
// trial chunk. One skill, Long Leap, with two places to prove it: passing either course earns it.
// test/trials.courses.test.js proves each course can be done with the base moves alone.

/** @typedef {import('../types/trials.js').Course} Course */

import { LONG_LEAP_ROOFS } from './longleap-roofs.js';
import { LONG_LEAP_LIGHTHOUSE } from './longleap-lighthouse.js';

/** @type {readonly Course[]} */
export const COURSES = Object.freeze([LONG_LEAP_ROOFS, LONG_LEAP_LIGHTHOUSE]);

/**
 * The courses in one place (an area id), in COURSES' order, then `extra` (the place's own lazy file, src/trials/places.js);
 * empty where there are none.
 * @param {string} areaId
 * @param {readonly Course[]} [extra]
 * @returns {Course[]}
 */
export function coursesFor(areaId, extra = []) {
  return [...COURSES, ...extra].filter((c) => c.area === areaId);
}

/**
 * The places that hold a course for a skill, in COURSES' order (then `extra`'s), each once; empty for a skill with no trial.
 * @param {string} skillId
 * @param {readonly Course[]} [extra]
 * @returns {string[]}
 */
export function COURSE_AREAS_FOR(skillId, extra = []) {
  return [...new Set([...COURSES, ...extra].filter((c) => c.skill === skillId).map((c) => c.area))];
}
