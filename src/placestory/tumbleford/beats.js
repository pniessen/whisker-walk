// THE JAMMED WINDMILL, the steps and the places as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk). The design is section 7 of
// docs/superpowers/specs/2026-12-10-western-design.md. Nothing is chased, nothing is lost and nothing is timed against her: the pony waits for her, and the herd only walks by.
//   0 MEET    Saffron calls from the Milk Bar porch             (the design's "The Quiet Street")
//   1 CORRAL  go to Chaparral at the corral gate                ("Ride Out"; the pony ride is not built, so she walks beside the pony)
//   2 TRAIL   walk with Chaparral along the north of the Long Trail to the windmill
//   3 JAM     pounce on the tumbleweed stuck in the windmill    ("The Jam")
//   4 HOME    walk back to Saffron's porch                      ("The Herd Comes In")
//   5 WATCH   sit beside Saffron while the herd walks down Main Street at sundown
//   6 TOLD    the end
import { CORRAL, WINDMILL } from '../../world/tumblefordplan.js';

export const BEAT = Object.freeze({ MEET: 0, CORRAL: 1, TRAIL: 2, JAM: 3, HOME: 4, WATCH: 5, TOLD: 6 });

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const SAFFRON_AT = pt(-3.4, -15.7); // on the Milk Bar's porch, facing the street
export const SIT_SPOT = pt(-1.8, -15.4); // the place on the porch beside her
export const PONY_HOME = pt(CORRAL.gate.x, CORRAL.gate.z);
/** The pony's way to the windmill: the Long Trail's home leg walked the other way (clear of every collider), and in to the foot of the tower. */
export const TRAIL = Object.freeze([PONY_HOME, pt(-6, 4), pt(-2, -10), pt(14, -10), pt(29.4, -9.4), pt(31, -7.2)]);
export const BALL_AT = pt(WINDMILL.x, WINDMILL.z - 0.85); // the tumbleweed wedged against the tower's north side
export const TUB_AT = pt(WINDMILL.x + 1.8, WINDMILL.z + 0.7); // the tub the pump fills

export const MEET_R = 2.6, PONY_R = 2.8, BALL_R = 3.2, SIT_R = 2.2, ARRIVE_R = 9;
export const PONY_MPS = 2.2;
export const NEAR_R = 7; // the pony walks on while she is this near (or ahead of it)
export const ROLL_S = 2.4; // the freed tumbleweed rolls away over this long
export const WATCH_S = 18; // seconds she watches the herd (it only counts while she stays near)
export const DUSK_S = 9;
export const HERD_FROM_S = 26; // the herd is already this far into its walk when she sits, so it is soon beside the porch
export const HERD_STILL_S = 28; // under reduced motion: the line stands on the street in front of her

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export const routeLength = (/** @type {readonly { x: number, z: number }[]} */ r) => r.reduce((n, p, i) => (i ? n + dist(r[i - 1], p) : 0), 0);
/** Where a route is after `s` metres: { x, z, yaw (0 faces +z) }; a distance past the end is the end. */
export function routePoint(/** @type {readonly { x: number, z: number }[]} */ r, /** @type {number} */ s) {
  let left = Math.max(0, s);
  for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], b = r[i], d = dist(a, b);
    if (left <= d || i === r.length - 1) {
      const k = d > 0 ? Math.min(1, left / d) : 1;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    left -= d;
  }
  return { x: r[0].x, z: r[0].z, yaw: 0 };
}
/** The pony's next distance along its way: it goes on while she is near it, or already ahead of it (nearer the end than it is); otherwise it waits. `reduced`: it is there at once. */
export function ponyStep(/** @type {number} */ s, /** @type {number} */ dt, /** @type {readonly { x: number, z: number }[]} */ route, /** @type {{ x: number, z: number }} */ cat, reduced = false) {
  const len = routeLength(route);
  if (reduced) return len;
  const here = routePoint(route, s), end = route[route.length - 1];
  if (dist(cat, here) > NEAR_R && dist(cat, end) >= dist(here, end)) return s;
  return Math.min(len, s + PONY_MPS * dt);
}
/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));
/** Mixes two 0xRRGGBB colours (k 0 is `a`, 1 is `b`). */
export function mix(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) {
  const ch = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
/** The picture in the speaker's bubble at each step (a picture, never a word), and who it floats over. */
export const BUBBLE = Object.freeze(/** @type {Record<number, { who: 'saffron' | 'pony', icon: 'mill' | 'pony' | 'weed' | 'drop' | 'cow' }>} */ ({
  [BEAT.MEET]: { who: 'saffron', icon: 'mill' }, [BEAT.CORRAL]: { who: 'saffron', icon: 'pony' }, [BEAT.TRAIL]: { who: 'pony', icon: 'mill' },
  [BEAT.JAM]: { who: 'pony', icon: 'weed' }, [BEAT.HOME]: { who: 'saffron', icon: 'drop' }, [BEAT.WATCH]: { who: 'saffron', icon: 'cow' },
}));
