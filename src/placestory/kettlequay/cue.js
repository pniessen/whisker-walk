// What the Kettle Quay story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next. No arrows in the world: the shared marks only.
import { BEAT, KITTEN_AT, DECK_AT, PLATE_VIA, KITTEN_VIA, HOME_VIA, GARDEN_OUT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, plate: { id?: string, x: number, z: number } | null, cat?: { x: number, z: number }, kitten: { x: number, z: number } }} n what the story is doing now (the nearest plate still out, where the kitten is)
 * @returns {Cue | null}
 */
export function kettlequayCue(n) {
  if (n.beat === BEAT.PLATE || n.beat === BEAT.ROUND) {
    if (!n.plate) return null;
    const at = { x: n.plate.x, z: n.plate.z };
    return { key: n.beat === BEAT.PLATE ? '1.plate' : '2.round', goal: at, take: [at], via: plateVia(n), cueText: n.beat === BEAT.PLATE ? 'A plate by the water' : 'Another plate, at any door' };
  }
  if (n.beat === BEAT.KITTEN) { const at = { x: KITTEN_AT.x, z: KITTEN_AT.z }; return { key: '3.kitten', goal: at, caller: at, via: inGarden(n.cat) ? undefined : KITTEN_VIA, cueText: 'The ferry\'s kitten, asleep on the tea garden wall' }; }
  if (n.beat === BEAT.HOME) { const at = { x: DECK_AT.x, z: DECK_AT.z }; return { key: '4.home', goal: at, caller: { x: n.kitten.x, z: n.kitten.z }, via: HOME_VIA, cueText: 'The ferry\'s deck, with the kitten behind you' }; }
  return null; // (the last boat is home: she only rests)
}

/** The way-points to a plate; a cat standing inside the tea garden (x 14..46, north of its wall at z 14) leaves it by the gap and the ramp first, unless the plate is the garden's own. */
function plateVia(/** @type {{ plate: { id?: string } | null, cat?: { x: number, z: number } }} */ n) {
  const own = (n.plate?.id && PLATE_VIA[n.plate.id]) || undefined;
  const c = n.cat;
  if (!own || !inGarden(c) || n.plate?.id === 'd4') return own;
  return [...GARDEN_OUT, ...own];
}

function inGarden(/** @type {{ x: number, z: number } | undefined} */ c) { return !!c && c.x > 14 && c.x < 46 && c.z < 14 && c.z > -8; }
