// THREE HELLOS (Geyser Basin's story, design section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?kettle=1 with the world): the beats and where each thing stands, as plain data and pure functions
// (no THREE, no clock, no saved field: the story lives for one walk). Nobody talks: Ranger Ivy points, hums and nods, and the deck cheers. No danger, no chase, no loss, no countdown, no real time: a missed day costs nothing.
//   1 HUT     Ranger Ivy waves from the hut door; a little paw floats over her. Say hello to her.
//   2 HELLOS  stand on each of the three paw plates for one puff (about 6 s; stepping off only pauses it, nothing resets). Each vent says hello with a bigger puff and a chime.
//   3 BIG     the hut's horn calls the big one. At the viewing deck the geyser goes when she stands there (about 6 s up, a hang, a settle), and everyone on the deck cheers.
//   4 TOLD    Ivy stamps the map. The geyser goes again whenever she stands on the deck; the vents keep their beats.
// The three small vents puff on their own beat, 6 to 9 s each, drawn from the walk's seeded stream: the same walk always makes the same beats, and each visit differs.
import { RANGER_HUT_SPOT, RANGER_DECK_SPOT } from '../../world/geyserbasinlifeplan.js';
import { VENTS, PLATES, DECK, GEYSER, MAP_SIGN } from '../../world/geyserbasinplan.js';

export const BEAT = Object.freeze({ HUT: 1, HELLOS: 2, BIG: 3, TOLD: 4 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (no beat can stall)
export const PUFF_S = 6; // seconds on a plate for one puff
export const PLATE_R = 1.3; // metres from a plate's middle that count as standing on it
export const REACH = 3; // metres from Ivy, the deck ranger or the map sign to take the press
export const SIGN_REACH = 2.6;
export const MUD_R = 7; // metres from the mud pots to hear them plop (a line, once)
export const BEAT_MIN_S = 6; // a vent's own beat: every 6 to 9 s
export const BEAT_MAX_S = 9;
/** The big one, in seconds: up, a hang, a settle (the spec's "about 6 s up, a hang, a settle"). */
export const GEYSER_S = Object.freeze({ up: 6, hang: 2, settle: 3 });
export const GEYSER_TOTAL = GEYSER_S.up + GEYSER_S.hang + GEYSER_S.settle;
export const GEYSER_TOP = 12; // metres the plume's top reaches over its cone

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const IVY_AT = pt(RANGER_HUT_SPOT.x, RANGER_HUT_SPOT.z);
export const DECK_RANGER_AT = pt(RANGER_DECK_SPOT.x, RANGER_DECK_SPOT.z);
export const SIGN_AT = pt(MAP_SIGN.x, MAP_SIGN.z);
export const GEYSER_AT = pt(GEYSER.x, GEYSER.z);
export const MUD_AT = pt(-26, -18);
/** The three paw plates, each with the small vent it sits beside (the plan's three vents that have a plate). */
export const HELLO_SPOTS = Object.freeze(PLATES.map((p, i) => Object.freeze({ plate: pt(p[0], p[1]), vent: pt(VENTS.filter((v) => v.plate)[i].x, VENTS.filter((v) => v.plate)[i].z) })));
/** The deck's middle. */
export const DECK_AT = pt((DECK.x0 + DECK.x1) / 2, (DECK.z0 + DECK.z1) / 2);

/** True when she stands on the viewing deck (a step inside its edge). */
export const onDeck = (/** @type {{ x: number, z: number }} */ p) => p.x >= DECK.x0 + 0.8 && p.x <= DECK.x1 - 0.8 && p.z >= DECK.z0 + 0.8 && p.z <= DECK.z1 - 0.8;
/** The plate she stands on (0..2), or -1. */
export function plateAt(/** @type {{ x: number, z: number }} */ p) {
  for (let i = 0; i < HELLO_SPOTS.length; i++) if (Math.hypot(p.x - HELLO_SPOTS[i].plate.x, p.z - HELLO_SPOTS[i].plate.z) <= PLATE_R) return i;
  return -1;
}
/** The three vents' own beats, in seconds (6 to 9 each), from a 0..1 stream: the same stream gives the same beats. */
export const ventBeats = (/** @type {() => number} */ rng) => HELLO_SPOTS.map(() => BEAT_MIN_S + rng() * (BEAT_MAX_S - BEAT_MIN_S));
/** The order the bubble points at the plates, from the same stream (a rotation and maybe a flip: a different visit points a different way first). Any order is fine for her: it only says which is NEXT. */
export function helloOrder(/** @type {() => number} */ rng) {
  const first = Math.min(2, Math.floor(rng() * 3)), flip = rng() < 0.5;
  return [0, 1, 2].map((k) => (first + (flip ? 3 - k : k)) % 3);
}
/** How high the geyser's plume is at `t` seconds into its run, 0..1: rises over `up`, holds over `hang`, falls over `settle`. Pure, and 0 outside the run. */
export function plumeAt(/** @type {number} */ t) {
  if (t <= 0 || t >= GEYSER_TOTAL) return 0;
  const { up, hang } = GEYSER_S;
  if (t < up) return Math.sin((t / up) * Math.PI / 2);
  if (t < up + hang) return 1;
  return Math.cos(((t - up - hang) / GEYSER_S.settle) * Math.PI / 2);
}
/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ greeted: boolean, hellos: number, geyserDone: boolean, stamped: boolean }} */ d) {
  if (beat === BEAT.HUT && d.greeted) return BEAT.HELLOS;
  if (beat === BEAT.HELLOS && d.hellos >= 3) return BEAT.BIG;
  if (beat === BEAT.BIG && d.geyserDone && d.stamped) return BEAT.TOLD;
  return beat;
}
