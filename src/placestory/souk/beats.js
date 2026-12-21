// THE BLUE SKEIN (the Lantern Souk's story, design section 7): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost for good, and every beat waits for ever (the nudge sees to it that none can stall). The spec's four stages, on the ground:
//   1 WARM   Cumin wakes and strolls off along the bright bands: follow her to the courtyard      2 SKEIN  the dyer's skein lies in a dark corner of the arcade: tip the courtyard tray, the spot finds it, carry it back to the dyer
//   3 ROOF   three more things are lost in shade: climb to the roof and tip the roof tray down through the slats      4 LATE   set the three trays so each spot lands on a lamp: the courtyard glows      5 TOLD   the lamps stay lit
// Stage 4 is a state, not the day moving: the sun does not move and nothing is timed.
export const BEAT = Object.freeze({ WARM: 1, SKEIN: 2, ROOF: 3, LATE: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const SPOT_S = 1.4; // a sun spot grows to its full size
export const BEAM_S = 3; // a glint of light runs from a tray to its lamp, then fades (reduced motion shows none)
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const COURTYARD = pt(3, -12); // the courtyard's mouth, by the lane's north end: she has followed Cumin here
export const COURTYARD_NEAR = 3.4;
export const TRAYS = Object.freeze({
  court: Object.freeze({ ...pt(-4, -13), y: 0 }), // the courtyard tray, by the west walk
  roof: Object.freeze({ ...pt(-14.5, -16), y: 4.2 }), // the roof tray, on the roof terrace (the stair's head is at x -15.5, z -2)
  lane: Object.freeze({ ...pt(1.5, -8.5), y: 0 }), // the lane tray, at the lane's north end
});
export const TRAY_REACH = 2.2;
export const SKEIN_CORNER = pt(-10.5, -20); // the dark corner of the arcade, where the skein lies
export const SKEIN_REACH = 2.2;
export const DYER = pt(1.2, 8); // the wool dyer at their recess
export const DYER_LINE = pt(2.4, 9.6); // the drying pole by the dyer, where the skein is hung
export const DYER_REACH = 2.8;
/** The three things lost in shade, which the roof tray's light finds. */
export const LOST = Object.freeze([
  Object.freeze({ id: 'tile', ...pt(-7.5, -17.5) }), // a tile picture
  Object.freeze({ id: 'lamp', ...pt(-5, -23) }), // a lamp
  Object.freeze({ id: 'cat', ...pt(4, -24) }), // a sleepy cat
]);
/** The three lamps of stage 4, and which tray lights which. */
export const LAMPS = Object.freeze([
  Object.freeze({ tray: 'court', ...pt(-8.5, -23) }),
  Object.freeze({ tray: 'roof', ...pt(6.5, -20) }),
  Object.freeze({ tray: 'lane', ...pt(7.5, -13) }),
]);
export const TRAY_KEYS = Object.freeze(['court', 'roof', 'lane']);

/** A sun spot's size 0..1 and a glint's brightness 0..1 `t` seconds after the tray was set (pure, slow, no flicker). */
export const spotAt = (/** @type {number} */ t) => { const k = Math.min(1, Math.max(0, t / SPOT_S)); return k * k * (3 - 2 * k); };
export const beamAt = (/** @type {number} */ t) => (t <= 0 || t >= BEAM_S ? 0 : Math.sin(Math.PI * t / BEAM_S));

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ arrived: boolean, hung: boolean, found: boolean, lit: number }} */ d) {
  if (beat === BEAT.WARM && d.arrived) return BEAT.SKEIN;
  if (beat === BEAT.SKEIN && d.hung) return BEAT.ROOF;
  if (beat === BEAT.ROOF && d.found) return BEAT.LATE;
  if (beat === BEAT.LATE && d.lit >= 3) return BEAT.TOLD;
  return beat;
}
