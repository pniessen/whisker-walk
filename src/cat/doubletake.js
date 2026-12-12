// THE STARTLED DOUBLE-TAKE (cat motion round 9, 2026-12-10). Look only. A calm critter that starts to flee near her, or a stray
// cat that steps out within 3 m, and she glances, flicks her head away, then snaps back, sharper, ears pricked (design:
// docs/superpowers/specs/2026-12-10-cat-motion-round-9-design.md, section 2). Surprised, never scared: no crouch, no flat ears.
// The head's own record keeps the one thing it last startled at (r.startle.who), so a bird that keeps fleeing is one surprise.
// headlife.js runs it; the walk session gets nothing added. No per-frame allocation.

import { rnd } from './idlelife.js';
import { SALTS } from './salts.js';

export const DOUBLE = Object.freeze({
  p: 0.8, // of surprises
  cooldown: 60, // s between double-takes: a flock flushing is one
  near: 3, within: 1, // m and s: a stray that was beyond the glance's range and is now this near, that soon
  hold: 1.05, // s the head is held on it (then it eases level over the glance's out-time)
  away: 0.4, snap: 0.62, // s: the first look ends and the glance away begins; the glance away (and its breath) ends, the snap begins
  bearing: 0.75, // the snap's share of the first look's bearing
  awayShare: -0.5, // the glance away: this share of the bearing, on the other side
  pitch: 0.06, // rad more pitch in the snap
  tau: Object.freeze([0.1, 0.07, 0.04]), // the head's ease: first look, the glance away, the snap
  prick: 0.1, // rad more ear prick than a plain glance
});

/** @typedef {{ group?: { position: { x: number, z: number }, visible?: boolean, userData: { farT?: number } }, fleeing?: boolean, hidden?: boolean }} Holder */
/** @typedef {{ who: Holder | null, at: number, until: number, n: number }} Startle */
/** @returns {Startle} */
export const newStartle = () => ({ who: null, at: -1, until: -Infinity, n: 0 });

// The head's goal at u seconds in: the share of the bearing, the extra pitch and the ease time, in this scratch (no allocation).
export const PHASE = { mul: 1, up: 0, tau: DOUBLE.tau[0] };
/** @param {number} u */
export function phase(u) {
  const P = PHASE;
  if (u < DOUBLE.away) { P.mul = 1; P.up = 0; P.tau = DOUBLE.tau[0]; }
  else if (u < DOUBLE.snap) { P.mul = DOUBLE.awayShare; P.up = 0; P.tau = DOUBLE.tau[1]; }
  else { P.mul = DOUBLE.bearing; P.up = DOUBLE.pitch; P.tau = DOUBLE.tau[2]; }
  return P;
}

const TAU = 2 * Math.PI;
// Her place and the limit round her nose, for the scan (one cat at a time).
let _x = 0, _z = 0, _rot = 0, _behind = 0;
/** @param {NonNullable<Holder['group']>} o @param {number} d */
function infront(o, d) {
  if (!(d > 0.15) || o.visible === false) return false;
  const a = Math.atan2(-(o.position.x - _x), -(o.position.z - _z)) - _rot;
  return Math.abs(a - TAU * Math.round(a / TAU)) <= _behind;
}

/**
 * The surprise now, if any: a critter that is fleeing within `range` and in front (and is not the one last startled at), or a stray
 * that came within DOUBLE.near less than DOUBLE.within s after being beyond `range`. It becomes st.who, so a bird that keeps
 * fleeing is one surprise; a critter that stops fleeing, or a stray that goes far off, is let go.
 * @param {Startle} st @param {{ position: { x: number, z: number }, rotation: { y: number } }} cat
 * @param {{ critters?: { list?: Holder[] }, strayCats?: { strays?: Holder[] } }} s @param {number} t @param {number} range @param {number} behind
 * @returns {Holder | null}
 */
export function surprise(st, cat, s, t, range, behind) {
  _x = cat.position.x; _z = cat.position.z; _rot = cat.rotation.y; _behind = behind;
  let found = /** @type {Holder | null} */ (null);
  const list = s.critters?.list;
  if (list) for (let i = 0; i < list.length; i++) {
    const c = list[i], g = c.group;
    if (c === st.who && !c.fleeing) st.who = null;
    if (!found && c.fleeing && g && c !== st.who && !c.hidden) {
      const d = Math.hypot(g.position.x - _x, g.position.z - _z);
      if (d <= range && infront(g, d)) found = c;
    }
  }
  const strays = s.strayCats?.strays;
  if (strays) for (let i = 0; i < strays.length; i++) {
    const c = strays[i], g = c.group;
    if (!g) continue;
    const d = Math.hypot(g.position.x - _x, g.position.z - _z), u = g.userData;
    if (d > range) { u.farT = t; if (c === st.who) st.who = null; continue; }
    if (!found && d < DOUBLE.near && c !== st.who && t - (u.farT ?? -Infinity) < DOUBLE.within && infront(g, d)) found = c;
  }
  if (found) st.who = found;
  return found;
}

/** Is the n-th surprise of this cat one of the 8 in 10 that get the double-take? @param {number} seed @param {number} n */
export const doubles = (seed, n) => rnd(seed, SALTS.doubleTake, n) < DOUBLE.p;
