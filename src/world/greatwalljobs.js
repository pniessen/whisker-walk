// =============================================================================
// THE GREAT WALL: THE TWO JOBS THAT NEED NO ACTORS, AS A WALK'S OWN STATE (slice 2; pure: no THREE, no clock, no random number, nothing saved).
//   RELIGHT: three beacons, one on each tower, in any order; the third starts the finale.
//   CARRY:   the scroll from the stand at the Gate to the first tower's shelf, then on to the third tower's shelf.
// They run in the area's own life, not through the job runner: the runner writes the saved game on a finish (src/jobs/jobsave.js recordJobDone), so a flagged place keeps its own
// walk-scoped state (docs/superpowers/specs/2026-12-09-great-wall-design.md section 8, flag 1). Every press answers: pressOffer always returns what was done, for the life to show and say.
// =============================================================================
import * as L from './greatwalllifeplan.js';

/** @typedef {'stand' | 'carry0' | 'shelf0' | 'carry1' | 'delivered'} ScrollAt */
/** @typedef {{ lit: boolean[], order: number[], scroll: ScrollAt }} Jobs */
/** @typedef {{ kind: 'beacon' | 'scroll' | 'shelf' | 'magpie' | 'chimes', i: number }} Offer */


export const createJobs = () => /** @type {Jobs} */ ({ lit: [false, false, false], order: [], scroll: 'stand' });
export const relightDone = (/** @type {Jobs} */ j) => j.order.length >= 3;
export const carryDone = (/** @type {Jobs} */ j) => j.scroll === 'delivered';
export const carrying = (/** @type {Jobs} */ j) => j.scroll === 'carry0' || j.scroll === 'carry1';

const near = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** What she can use from where she stands (the nearest in reach), or null. `magpie` is where the magpie is now. @param {{ x: number, z: number }} at @param {Jobs} j @param {{ x: number, z: number } | null} [magpie] */
export function offerAt(at, j, magpie = null) {
  /** @type {{ kind: Offer['kind'], i: number, d: number }[]} */ const all = [];
  for (let i = 0; i < 3; i++) if (!j.lit[i]) all.push({ kind: 'beacon', i, d: near(at, L.beaconAt(i)) / L.REACH.beacon });
  if (j.scroll === 'stand') all.push({ kind: 'scroll', i: 0, d: near(at, L.STAND) / L.REACH.stand });
  const shelf = j.scroll === 'carry0' || j.scroll === 'shelf0' ? 0 : j.scroll === 'carry1' ? 1 : -1; // which shelf is asking: the first tower's (index 0 of the shelves) or the third's
  if (shelf >= 0) all.push({ kind: 'shelf', i: shelf, d: near(at, L.shelfAt(L.SHELF_TOWERS[shelf])) / L.REACH.shelf });
  if (magpie) all.push({ kind: 'magpie', i: 0, d: near(at, magpie) / L.REACH.magpie });
  all.push({ kind: 'chimes', i: 0, d: near(at, L.CHIMES) / L.REACH.chimes });
  const best = all.filter((o) => o.d <= 1).sort((a, b) => a.d - b.d)[0];
  return best ? { kind: best.kind, i: best.i } : null;
}

/** Which prompt an offer gets (greatwalllive.js says it in words): beacon, scroll, shelfPut, shelfUp, magpie or chimes. @param {Offer} o @param {Jobs} j */
export function promptKind(o, j) {
  if (o.kind === 'shelf') return j.scroll === 'shelf0' ? 'shelfUp' : 'shelfPut';
  return o.kind;
}

/**
 * Carries out a press and says what happened (the life shows it): { code, n, i }. `gateDown` is the needs-two portcullis across the third tower's stair.
 * Codes: lit (n = how many are lit now), gate (the portcullis is still down), took, put (the scroll is on the first shelf), took-on, delivered.
 * @param {Jobs} j @param {Offer} o @param {boolean} [gateDown]
 */
export function pressOffer(j, o, gateDown = false) {
  if (o.kind === 'beacon') {
    if (o.i === 2 && gateDown) return { code: 'gate', n: j.order.length, i: o.i };
    if (!j.lit[o.i]) { j.lit[o.i] = true; j.order.push(o.i); }
    return { code: 'lit', n: j.order.length, i: o.i };
  }
  if (o.kind === 'scroll') { j.scroll = 'carry0'; return { code: 'took', n: 0, i: 0 }; }
  if (o.kind === 'shelf') {
    if (j.scroll === 'carry0') { j.scroll = 'shelf0'; return { code: 'put', n: 0, i: 0 }; }
    if (j.scroll === 'shelf0') { j.scroll = 'carry1'; return { code: 'took-on', n: 0, i: 0 }; }
    j.scroll = 'delivered';
    return { code: 'delivered', n: 0, i: 1 };
  }
  return { code: o.kind, n: 0, i: o.i };
}
