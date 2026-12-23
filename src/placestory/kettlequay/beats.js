// LAST BOAT HOME (Kettle Quay's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?kettlequay=1 with the world): the beats and where each thing stands, as plain data and pure functions
// (no THREE, no clock, no saved field: the story lives for one walk, so a missed day costs nothing). It reuses the round of doors (src/world/kettlequayround.js) and builds no second one. No danger, no chase, no loss.
//   1 PLATE   a plate waits by the water: eat at any plate.
//   2 ROUND   take any four plates in all (the round); the world says the ferry's kitten has wandered off to a warm wall.
//   3 KITTEN  the kitten is asleep on the tea garden's wall: sit down beside it (no carry, no rescue). It wakes and is ready to go home.
//   4 HOME    walk to the ferry's deck; the kitten trots along behind her on her own path (it waits when she is far, and is never in the way).
//   5 TOLD    sit on the deck together; the deck lamp is lit (the round's), the strait's lights come on, and the deckhand says goodnight.
import { FERRY_DECK } from '../../world/istanbulcatsplan.js';
import { ROUND_OF } from '../../world/kettlequayfolkdata.js';

export const BEAT = Object.freeze({ PLATE: 1, ROUND: 2, KITTEN: 3, HOME: 4, TOLD: 5 });
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

/** The ferry's kitten sleeps against the tea garden's north cat wall, between the two strays (x 22 and x 38) and well clear of the path's gap at x 30, one step off the wall's run on the garden side. */
export const KITTEN_AT = pt(26.5, -4.7);
export const SIT_REACH = 3.4; // metres from the kitten to take the press that sits her down beside it
/** Where the two sit on the ferry's open deck: the strait side of the deck, clear of the deckhand (who stands by the gangway), the funnel and the rail cat. */
export const DECK_AT = pt(FERRY_DECK.x - 1.5, FERRY_DECK.z + 1.5);
/** Way-points from the route-finder's own walk (play-test 2026-12-23): walls and the garden rail lie off the straight line, so the pin leads round them. A plate with no entry is straight ahead. */
export const PLATE_VIA = /** @type {Readonly<Record<string, { x: number, z: number }[]>>} */ (Object.freeze({ d2: [pt(-4, 26), pt(-6, 23)], d4: [pt(30, 27.5), pt(30, 21), pt(30, 12)], d5: [pt(-4, 26), pt(-6, 23), pt(-9, 20)] }));
export const KITTEN_VIA = [pt(30, 27.5), pt(30, 21), pt(30, 12)]; // to the ramp foot, then straight up the ramp to the tea garden
export const HOME_VIA = [pt(30, 12), pt(30, 21), pt(30, 27.5), pt(-4, 26), pt(-12, 33)]; // back along the north walk to the gangway's mouth
export const GARDEN_OUT = [pt(30, 12), pt(30, 21), pt(30, 27.5)]; // from inside the tea garden to the quay: through the wall's gap and down the ramp, first
export const DECK_REACH = 3.2; // metres from the deck spot to take the press that ends the story
export const KITTEN_SPEED = 2.6; // metres a second the kitten trots along her trail
export const KITTEN_GAP = 1.4; // metres the kitten keeps behind her
export const TRAIL_STEP = 0.5; // metres between two samples of her trail
export const JUMP = 15; // metres in one frame: a gate or a map jump; the kitten is set down beside her again
export const WAKE_S = 2.5; // seconds the kitten takes to wake, stretch and stand

/** The beat after this one, given what is done. A round that was made before the story looked (any order) carries straight on. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ taken: number, sat: boolean, home: boolean }} */ d) {
  if (beat === BEAT.PLATE && d.taken >= 1) return BEAT.ROUND;
  if (beat === BEAT.ROUND && d.taken >= ROUND_OF) return BEAT.KITTEN;
  if (beat === BEAT.KITTEN && d.sat) return BEAT.HOME;
  if (beat === BEAT.HOME && d.home) return BEAT.TOLD;
  return beat;
}

/**
 * The kitten follows her trail: a list of points she has walked (so it only ever steps where she stepped). It trots along it at KITTEN_SPEED and stops KITTEN_GAP short of her.
 * `k` is { x, z, yaw, go }, changed in place; `trail` is shortened as the kitten passes each point. Returns how far it moved.
 */
export function followTrail(/** @type {{ x: number, z: number, yaw: number, go: boolean }} */ k, /** @type {{ x: number, z: number }[]} */ trail, /** @type {{ x: number, z: number }} */ cat, /** @type {number} */ d) {
  k.go = false;
  let budget = KITTEN_SPEED * Math.max(0, d), moved = 0;
  while (budget > 1e-6 && trail.length && Math.hypot(cat.x - k.x, cat.z - k.z) > KITTEN_GAP) {
    const t = trail[0], g = Math.hypot(t.x - k.x, t.z - k.z);
    const s = Math.min(g, budget, 0.1); // (short steps, so it stops at the gap and never walks into her)
    if (g > 1e-6) { k.yaw = Math.atan2(t.x - k.x, t.z - k.z); k.x += ((t.x - k.x) / g) * s; k.z += ((t.z - k.z) / g) * s; }
    budget -= s; moved += s;
    if (s >= g - 1e-6) trail.shift();
  }
  k.go = moved > 1e-6;
  if (!k.go) k.yaw = Math.atan2(cat.x - k.x, cat.z - k.z);
  return moved;
}
/** Adds her place to the trail when she has moved TRAIL_STEP from its last point. Returns true when she jumped (a gate or a map step): the trail is cleared and the caller sets the kitten down beside her. */
export function layTrail(/** @type {{ x: number, z: number }[]} */ trail, /** @type {{ x: number, z: number }} */ last, /** @type {{ x: number, z: number }} */ cat) {
  const g = Math.hypot(cat.x - last.x, cat.z - last.z);
  if (g >= JUMP) { trail.length = 0; last.x = cat.x; last.z = cat.z; return true; }
  if (g >= TRAIL_STEP) { trail.push({ x: cat.x, z: cat.z }); last.x = cat.x; last.z = cat.z; }
  return false;
}
