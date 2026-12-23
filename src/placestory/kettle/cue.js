// What the Geyser Basin story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and a ranger is who calls. No arrows in the world: the shared marks only.
import { BEAT, IVY_AT, DECK_RANGER_AT, DECK_AT, HELLO_SPOTS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, next: number, geyserDone: boolean }} n what the story is doing now (the next plate to stand on, whether the big one has gone)
 * @returns {Cue | null}
 */
export function kettleCue(n) {
  if (n.beat === BEAT.HUT) return { key: '1.hut', goal: IVY_AT, caller: IVY_AT, cueText: 'Ranger Ivy, at the ranger hut' };
  if (n.beat === BEAT.HELLOS) { const s = HELLO_SPOTS[n.next].plate; return { key: `2.plate.${n.next}`, goal: s, caller: IVY_AT, cueText: 'Stand on the paw plate (the ring) on the boardwalk, beside a small vent' }; }
  if (n.beat === BEAT.BIG && !n.geyserDone) return { key: '3.deck', goal: DECK_AT, caller: DECK_RANGER_AT, cueText: 'Walk onto the viewing deck and wait: the big geyser will go' };
  if (n.beat === BEAT.BIG) return { key: '3.stamp', goal: DECK_RANGER_AT, caller: DECK_RANGER_AT, cueText: 'The geyser has gone: go to the ranger on the deck and press E for the map stamp' };
  return null; // (the basin is told: she only watches, and the big one goes when she likes)
}
