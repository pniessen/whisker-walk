// The Alpine story's beats and the animal's follow, as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone and nothing is lost:
// the animal follows by choice, along the cat's own steps (so it only ever walks over ground she walked), 1.6 m behind her, never ahead; a bell rings until it is home.
//   1 BRUNA the west meadow's cow   2 HEIDI the mid meadow's goat   3 THE TAN COW the east meadow's cow   4 TOLD the village bell has rung
export const BEAT = Object.freeze({ BRUNA: 1, HEIDI: 2, TAN: 3, TOLD: 4 });
export const NUDGE_S = 120; // seconds with nothing done: the story takes the next step itself, so no walk can stall
export const SHIMMER_S = 40; // a quiet glow shows where the bell is, this long after it began (a muted or deaf child is never stuck)
export const GAP = 1.6; // metres of her path between the cat and the animal that follows
export const WALK = 3.4, CATCH_UP = 5; // metres a second
export const RING_S = Object.freeze({ near: 2.5, far: 7 }); // seconds between the bell's rings: sooner as she nears
export const TOLL_S = 6; // the village bell swings this long

/** Seconds until the next ring of the bell, for a cat this far (metres) from it. */
export const ringEvery = (/** @type {number} */ d) => Math.min(RING_S.far, Math.max(RING_S.near, 2 + d / 10));

/** The beat after this one, given the animals home so far. */
export const beatAfter = (/** @type {number} */ home) => Math.min(BEAT.TOLD, home + 1);

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, yaw: number, moving: boolean, trail: Pt[], head: number, last: Pt }} Follow */

/** A follower standing at `at`, called by a cat standing at `cat`. */
export const newFollow = (/** @type {Pt} */ at, /** @type {Pt} */ cat) => /** @type {Follow} */ ({ x: at.x, z: at.z, yaw: 0, moving: false, trail: [], head: 0, last: { x: cat.x, z: cat.z } });

/** The length of her path from the animal to the cat: the animal, the trail points it has still to reach, the cat. */
export function pathLeft(/** @type {Follow} */ f, /** @type {Pt} */ cat) {
  let len = 0, px = f.x, pz = f.z;
  for (let i = f.head; i < f.trail.length; i++) { len += Math.hypot(f.trail[i].x - px, f.trail[i].z - pz); px = f.trail[i].x; pz = f.trail[i].z; }
  return len + Math.hypot(cat.x - px, cat.z - pz);
}

/** One step: the cat's steps are kept as a trail; the animal walks it, at most to GAP behind the cat. Writes into `f`. */
export function followStep(/** @type {Follow} */ f, /** @type {Pt} */ cat, /** @type {number} */ dt) {
  if (Math.hypot(cat.x - f.last.x, cat.z - f.last.z) >= 0.3) { f.trail.push({ x: cat.x, z: cat.z }); f.last = { x: cat.x, z: cat.z }; }
  const left = pathLeft(f, cat);
  let budget = Math.min(Math.max(left - GAP, 0), (left > 5 ? CATCH_UP : WALK) * dt);
  f.moving = budget > 0;
  while (budget > 1e-6) {
    const to = f.head < f.trail.length ? f.trail[f.head] : cat;
    const d = Math.hypot(to.x - f.x, to.z - f.z);
    if (d > 1e-6) f.yaw = Math.atan2(to.x - f.x, to.z - f.z);
    if (d <= budget) { f.x = to.x; f.z = to.z; budget -= d; if (f.head < f.trail.length) f.head++; else break; }
    else { f.x += ((to.x - f.x) / d) * budget; f.z += ((to.z - f.z) / d) * budget; break; }
  }
  if (f.head > 64) { f.trail.splice(0, f.head); f.head = 0; }
  return f;
}

/** One step straight toward `to` at `speed` (the animal going to graze once home). Returns true on arrival. */
export function stroll(/** @type {{ x: number, z: number, yaw: number, moving: boolean }} */ f, /** @type {Pt} */ to, /** @type {number} */ speed, /** @type {number} */ dt) {
  const d = Math.hypot(to.x - f.x, to.z - f.z);
  if (d <= 0.05) { f.moving = false; return true; }
  const s = Math.min(d, speed * dt);
  f.yaw = Math.atan2(to.x - f.x, to.z - f.z);
  f.x += ((to.x - f.x) / d) * s; f.z += ((to.z - f.z) / d) * s;
  f.moving = true;
  return d - s <= 0.05;
}
