// What Temple Garden's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Moss is who calls (Call rings, the Pillar after 20 s without progress, the map pin while the step
// is open, a Twinkle on the one thing to take: the fallen leaf). No arrows in the world: the shared marks only. While Moss swims or sleeps no cue is given, so no Pillar clashes with the swim.
import { BEAT, BANK, LEAF, CUSHION } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, met: boolean, sitting: boolean, holding: string | null, moss: { x: number, z: number }, mossNear: boolean, swimming: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function templegardenCue(n) {
  const moss = { x: n.moss.x, z: n.moss.z };
  if (n.beat === BEAT.TOLD || n.swimming) return null; // (told: she only watches; swimming: the swim plays out)
  if (n.beat === BEAT.LEAD) return n.met ? { key: '1.bank', goal: BANK, caller: moss, cueText: 'The south bank of the koi pond' } : { key: '1.moss', goal: moss, caller: moss, cueText: 'Moss the turtle, in the moss garden' };
  if (n.beat === BEAT.KOI) return { key: n.sitting ? '2.sitting' : '2.sit', goal: BANK, caller: moss, cueText: 'The bank, to sit still by the water' };
  if (n.beat === BEAT.LEAF) return n.holding === 'leaf' ? { key: '3.water', goal: BANK, caller: moss, cueText: 'The water\'s edge, for Moss to ride' } : { key: '3.leaf', goal: LEAF, caller: moss, take: [{ x: LEAF.x, z: LEAF.z, id: 'leaf' }], cueText: 'A fallen bamboo leaf by the grove path' };
  if (!n.mossNear) return { key: '4.moss', goal: moss, caller: moss, cueText: 'Moss is waiting for you' }; // (she waits where she was left)
  return { key: '4.cushion', goal: CUSHION, caller: moss, cueText: 'The cushion on the tea house veranda' };
}
