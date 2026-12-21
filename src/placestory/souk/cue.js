// What the Souk story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Cumin is who calls. No arrows in the world: the shared marks only.
import { BEAT, COURTYARD, TRAYS, SKEIN_CORNER, DYER_LINE, LAMPS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, cumin: { x: number, z: number }, holding: string | null, tipped: boolean, skeinOut: boolean, set: Record<string, boolean> }} n what the story is doing now
 * @returns {Cue | null}
 */
export function soukCue(n) {
  const caller = { x: n.cumin.x, z: n.cumin.z };
  if (n.beat === BEAT.WARM) return { key: '1.court', goal: COURTYARD, caller, cueText: 'The courtyard, where the lane opens out by the fountain' };
  if (n.beat === BEAT.SKEIN) {
    if (!n.tipped) return { key: '2.tray', goal: TRAYS.court, caller, cueText: 'The brass tray by the courtyard\'s west walk' };
    if (n.holding === 'skein') return { key: '2.dyer', goal: DYER_LINE, caller, cueText: 'The wool dyer\'s drying pole, in the lane' };
    return { key: '2.skein', goal: SKEIN_CORNER, caller, take: n.skeinOut ? [{ x: SKEIN_CORNER.x, z: SKEIN_CORNER.z, id: 'skein' }] : null, cueText: 'The skein, in the shady corner of the arcade' };
  }
  if (n.beat === BEAT.ROOF) return { key: '3.roof', goal: TRAYS.roof, caller, cueText: 'The brass tray up on the roof, past the stair' };
  if (n.beat === BEAT.LATE) {
    const lamp = LAMPS.find((l) => !n.set[l.tray]);
    if (lamp) return { key: `4.${lamp.tray}`, goal: TRAYS[/** @type {keyof typeof TRAYS} */ (lamp.tray)], caller, cueText: 'A brass tray that has not yet found its lamp' };
  }
  return null; // (the lamps glow: she only watches)
}
