// What Burdock's Long Sleep wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Burdock is who calls. No arrows in the world: the shared marks only.
import { BEAT, ACORNS, APPLES } from './rules.js';
import { APPLE_TREE, CART, ACORN_SPOTS, SHELF } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, burdock: { x: number, z: number }, holding: string | null, apples: { id: string, x: number, z: number }[], acorns: { id: string, x: number, z: number }[], carted: number, shelved: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function hollowCue(n) {
  const caller = { x: n.burdock.x, z: n.burdock.z };
  if (n.beat === BEAT.SHAKE) return { key: '1.shake', goal: { x: APPLE_TREE.x, z: APPLE_TREE.z }, caller, cueText: 'Stand by the big apple tree (the ring) and press E to shake it' };
  if (n.beat === BEAT.CART) {
    if (n.holding?.startsWith('apple') || !n.apples.length) return { key: `1.cart.${n.carted}`, goal: { x: CART.x, z: CART.z }, caller, n: n.carted, cueText: 'Carry the apple to Burdock’s cart (the ring) and press E' };
    return { key: `1.apples.${n.carted}`, goal: n.apples[0], caller, take: n.apples, n: n.carted, cueText: `Pick up an apple in the grass (E) and take it to the cart (${n.carted} of ${APPLES} there)` };
  }
  if (n.beat === BEAT.PANTRY) {
    if (n.holding?.startsWith('acorn')) return { key: `2.shelf.${n.shelved}`, goal: { x: SHELF.x, z: SHELF.z }, caller, n: n.shelved, cueText: 'Carry the acorn to the pantry shelf (the ring) and press E' };
    const take = n.acorns.length ? n.acorns : ACORN_SPOTS.slice(0, 1);
    return { key: `2.acorns.${n.shelved}`, goal: take[0], caller, take: n.acorns, n: n.shelved, cueText: `Pick up an acorn (E) under the big old oak, and take it to the pantry shelf (${n.shelved} of ${ACORNS} there)` };
  }
  return null; // (the bell, the squirrel's nut and the end: she only watches)
}
