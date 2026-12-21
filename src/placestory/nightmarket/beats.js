// KUMQUAT'S BELL (the Night Market's story, design section 5): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost, and every beat waits for ever (the nudge sees to it that none can stall). The spec's four stages, on the ground:
//   1 CRATE  Noodle Row: look in the crate under the stall, find the red ribbon     2 ROOF  climb the iron stairs to the roof, where the washing basket hangs     3 TANK  nudge the bell out from behind the middle tank: it rolls and chimes down the drainpipe
//   4 HOME  the bell lands by the gutter grate in the Lantern Square: carry it to Kumquat, hang it on her collar: a wave of lantern light runs down every lane, and every stall puffs its steam      5 TOLD  the market glows on
import { LANTERN_TREE, ROOF_TANKS, lanternStrings, steamPuffs } from '../../world/nightmarketplan.js';

export const BEAT = Object.freeze({ CRATE: 1, ROOF: 2, TANK: 3, HOME: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const ROLL_S = 3; // the bell's roll and its fall down the drainpipe (the roll takes the first 60%)
export const WAVE_SPEED = 11; // metres a second the lantern wave runs from the lantern tree
export const PULSE_S = 1.8; // how long one lantern takes to glow up and settle
export const PUFF_S = 2.4; // how long one stall's steam puff takes
export const SETTLE = 0.35; // the glow every lantern keeps once the wave has passed (and all that reduced motion shows)
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const CRATE = pt(2.6, 4.5); // the crate under the first noodle stall, on the lane's north edge
export const CRATE_REACH = 2.2;
export const BASKET = pt(-22.6, -24.2); // the washing basket on its rope, a step in from the roof's stairs
export const BASKET_NEAR = 4.5; // she has climbed when she is this near it, up on the roof
export const BELL_HID = pt(-31.6, -18.6); // the bell, behind the middle tank (its ladder foot)
export const BELL_REACH = 2.4;
export const PIPE = pt(-33.2, -13.2); // the drainpipe's mouth at the roof's south-west corner
export const GRATE = pt(-11.3, 9.4); // the gutter grate in the Lantern Square, where the bell lands
export const KUMQUAT_REACH = 2.4;
export const TREE = pt(LANTERN_TREE.x, LANTERN_TREE.z); // the wave starts at the lantern tree

/** The bell's place while it rolls: `k` 0..1 over ROLL_S. Roof level to the pipe's mouth for the first 60%, then straight down the pipe (`drop` is metres below the roof). */
export function rollAt(/** @type {number} */ k) {
  const a = Math.min(1, k / 0.6), fall = Math.max(0, (k - 0.6) / 0.4);
  return { x: BELL_HID.x + (PIPE.x - BELL_HID.x) * a, z: BELL_HID.z + (PIPE.z - BELL_HID.z) * a, drop: 5.4 * fall * fall, spin: a * Math.PI * 4 };
}

/** The lantern wave's glow, 0..1, at metres `d` from the tree when `t` seconds have passed: dark until it arrives, a soft pulse, then SETTLE for good. Pure and slow (no flicker). */
export function showAt(/** @type {number} */ t, /** @type {number} */ d) {
  const u = t - d / WAVE_SPEED;
  if (u <= 0) return 0;
  const k = Math.min(1, u / PULSE_S);
  return SETTLE * k + (1 - SETTLE) * Math.sin(Math.PI * k);
}
/** A stall's one puff when the wave reaches it: `k` 0..1 rise and `fade` 0..1..0, or null before and after. */
export function puffAt(/** @type {number} */ t, /** @type {number} */ d) {
  const k = (t - d / WAVE_SPEED) / PUFF_S;
  return k <= 0 || k >= 1 ? null : { k, fade: Math.sin(Math.PI * k) };
}
const dTree = (/** @type {{ x: number, z: number }} */ p) => Math.hypot(p.x - TREE.x, p.z - TREE.z);
/** Every lantern the wave lights (the lantern strings' four lamps each), with its distance from the tree. */
export const LAMPS = Object.freeze(lanternStrings().flatMap((s) => [0, 1, 2, 3].map((k) => {
  const u = -s.half * 0.75 + (s.half * 1.5 * k) / 3, x = s.x + s.ax * u, z = s.z + s.az * u;
  return Object.freeze({ x, z, d: dTree({ x, z }) });
})));
/** Every stall's counter with its distance from the tree. */
export const COUNTERS = Object.freeze(steamPuffs().map((s) => Object.freeze({ x: s.x, z: s.z, d: dTree(s) })));
/** The seconds from the ring until the last lantern has settled and the last puff is gone. */
export const WAVE_END_S = Math.max(...LAMPS.map((l) => l.d), ...COUNTERS.map((c) => c.d)) / WAVE_SPEED + Math.max(PULSE_S, PUFF_S);

/** The middle tank, which the bell hides behind (for the tests). */
export const MIDDLE_TANK = ROOF_TANKS[1];

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ ribbon: boolean, roof: boolean, rolled: boolean, rung: boolean }} */ d) {
  if (beat === BEAT.CRATE && d.ribbon) return BEAT.ROOF;
  if (beat === BEAT.ROOF && d.roof) return BEAT.TANK;
  if (beat === BEAT.TANK && d.rolled) return BEAT.HOME;
  if (beat === BEAT.HOME && d.rung) return BEAT.TOLD;
  return beat;
}
