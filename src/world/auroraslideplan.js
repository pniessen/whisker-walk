// =============================================================================
// AURORA ICE BAY: THE SLIDE RIDE'S PLAN (slice 2). Pure data and pure functions (no THREE, no clock, no Math.random): the groove as a ride path, where the six gates sit along it,
// the start mark's reach, the free spots she hops off onto, and the words' keys. The groove itself is auroraplan.js SLIDE (drawn by aurorastageb.js); the ride is auroraslidelive.js.
// =============================================================================
import * as P from './auroraplan.js';
import { SPECS, pathLength } from './pathride.js';

export const SLIDE_SPEC = Object.freeze({ ...SPECS.slide, loop: false }); // an open run: it ends at the finish
/** The groove's middle line as a ride path, start first. */
export const SLIDE_PATH = Object.freeze(P.SLIDE.map(([x, z]) => Object.freeze({ x, z })));
export const SLIDE_LEN = pathLength(SLIDE_PATH, false);

export const START_MARK = Object.freeze({ reach: 2.6, spotUp: 1.1 }); // she can board from this close to the start mark; the "press" hint floats this high
export const GATE_REACH = 1.7; // a gate counts when she passes within this of its middle (the groove's half-width, so any line down the groove counts)
export const FINISH_HOLD = 0.35; // s: the beat she lies at the finish before the hop off
export const DIVE_TIME = 0.25; // s: standing to flat (the design's fixed transition)

/** Each gate's distance along the run (metres), from the gates' places on the groove. */
export function gateDistances() {
  const cum = [0];
  for (let i = 1; i < SLIDE_PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(SLIDE_PATH[i].x - SLIDE_PATH[i - 1].x, SLIDE_PATH[i].z - SLIDE_PATH[i - 1].z));
  return P.slideGates().map((g) => {
    const i = SLIDE_PATH.findIndex((p) => p.x === g.x && p.z === g.z);
    return cum[Math.max(0, i)];
  });
}

/** Free spots to hop off onto: both sides of the groove every few metres, a body's width past the banks, and the snow by the start and the finish. Never on a collider, always inside the bounds. */
export const HOP_SPOTS = Object.freeze((() => {
  const cols = P.auroraColliders(), B = P.AURORA_BOUNDS, out = [];
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 1 && x < B.maxX - 1 && z > B.minZ + 1 && z < B.maxZ - 1 && cols.every((c) => Math.hypot(c.x - x, c.z - z) > c.r + 0.5);
  for (let i = 0; i < SLIDE_PATH.length; i += 3) {
    const a = SLIDE_PATH[Math.max(0, i - 1)], b = SLIDE_PATH[Math.min(SLIDE_PATH.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    for (const s of [1, -1]) {
      const x = Math.round((SLIDE_PATH[i].x - ((b.z - a.z) / d) * s * (P.SLIDE_WIDTH / 2 + 1.6)) * 100) / 100;
      const z = Math.round((SLIDE_PATH[i].z + ((b.x - a.x) / d) * s * (P.SLIDE_WIDTH / 2 + 1.6)) * 100) / 100;
      if (ok(x, z)) out.push(Object.freeze({ x, z }));
    }
  }
  const end = SLIDE_PATH[SLIDE_PATH.length - 1];
  for (const [dx, dz] of [[-3, 0], [-3, 2.5], [-3, -2.5], [0, 3]]) if (ok(end.x + dx, end.z + dz)) out.push(Object.freeze({ x: end.x + dx, z: end.z + dz }));
  return out;
})());

export const SLIDE_KEYS = Object.freeze({ board: 'aurora.slide.board', off: 'aurora.slide.off', name: 'aurora.slide.name', cheer: 'aurora.slide.cheer', gates: 'aurora.slide.gates', all: 'aurora.slide.all' });
