// CHIMNEY VALLEY'S STORY (spec section 7, "a three-step story", walk-scoped): the beats, where each thing stands and the balloon's numbers, as plain data and pure functions (no THREE, no clock, no saved field).
// Nobody speaks and nobody chases: Berrin the balloon keeper and the baker point, hum, nod and cheer; the beats in order, any pace, always ending well:
//   1 QUIET  "The Quiet Field": the lane smells of bread; the baker's warm bun is hers to carry (a warm cheer, never needed); at the field one basket still has loose lines, and she reads which   2 KNOTS  "Three Little Knots": carry each red line to the glowing stake and tie it
//   3 VALLEY "The Valley From Low Down": step into the basket, float one slow lap at 5 m on its three ropes (or press "Come down" at any time); a card appears   4 TOLD   the balloon stays tied and can be ridden again
import { LAUNCH_FIELD, RINGS, BAKERY, cappadociaValleyColliders } from '../../world/chimneyvaleplan.js';

export const BEAT = Object.freeze({ QUIET: 1, KNOTS: 2, VALLEY: 3, TOLD: 4 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (a walk can never stall)
export const SEE_R = 15; // metres from the waiting basket: she has read which one it is
export const LINES = 3;
export const REACH = Object.freeze({ line: 2.6, stake: 2.0, bun: 2.6, keeper: 3.8, board: 3.0 });

/** The balloon's numbers (spec section 6.1): all metres and seconds; the cat's real ground never moves, the height is a drawn lift that the kit's seat carries her up on. */
export const LIFT = Object.freeze({ REST: 0.5, TOP: 5, TOP_STILL: 2, CEIL: 6, RISE_S: 6, LOWER_S: 4, FILL_S: 3 });
export const OVAL = Object.freeze({ a: 7, b: 3.5, n: 24 }); // the tether loop: 14 x 7 m, a closed 24-gon (about 34 m round: a lap of about 50 s at 0.7 m/s)
export const SPEC = /** @type {import('../../world/pathride.js').PathSpec} */ (/** @type {unknown} */ (Object.freeze({ id: 'balloon', vMin: 0.55, vMax: 0.85, laneHalf: 0, loop: true, bumpers: false, accel: 0.25, ease: 0.15, latSpeed: 0, stops: Object.freeze([]) })));
export const RIM_H = 0.6; // the basket's rim: a cat's head clears it (woven sides, no open side, no gap)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
/** The rings the seeded draw may pick: the four on the east side, so the loop stays clear of the chimneys' feet (a contract row measures it). */
export const CANDIDATES = Object.freeze(RINGS.map((_, i) => i).filter((i) => RINGS[i].x >= LAUNCH_FIELD.x - 2));
/** The waiting ring of a walk, from a 0..1 draw. */
export const ringFor = (/** @type {number} */ u) => CANDIDATES[Math.min(CANDIDATES.length - 1, Math.floor(Math.max(0, u) * CANDIDATES.length))];

/** The tether loop for a ring: an oval 14 x 7 m with the ring at its first point, so the basket starts and ends over its own ring: the north point for the north row, the south point for the south row (the two rings at x 16.5), the east end for the two at x 23 (so the loop keeps clear of the keeper's hut and the chimneys' feet). */
export function ovalFor(/** @type {number} */ ring) {
  const r = RINGS[ring], north = ring < 3, east = r.x > LAUNCH_FIELD.x + 2;
  const cx = east ? r.x - OVAL.a : r.x, cz = east ? r.z : north ? r.z + OVAL.b : r.z - OVAL.b, t0 = east ? 0 : north ? -Math.PI / 2 : Math.PI / 2;
  return Object.freeze(Array.from({ length: OVAL.n }, (_, k) => { const phi = t0 + (k / OVAL.n) * Math.PI * 2; return pt(cx + OVAL.a * Math.cos(phi), cz + OVAL.b * Math.sin(phi)); }));
}
/** The three stakes round a ring, where the stage drew them (chimneyvalestageb.js drawField: angle k/3 turn plus the ring's number, 0.7 m outside its edge). */
export const stakesFor = (/** @type {number} */ ring) => Object.freeze([0, 1, 2].map((k) => { const an = (k / 3) * Math.PI * 2 + ring, r = RINGS[ring]; return pt(r.x + Math.cos(an) * (r.r + 0.7), r.z + Math.sin(an) * (r.r + 0.7)); }));
/** Where the three loose red lines lie: in a row 4.6 m from the basket's middle toward the field's middle, so each is 2.5 m or more from every stake (a carry of a few steps, never a tie at her paws). */
export const linesFor = (/** @type {number} */ ring) => Object.freeze([-0.4, 0, 0.4].map((da) => { const r = RINGS[ring], an = (ring < 3 ? Math.PI / 2 : -Math.PI / 2) + da; return pt(r.x + Math.cos(an) * 4.6, r.z + Math.sin(an) * 4.6); }));
/** The step stool: a low 0.4 m step on the south side of the basket (the field's south ramp is the way in). */
export const stoolFor = (/** @type {number} */ ring) => pt(RINGS[ring].x, RINGS[ring].z + 1.45);

/** Where she may be set down: the stool, then a ring of open ground round the loop; none inside a solid thing. */
export function spotsFor(/** @type {number} */ ring) {
  const solid = cappadociaValleyColliders(), oval = ovalFor(ring), cx = oval.reduce((s, p) => s + p.x, 0) / oval.length, cz = oval.reduce((s, p) => s + p.z, 0) / oval.length;
  const round = Array.from({ length: 16 }, (_, k) => pt(cx + (OVAL.a + 2) * Math.cos((k / 16) * Math.PI * 2), cz + (OVAL.b + 2.2) * Math.sin((k / 16) * Math.PI * 2)));
  const free = (/** @type {{ x: number, z: number }} */ p) => solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.9) && Math.abs(p.z - LAUNCH_FIELD.z) < LAUNCH_FIELD.ovalD / 2 + 4.5;
  return Object.freeze([stoolFor(ring), ...round.filter(free)]);
}

/** The bun lies by the baker's bench, on the open ground in front (the bench and its loaves are solid). */
export const BUN_AT = pt(BAKERY.bench.x, BAKERY.bench.z - 1.7);
/** Where Berrin stands to be handed the bun: the hut's own door side. */
export const KEEPER_AT = pt(LAUNCH_FIELD.hut.x, LAUNCH_FIELD.hut.z);

/** The basket's height now, by phase (a pure ease): 'rest' at REST; 'fill' REST ... REST (the basket settles, the envelope fills); 'rise' REST to top over RISE_S; 'float' top; 'lower' top to REST over LOWER_S. t = seconds into the phase. */
export function liftAt(/** @type {'rest' | 'rise' | 'float' | 'lower'} */ phase, /** @type {number} */ t, /** @type {boolean} */ still) {
  const top = still ? LIFT.TOP_STILL : LIFT.TOP, ease = (/** @type {number} */ u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
  if (phase === 'rise') return Math.min(LIFT.CEIL, LIFT.REST + (top - LIFT.REST) * ease(t / LIFT.RISE_S));
  if (phase === 'float') return Math.min(LIFT.CEIL, top);
  if (phase === 'lower') return Math.min(LIFT.CEIL, LIFT.REST + (top - LIFT.REST) * (1 - ease(t / LIFT.LOWER_S)));
  return LIFT.REST;
}

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ read: boolean, tied: number, risen: boolean }} */ d) {
  if (beat === BEAT.QUIET && d.read) return BEAT.KNOTS;
  if (beat === BEAT.KNOTS && d.tied >= LINES) return BEAT.VALLEY;
  if (beat === BEAT.VALLEY && d.risen) return BEAT.TOLD;
  return beat;
}
