// What the Souk story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Cumin is who calls. No arrows in the world: the shared marks only.
// Each cue says the action, the thing and where; a way-point (`via`) leads round what is in the way: the courtyard's mouth for the indoor steps, the side alley and the foot of the roof stair for the roof.
import { STAIR } from '../../world/marrakechsoukplan.js';
import { BEAT, COURTYARD, TRAYS, SKEIN_CORNER, DYER_LINE, LAMPS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

const ALLEY = { x: 0, z: STAIR.z0 }; // the side alley's mouth in the lane, then the roof stair's foot at its end
const STAIR_FOOT = { x: STAIR.x, z: STAIR.z0 };

/**
 * @param {{ beat: number, cumin: { x: number, z: number }, holding: string | null, tipped: boolean, skeinOut: boolean, set: Record<string, boolean> }} n what the story is doing now
 * @returns {Cue | null}
 */
export function soukCue(n) {
  const caller = { x: n.cumin.x, z: n.cumin.z };
  if (n.beat === BEAT.WARM) return { key: '1.court', goal: COURTYARD, caller, cueText: 'Follow Cumin north along the lane to the courtyard with the fountain' };
  if (n.beat === BEAT.SKEIN) {
    if (!n.tipped) return { key: '2.tray', goal: TRAYS.court, via: COURTYARD, caller, cueText: 'Go into the courtyard and tip the brass tray by its west walk' };
    if (n.holding === 'skein') return { key: '2.dyer', goal: DYER_LINE, caller, cueText: 'Carry the skein back south along the lane to the dyer\'s drying pole' };
    return { key: '2.skein', goal: SKEIN_CORNER, via: COURTYARD, caller, take: n.skeinOut ? [{ x: SKEIN_CORNER.x, z: SKEIN_CORNER.z, id: 'skein' }] : null, cueText: 'Pick up the skein in the shady corner of the arcade, past the courtyard' };
  }
  if (n.beat === BEAT.ROOF) return { key: '3.roof', goal: TRAYS.roof, via: [ALLEY, STAIR_FOOT], caller, cueText: 'Go down the side alley to the roof stair, and climb it to the brass tray on the roof' };
  if (n.beat === BEAT.LATE) {
    const lamp = LAMPS.find((l) => !n.set[l.tray]);
    if (lamp) return { key: `4.${lamp.tray}`, goal: TRAYS[/** @type {keyof typeof TRAYS} */ (lamp.tray)], caller, cueText: 'Turn a brass tray so its spot of sun lands on a lamp' };
  }
  return null; // (the lamps glow: she only watches)
}
