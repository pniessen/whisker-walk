// =============================================================================
// TULIP POLDER: THE PLAN. The numbers of the walkable place are tulippolderplan.js (written by the local Codex model; this file re-exports all of it); this file only adds what BUILDING
// it needs: the ground the cat walks on (createGround), the water records with their deck heights, and the tulip rows. Pure data and pure functions (no THREE, no clock, no Math.random).
// polder.js and the stage draw from these; test/polder.contract.test.js reads them. North is -z, east is +x, heights are metres.
//   * The polder floor is one flat level (0 m) from the dyke's foot (x -50) to the east edge; the cat walks on the polder grass anywhere that is dry.
//   * The dyke (x -60..-50) is the PIT under the drawn mound: the ground there is WALL_BASE, a rim of 4 m, a wall in both directions, so the slope is never ground to walk. Only its top path
//     (y 3.5) and its two ramps (1 in 5, rising from the polder floor at x -36.25 to the top path's east edge) are ground; they are strips higher than the floor, edged by their own rims.
//   * Water is drawn on the flat floor: the canal and the ditches are the plan's rects (wade and swim), crossed by the plank bridges, the lifting bridge, the quay and the jetty (decks with a tread).
// Design: docs/superpowers/specs/2026-12-10-tulip-polder-design.md.
// =============================================================================

import { createGround } from '../ground.js';
import { tread } from './water.js';
import * as R from './tulippolderplan.js';

export * from './tulippolderplan.js';
export const POLDER_NAME = R.TULIPPOLDER_NAME;
export const POLDER_BOUNDS = R.TULIPPOLDER_BOUNDS;
export const POLDER_SPAWN = R.TULIPPOLDER_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const POLDER_POIS = R.TULIPPOLDER_POIS;

export const WALL_BASE = -4; // the ground under the dyke's drawn slope: a rim of 4 m at every edge, a wall in both directions
export const DECK_TOP = 0.14; // the plank bridges', the lifting bridge's, the quay's and the jetty's tops: she walks on them
export const FLOOR_X0 = R.DYKE.maxX; // the polder floor runs from the dyke's foot east to the bounds

/** The bulb crates by the north landing, on the strip of grass north of the first field's ditch (z -50..-46) and clear of the poplar row: each box is `s` wide, on the ground (`y` 0) or stacked on another; the ones on the ground are colliders. */
export const CRATES = Object.freeze([{ x: 13.0, z: -47.3, s: 0.6, y: 0 }, { x: 13.05, z: -47.28, s: 0.45, y: 0.6 }].map((c) => Object.freeze(c)));
/** Everything solid: the plan's (trees, mill, barn, stork pole, winch post) and the crates. */
export const polderColliders = () => [...R.polderColliders(), ...CRATES.filter((c) => c.y === 0).map((c) => ({ x: c.x, z: c.z, r: Math.round(c.s * 0.72 * 100) / 100 }))];

/** The water records, the same objects every time (their decks carry the tread, so the walk and the drawing agree). */
export const WATERS = R.WATERS;
for (const w of WATERS) for (const d of w.decks) tread(d, DECK_TOP);

export function polderGroundSpec() {
  const B = R.TULIPPOLDER_BOUNDS, D = R.DYKE;
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [{ x0: (FLOOR_X0 + B.maxX) / 2, z0: B.minZ, x1: (FLOOR_X0 + B.maxX) / 2, z1: B.maxZ, width: B.maxX - FLOOR_X0, y: 0 }];
  strips.push({ x0: D.topX, z0: B.minZ, x1: D.topX, z1: B.maxZ, width: D.topPathW, y: D.topY });
  for (const r of D.ramps) strips.push({ x0: r.fromX, z0: r.z, x1: r.toX, z1: r.z, width: r.w, y0: 0, y1: r.rise });
  return { base: WALL_BASE, strips };
}
export const createPolderGround = () => createGround(polderGroundSpec());

export const ROW_PITCH = 0.5;
export const BAND = 3; // rows of one colour before the next
/** The rows of a field, running east-west inside its ditch ring: each { z, colour, x0, x1 }, a band of BAND rows of each stripe colour in turn. */
export function fieldRows(/** @type {(typeof R.FIELDS)[number]} */ f) {
  const m = R.DITCH_W + 0.6;
  const z0 = f.minZ + m, z1 = f.maxZ - m;
  const n = Math.floor((z1 - z0) / ROW_PITCH) + 1;
  return Array.from({ length: n }, (_, i) => ({ z: z0 + i * ROW_PITCH, colour: f.stripes[Math.floor(i / BAND) % f.stripes.length], x0: f.minX + m, x1: f.maxX - m }));
}
