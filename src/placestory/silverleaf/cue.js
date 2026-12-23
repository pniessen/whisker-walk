// What the Silverleaf story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Saffron is who calls. No arrows in the world: the shared marks only.
import { BEAT, OVERLOOK_AT, GATE, BOWL, JAR, LAMP } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const YARD = { x: -26, z: -31 }; // the Tumble Yard's east side: the way round the garden to the broken steps

/**
 * @param {{ beat: number, saffron: { x: number, z: number }, holding: string | null, jarOut: boolean, jarAt: { x: number, z: number } | null }} n what the story is doing now
 * @returns {Cue | null}
 */
export function silverleafCue(n) {
  const caller = { x: n.saffron.x, z: n.saffron.z };
  const taking = n.jarOut && n.holding !== 'jar' && n.jarAt ? [{ x: n.jarAt.x, z: n.jarAt.z, id: 'jar' }] : null;
  if (n.beat === BEAT.QUAY) return { key: '1.quay', goal: caller, caller, cueText: 'Walk to Saffron, by the rope on the quay' };
  if (n.beat === BEAT.OVERLOOK) return { key: '2.overlook', goal: OVERLOOK_AT, via: YARD, caller, cueText: 'Walk round the garden’s east side to the Tumble Yard, then hop up the broken steps to the Overlook' };
  if (n.beat === BEAT.THREAD) return n.holding === 'jar' ? { key: '3.out', goal: GATE, caller, cueText: 'Carry the jar back out through the garden gate' } : { key: '3.jar', goal: n.jarOut ? JAR : BOWL, via: n.jarOut ? null : GATE, caller, take: taking, cueText: n.jarOut ? 'Pick up the jar by the garden gate' : 'Go in at the garden gate, follow the paths to the stone bowl in the middle, and pick up the jar' };
  if (n.beat === BEAT.HOME) return n.holding === 'jar' ? { key: '4.saffron', goal: caller, caller, cueText: 'Carry the jar to Saffron, at the garden gate' } : { key: '4.take', goal: n.jarAt ?? caller, caller, take: taking, cueText: 'Pick up the jar and carry it' };
  if (n.beat === BEAT.NIGHT) return n.holding === 'jar' ? { key: '5.lamp', goal: LAMP, caller, cueText: 'Carry the jar to the stone lamp on the stage of the amphitheatre' } : { key: '5.take', goal: n.jarAt ?? LAMP, caller, take: taking, cueText: 'Pick up the jar and carry it' };
  return null; // (the lamp burns: she only watches)
}
