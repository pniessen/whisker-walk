// THE CHATTER (cat motion, round 6; look only). After watching a bird a while she now and then chatters at it: her
// head trembles fast and small and her whiskers shiver with it (cat/whiskerlife.js reads userData.chatterW and
// chatterS). No jaw moves: the mouth is a baked line. The glance (cat/headlife.js) steps this, adds the tremor to its
// own turn of the head and stays on the bird while it lasts, at most CHATTER.extend s past its own slot.
// Reduced motion: no shake, a held "intent" face (whiskers part way forward, one small dip of the head).
// One record per cat; nothing is allocated per frame. Its salt: chatter (the armed window) in cat/salts.js.
import { slotEvent, eventValues } from './idlelife.js';
import { SALTS } from './salts.js';

export const CHATTER = Object.freeze({
  every: 240, p: 0.7, window: 20, // a window in each slot; the first long look at a bird inside it. Never two within `every` s
  held: 1, range: 4, // s watched, m off
  dur: Object.freeze([1, 1.4]), extend: 1.2, // s; the most it keeps the glance on past its slot
  in: 0.2, out: 0.3, // s
  hz: 9, pitch: 0.035, yaw: 0.015, phase: 1.1, // rad; the yaw's lead makes the shake a thin ellipse
  soft: 0.6, dip: 0.03, dipIn: 0.6, // reduced motion: the whiskers' share, the dip and its time
});
const WINDOW = [CHATTER.window, CHATTER.window];
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);

/**
 * @typedef {{ e: number, dur: number, at: number, cut: boolean, quit: number, pitch: number, yaw: number }} Chatter `e` seconds into it (-1: none), `at` when the last began, `pitch` and `yaw` what to add to the head's turn
 */

/** @returns {Chatter} */
export const chatterRecord = () => ({ e: -1, dur: 0, at: -Infinity, cut: false, quit: 1, pitch: 0, yaw: 0 });

/** Drop it at once (a new pose, a clock jump). @param {Chatter} c */
export function chatterStop(c) { c.e = -1; c.pitch = 0; c.yaw = 0; }

/**
 * One frame, after the glance's weight is stepped. Writes userData.chatterW (0..1) and chatterS (the shake's wave, -1..1).
 * @param {import('three').Object3D} cat @param {import('./headlife.js').HeadRecord} r @param {number} seed @param {number} t @param {number} dt @param {boolean} free nothing else has her head @param {boolean} reducedMotion
 */
export function chatterStep(cat, r, seed, t, dt, free, reducedMotion) {
  const c = r.chat, ud = cat.userData, o = r.target;
  c.pitch = 0; c.yaw = 0;
  if (c.e < 0) {
    if (!(free && r.on && o && ud.watching && r.watching.kind === 'bird' && r.watching.held >= CHATTER.held)) return;
    if (!ud.parts.whiskers?.[0] || (t - c.at >= 0 && t - c.at < CHATTER.every)) return;
    if (Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z) > CHATTER.range) return;
    if (slotEvent(seed, SALTS.chatter, CHATTER.every, CHATTER.p, WINDOW, t) < 0) return;
    c.e = 0; c.at = t; c.cut = false; c.quit = 1;
    c.dur = CHATTER.dur[0] + (CHATTER.dur[1] - CHATTER.dur[0]) * eventValues()[0];
  } else c.e += dt;
  if (!r.on && !c.cut) { c.cut = true; c.dur = Math.min(c.dur, c.e - dt + CHATTER.extend); } // the glance's slot is over
  if (!free || o?.visible === false || c.quit < 1) c.quit *= Math.exp(-dt / 0.07); // something came up: gone quickly, for good
  if (!o || c.e >= c.dur || c.quit < 0.01) { c.e = -1; return; }
  const left = smooth(clamp01((c.dur - c.e) / CHATTER.out)) * c.quit;
  const env = smooth(clamp01(c.e / CHATTER.in)) * left;
  ud.chatterW = env * (reducedMotion ? CHATTER.soft : 1);
  if (reducedMotion) { c.pitch = -CHATTER.dip * smooth(clamp01(c.e / CHATTER.dipIn)) * left * r.w; return; }
  const wave = 2 * Math.PI * CHATTER.hz * c.e;
  ud.chatterS = Math.sin(wave);
  c.pitch = CHATTER.pitch * env * r.w * Math.sin(wave);
  c.yaw = CHATTER.yaw * env * r.w * Math.sin(wave + CHATTER.phase);
}
