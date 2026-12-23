// What Temple Garden's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Moss is who calls (Call rings, the Pillar after 20 s without progress, the map pin while the step
// is open, a Twinkle on the one thing to take: the fallen leaf). No arrows in the world: the shared marks only. While Moss swims or sleeps no cue is given, so no Pillar clashes with the swim.
import { BEAT, BANK, LEAF, CUSHION, MOSS_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

// The way to Moss at the start (she is 46 m off, east of the pond, behind bamboo): the east path's bend, the pond's east bank, then the moss garden. The pin and the Call rings go to each in turn from the first second.
const TO_MOSS = Object.freeze([{ x: 12, z: 18 }, { x: 14.6, z: 9.1 }, { x: 14.6, z: -1 }]);
// The leaf lies by the grove path's start, on the pond's west side: the pond's west path leads to it.
const TO_LEAF = Object.freeze([{ x: -12.4, z: 9.1 }]);

/**
 * @param {{ beat: number, met: boolean, sitting: boolean, holding: string | null, moss: { x: number, z: number }, mossNear: boolean, swimming: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function templegardenCue(n) {
  const moss = { x: n.moss.x, z: n.moss.z };
  if (n.beat === BEAT.TOLD || n.swimming) return null; // (told: she only watches; swimming: the swim plays out)
  if (n.beat === BEAT.LEAD) return n.met ? { key: '1.bank', goal: BANK, caller: moss, cueText: 'The south bank of the koi pond' } : { key: '1.moss', goal: moss, caller: moss, via: Math.hypot(moss.x - MOSS_AT.x, moss.z - MOSS_AT.z) < 6 ? TO_MOSS : null, take: [{ x: moss.x, z: moss.z, id: 'moss' }], cueText: 'Moss the turtle, far to the east in the moss garden: take the east path past the pond and follow the pin' };
  if (n.beat === BEAT.KOI) return { key: n.sitting ? '2.sitting' : '2.sit', goal: BANK, caller: moss, cueText: 'The pond\'s south bank: stand there and press E to sit still by the water' };
  if (n.beat === BEAT.LEAF) return n.holding === 'leaf' ? { key: '3.water', goal: BANK, caller: moss, cueText: 'The water\'s edge: stand there and press E to float the leaf for Moss to ride' } : { key: '3.leaf', goal: LEAF, caller: moss, via: TO_LEAF, take: [{ x: LEAF.x, z: LEAF.z, id: 'leaf' }], cueText: 'A fallen bamboo leaf by the grove path, west of the pond: walk to it and press E to pick it up' };
  if (!n.mossNear) return { key: '4.moss', goal: moss, caller: moss, cueText: 'Moss is waiting for you' }; // (she waits where she was left)
  return { key: '4.cushion', goal: CUSHION, caller: moss, cueText: 'The cushion on the tea house veranda' };
}
