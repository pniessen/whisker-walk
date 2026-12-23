// What the day's stage of the Moonflower wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Nobody calls: Teasel is in view
// or the thing is, and her walking is the signal.
import { BUD, BY_BUD, CAN_AT } from './spots.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// Asked every frame, so one cue of each kind (and its take points) is made once and filled in. A goal is a point that does not move,
// or Teasel herself (the engine keeps it past this frame); a `take` list is read at once.
const FOLLOW = { key: 'follow', cueText: 'Follow Teasel to the bud that has never opened', goal: /** @type {Pt} */ (BY_BUD), n: 0 };
const WATER = { key: '', cueText: 'Carry the watering can to the bud and water it', goal: BUD, n: 0 };
const CAN = { key: '', cueText: 'Fetch the watering can for the bud', goal: CAN_AT, take: [CAN_AT], n: 0 };
const FLUFF = { key: '', cueText: 'Hop up and bat the high fluff down for Teasel', goal: /** @type {Pt} */ (BY_BUD), take: /** @type {{ x: number, z: number, up: number }[]} */ ([]), n: 0 };
const SIT = { key: 'sit', cueText: 'Sit with Teasel beside the bud', goal: BY_BUD, beat: false };
/** @type {typeof FLUFF.take} */
const points = [];

/**
 * @param {{ no: number, teasel: Pt, ahead: Pt, held: boolean, high: { x: number, z: number, y: number }[], trips: number }} n @param {Pt} cat
 * @returns {Cue | null} the same object for the same kind of step: read it at once
 */
export function bloomCue({ no, teasel, ahead, held, high, trips }, cat) {
  if (no === 0) { FOLLOW.goal = ahead; FOLLOW.n = Math.round(d2(ahead, BY_BUD)); return FOLLOW; }
  if (no === 1) {
    const c = held ? WATER : CAN;
    c.key = held ? `water-${trips}` : `can-${trips}`; c.n = trips;
    return c;
  }
  if (no === 2) {
    let near = /** @type {Pt | null} */ (null), i = 0;
    for (const f of high) {
      if (!near || d2(f, cat) < d2(near, cat)) near = f;
      const p = (points[i] ??= { x: 0, z: 0, up: 0 });
      p.x = f.x; p.z = f.z; p.up = f.y;
      FLUFF.take[i++] = p;
    }
    FLUFF.take.length = i;
    FLUFF.key = `fluffs-${high.length}`; FLUFF.goal = near ?? teasel; FLUFF.n = 3 - high.length;
    return FLUFF;
  }
  if (no === 3) return SIT;
  return null;
}
