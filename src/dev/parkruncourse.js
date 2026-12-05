// TRIAL ONLY (docs/trials/park-run.md): the Meadow Run course on the Park's east lawn, as plain data. Read by the
// dev-server prototype (parkrun.js) and by tools/trials/park-run.mjs. Not part of any build.

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ name: string, pad: Pt, first: Pt, last: Pt, mid: { s: Pt, d: Pt }[] }} Course */

export const HOOP_COUNT_R = 1.2; // race.js CROSS_DIST
export const TRAY_HALF = 1.6; // so that every spot that counts a splash hoop is in the water
export const BOX_R = 0.35;

// Course 1: straights of about 10, 9, 13, 7 and 20 m, gentle bends, the long one last.
/** @type {Course} */
export const COURSE_1 = {
  name: 'course 1', pad: { x: 34, z: -20 }, first: { x: 34, z: -10 }, last: { x: 33, z: 36 },
  mid: [
    { s: { x: 36, z: -1 }, d: { x: 41, z: -2.5 } },
    { s: { x: 35, z: 12 }, d: { x: 29.5, z: 11 } },
    { s: { x: 37, z: 18.5 }, d: { x: 42.5, z: 18.5 } },
  ],
};

/** The hoops in order for a layout such as 'SDS'. @param {Course} c @param {string} layout */
export function hoops(c, layout) {
  return [c.first, ...c.mid.map((m, i) => (layout[i] === 'S' ? m.s : m.d)), c.last];
}

// The paddling trays of a layout, as the game's own water footprints (shallow all over).
/** @param {Course} c @param {string} layout */
export function trays(c, layout) {
  return c.mid.flatMap((m, i) => (layout[i] === 'S'
    ? [{ id: `tray-${i}`, kind: 'rect', minX: m.s.x - TRAY_HALF, maxX: m.s.x + TRAY_HALF, minZ: m.s.z - TRAY_HALF, maxZ: m.s.z + TRAY_HALF, shallow: TRAY_HALF + 0.1 }]
    : []));
}

// Two boxes beside each tray (east and west, the run goes north). Colliders only: no perch, so no cat can climb one.
/** @param {Course} c @param {string} layout */
export function boxes(c, layout) {
  return c.mid.flatMap((m, i) => (layout[i] === 'S'
    ? [-1, 1].map((side) => ({ x: m.s.x + side * (TRAY_HALF + BOX_R), z: m.s.z, r: BOX_R }))
    : []));
}

// Course 2, the one change of straights: about 9, 6, 6, 6 and 31 m, so the three trays come before two very short
// stretches and one very long one.
/** @type {Course} */
export const COURSE_2 = {
  name: 'course 2', pad: { x: 34, z: -22 }, first: { x: 34, z: -13 }, last: { x: 34, z: 36 },
  mid: [
    { s: { x: 35, z: -7 }, d: { x: 39.5, z: -7 } },
    { s: { x: 34, z: -1 }, d: { x: 29.5, z: -1 } },
    { s: { x: 35, z: 5 }, d: { x: 39.5, z: 5 } },
  ],
};

export const LAYOUTS = ['SSS', 'SSD', 'SDS', 'DSS', 'SDD', 'DSD', 'DDS', 'DDD'];
