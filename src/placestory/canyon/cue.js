// What the canyon story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the fox kit is who calls. No arrows in the world: the shared marks only.
import { BEAT, GLINTS } from './rules.js';
import { GLINT_SPOTS, RIM, STONE_SPOTS, SHELF, JAR_SPOT, JAR_DOWN, LAMP } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, kit: { x: number, z: number }, holding: string | null, woken: readonly boolean[], got: number, next: number, jarOut: boolean }} n what the story is doing now (`next`: the stone the tune wants touched next)
 * @returns {Cue | null}
 */
export function canyonCue(n) {
  const caller = { x: n.kit.x, z: n.kit.z };
  const woken = n.woken.filter(Boolean).length;
  if (n.beat === BEAT.WATER) {
    if (woken < GLINTS) { const take = GLINT_SPOTS.filter((_, i) => !n.woken[i]); return { key: `1.glints.${woken}`, goal: take[0], caller, take, n: woken, cueText: 'A glint of water along the channel' }; }
    return { key: '1.rim', goal: RIM, caller, cueText: 'The cistern\'s rim stone' };
  }
  if (n.beat === BEAT.ECHO) return { key: `2.stones.${n.got}`, goal: STONE_SPOTS[n.next], caller, n: n.got, cueText: 'The three humming stones on the terrace' };
  if (n.beat === BEAT.JAR) {
    if (n.holding === 'jar') return { key: '3.terrace', goal: JAR_DOWN, caller, cueText: 'Up the stair, to the terrace' };
    return { key: '3.jar', goal: n.jarOut ? JAR_SPOT : SHELF, caller, take: n.jarOut ? [{ x: JAR_SPOT.x, z: JAR_SPOT.z, id: 'jar' }] : null, cueText: 'The clay jar on the potter\'s shelf' };
  }
  if (n.beat === BEAT.LAMP) return { key: '4.lamp', goal: LAMP, caller, cueText: 'The lamp on the wall' };
  return null; // (the lamp is lit: she only watches)
}
