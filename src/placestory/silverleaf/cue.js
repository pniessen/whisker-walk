// What the Silverleaf story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Saffron is who calls. No arrows in the world: the shared marks only.
import { BEAT, OVERLOOK_AT, GATE, BOWL, JAR, LAMP } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, saffron: { x: number, z: number }, holding: string | null, jarOut: boolean, jarAt: { x: number, z: number } | null }} n what the story is doing now
 * @returns {Cue | null}
 */
export function silverleafCue(n) {
  const caller = { x: n.saffron.x, z: n.saffron.z };
  const taking = n.jarOut && n.holding !== 'jar' && n.jarAt ? [{ x: n.jarAt.x, z: n.jarAt.z, id: 'jar' }] : null;
  if (n.beat === BEAT.QUAY) return { key: '1.quay', goal: caller, caller, cueText: 'Saffron, by the rope on the quay' };
  if (n.beat === BEAT.OVERLOOK) return { key: '2.overlook', goal: OVERLOOK_AT, caller, cueText: 'The Overlook, up the broken steps of the Tumble Yard' };
  if (n.beat === BEAT.THREAD) return n.holding === 'jar' ? { key: '3.out', goal: GATE, caller, cueText: 'Back out through the garden gate' } : { key: '3.jar', goal: n.jarOut ? JAR : BOWL, caller, take: taking, cueText: 'The jar in the stone bowl at the heart of the Thread Garden' };
  if (n.beat === BEAT.HOME) return n.holding === 'jar' ? { key: '4.saffron', goal: caller, caller, cueText: 'Saffron, at the garden gate' } : { key: '4.take', goal: n.jarAt ?? caller, caller, take: taking, cueText: 'The jar, ready to carry' };
  if (n.beat === BEAT.NIGHT) return n.holding === 'jar' ? { key: '5.lamp', goal: LAMP, caller, cueText: 'The stone lamp on the stage of the amphitheatre' } : { key: '5.take', goal: n.jarAt ?? LAMP, caller, take: taking, cueText: 'The jar, ready to carry' };
  return null; // (the lamp burns: she only watches)
}
