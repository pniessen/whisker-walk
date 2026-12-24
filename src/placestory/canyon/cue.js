// What the canyon story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the fox kit is who calls. No arrows in the world: the shared marks only.
import { BEAT, GLINTS } from './rules.js';
import { STAIR } from '../../world/rockcanyonplan.js';
import { GLINT_SPOTS, RIM, STONE_SPOTS, SHELF, JAR_SPOT, JAR_DOWN, LAMP } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/** the stones as she sees them from the stair head (story-findable 3: "stone 2" named nothing she could see) */
const STONE_NAME = ['far stone', 'middle stone', 'stone nearest the stair'];
/** the tune stones' card, by what the tune is doing (play-test 15: "touch them one after another" never said to watch the order first, nor that the tune waits) */
export function stonesWords(/** @type {{ got: number, showing?: boolean, near?: boolean, glow?: number, next?: number }} */ n) {
  if (n.showing) return (n.glow ?? -1) >= 0 ? `Now the ${STONE_NAME[n.glow ?? 0]} glows: remember the order, then touch them the same way` : 'Watch which stone glows first, then touch them back in the same order';
  if (n.got > 0) return `Touch the next stone of the tune, the ${STONE_NAME[n.next ?? 0]}: stone ${n.got + 1} of 3`;
  if (n.near) return 'Wait here by the stones: in a moment they glow the tune again, one by one, then touch them in that order';
  return 'Go to the three humming stones at the top of the carved stair, watch them glow, then touch them in that order';
}

/**
 * @param {{ beat: number, kit: { x: number, z: number }, holding: string | null, woken: readonly boolean[], got: number, next: number, jarOut: boolean, showing?: boolean, glow?: number, near?: boolean }} n what the story is doing now (`next`: the stone the tune wants touched next)
 * @returns {Cue | null}
 */
export function canyonCue(n) {
  const caller = { x: n.kit.x, z: n.kit.z };
  const stairFoot = { x: STAIR.x, z: STAIR.fromZ }; // the carved stair's foot: the terrace and the cistern's rim are up it
  const woken = n.woken.filter(Boolean).length;
  if (n.beat === BEAT.WATER) {
    if (woken < GLINTS) { const take = GLINT_SPOTS.filter((_, i) => !n.woken[i]); return { key: `1.glints.${woken}`, goal: take[0], caller, take, n: woken, cueText: 'Follow the water channel to the next glint of water, under the tall light' }; }
    return { key: '1.rim', goal: RIM, via: stairFoot, caller, cueText: 'Climb the carved stair to the cistern and touch its rim stone' };
  }
  if (n.beat === BEAT.ECHO) return { key: `2.stones.${n.got}`, goal: STONE_SPOTS[n.next], via: n.near || n.got > 0 ? undefined : stairFoot, caller, n: n.got, cueText: stonesWords(n) };
  if (n.beat === BEAT.JAR) {
    if (n.holding === 'jar') return { key: '3.terrace', goal: JAR_DOWN, via: stairFoot, caller, cueText: 'Carry the jar up the carved stair: set it down at the top, where the stair meets the terrace' };
    return { key: '3.jar', goal: n.jarOut ? JAR_SPOT : SHELF, caller, take: n.jarOut ? [{ x: JAR_SPOT.x, z: JAR_SPOT.z, id: 'jar' }] : null, cueText: 'Pick up the clay jar standing at the foot of the carved stair, by the wooden shelf of jars, under the tall light' };
  }
  if (n.beat === BEAT.LAMP) return { key: '4.lamp', goal: LAMP, caller, cueText: 'Go to the lamp on the hall wall and light it' };
  return null; // (the lamp is lit: she only watches)
}
