// What Clack's Grand Opening wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Clack is who calls. No arrows in the world: the shared marks only
// (a Twinkle on a thing to take, a Pillar on the place, Call rings from Clack), the same way as Burdock's story (src/placestory/hollow/cue.js).
import { BEAT, KEY_AT, BUNKER, COAL_AT, COAL_ID, FLAG_AT, POST, LEVER, LAMPS, nearestNugget } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ x: number, z: number }} Pt */

/**
 * @param {{ beat: number, cat: Pt, clack: Pt, holding: string | null, keyLying: boolean, lying: boolean[], delivered: number, flagLying: boolean, lamp: number, winding: boolean, dwelling: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function tinytownCue(n) {
  const caller = { x: n.clack.x, z: n.clack.z };
  switch (n.beat) {
    case BEAT.HELLO: return { key: '0.hello', goal: caller, caller, cueText: 'Clack, the little wind-up engine' };
    case BEAT.KEY:
      if (n.holding === 'key') return { key: '1.back', goal: caller, caller, cueText: 'Clack, the little wind-up engine' };
      return { key: '1.key', goal: KEY_AT, caller, take: n.keyLying ? [{ ...KEY_AT, id: 'key' }] : null, cueText: 'The big brass key, by the hollow log' };
    case BEAT.WIND: return n.winding ? null : { key: '2.wind', goal: caller, caller, cueText: 'Clack, the little wind-up engine' };
    case BEAT.COAL: {
      if (n.holding?.startsWith('coal')) return { key: `3.bunker.${n.delivered}`, goal: BUNKER, caller, n: n.delivered, cueText: 'Clack’s coal bunker' };
      const i = nearestNugget(n.cat, n.lying);
      if (i < 0) return { key: `3.bunker.${n.delivered}`, goal: BUNKER, caller, n: n.delivered, cueText: 'Clack’s coal bunker' };
      const take = n.lying.flatMap((v, k) => (v ? [{ ...COAL_AT[k], id: COAL_ID[k] }] : []));
      return { key: `3.coal.${n.delivered}`, goal: COAL_AT[i], caller, take, n: n.delivered, cueText: `A black lump of coal (${n.delivered} of 3 in the bunker)` };
    }
    case BEAT.FLAG:
      if (n.holding === 'flag') return { key: '4.post', goal: POST, caller, cueText: 'Carry the flag to the signal post, and press E' };
      return { key: '4.flag', goal: FLAG_AT, caller, take: n.flagLying ? [{ ...FLAG_AT, id: 'flag' }] : null, cueText: 'Walk to the small flag under the tall light on the Town platform, and press E to pick it up' };
    case BEAT.POINTS: return { key: '5.lever', goal: LEVER, caller, cueText: 'Walk to the blue points lever under the tall light, next to the signal post, and press E' };
    case BEAT.RUN: {
      const goal = LAMPS[Math.min(n.lamp, LAMPS.length - 1)];
      return { key: `6.lamp.${n.lamp}${n.dwelling ? '.here' : '.on'}`, goal, caller, n: n.lamp, cueText: 'The station lamp', beat: n.dwelling };
    }
    default: return null; // (told: the table is lit and she only watches)
  }
}
