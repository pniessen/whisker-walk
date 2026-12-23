// What the canyon story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the fox kit is who calls. No arrows in the world: the shared marks only.
import { BEAT, GLINTS } from './rules.js';
import { STAIR } from '../../world/rockcanyonplan.js';
import { GLINT_SPOTS, RIM, STONE_SPOTS, SHELF, JAR_SPOT, JAR_DOWN, LAMP } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, kit: { x: number, z: number }, holding: string | null, woken: readonly boolean[], got: number, next: number, jarOut: boolean }} n what the story is doing now (`next`: the stone the tune wants touched next)
 * @returns {Cue | null}
 */
export function canyonCue(n) {
  const caller = { x: n.kit.x, z: n.kit.z };
  const stairFoot = { x: STAIR.x, z: STAIR.fromZ }; // the carved stair's foot: the terrace and the cistern's rim are up it
  const woken = n.woken.filter(Boolean).length;
  if (n.beat === BEAT.WATER) {
    if (woken < GLINTS) { const take = GLINT_SPOTS.filter((_, i) => !n.woken[i]); return { key: `1.glints.${woken}`, goal: take[0], caller, take, n: woken, cueText: 'Walk along the water channel to the next glint of water' }; }
    return { key: '1.rim', goal: RIM, via: stairFoot, caller, cueText: 'Climb the carved stair to the cistern and touch its rim stone' };
  }
  if (n.beat === BEAT.ECHO) return { key: `2.stones.${n.got}`, goal: STONE_SPOTS[n.next], caller, n: n.got, cueText: 'Touch the three humming stones on the terrace, one after another' };
  if (n.beat === BEAT.JAR) {
    if (n.holding === 'jar') return { key: '3.terrace', goal: JAR_DOWN, via: stairFoot, caller, cueText: 'Carry the jar up the carved stair and set it down on the terrace' };
    return { key: '3.jar', goal: n.jarOut ? JAR_SPOT : SHELF, caller, take: n.jarOut ? [{ x: JAR_SPOT.x, z: JAR_SPOT.z, id: 'jar' }] : null, cueText: 'Pick up the clay jar by the potter\'s shelf' };
  }
  if (n.beat === BEAT.LAMP) return { key: '4.lamp', goal: LAMP, caller, cueText: 'Go to the lamp on the hall wall and light it' };
  return null; // (the lamp is lit: she only watches)
}
