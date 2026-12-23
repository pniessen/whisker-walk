// What the Floating Market story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the seller who asks is the caller. No arrows in the world: the shared marks only.
import { BEAT, AT, MAT, SELLERS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ x: number, z: number }} Pt */

/**
 * @param {{ beat: number, holding: string | null, out: Record<string, boolean>, given: Record<string, boolean>, sellers: Pt[] }} n what the story is doing now (sellers: the life's four, fruit, noodles, flowers, Gran)
 * @returns {Cue | null}
 */
export function floatingmarketCue(n) {
  const [fruit, noodles, flowers, gran] = (n.sellers.length === 4 ? n.sellers : [SELLERS.fruit, SELLERS.noodles, SELLERS.flowers, SELLERS.gran]).map((s) => ({ x: s.x, z: s.z }));
  const take = (/** @type {'fruit' | 'herbs' | 'bowl' | 'posy'} */ id) => (n.out[id] ? [{ x: AT[id].x, z: AT[id].z, id }] : null);
  if (n.beat === BEAT.FRUIT) return n.holding === 'fruit' ? { key: '1.gran', goal: SELLERS.gran, caller: gran, cueText: 'Give the mango to Gran: cross the bridge to the far walk, and press E by her' } : { key: '1.fruit', goal: AT.fruit, caller: fruit, take: take('fruit'), cueText: 'Pick up the mango by the fruit seller: walk to the glint and press E' };
  if (n.beat === BEAT.HERBS) return n.holding === 'herbs' ? { key: '2.noodles', goal: SELLERS.noodles, caller: noodles, cueText: 'Give the herbs to the noodle seller: press E beside the stall' } : { key: '2.herbs', goal: AT.herbs, caller: noodles, take: take('herbs'), cueText: 'Pick up the herbs on the far walk, where the blue bird hops: walk to the glint and press E' };
  if (n.beat === BEAT.LUNCH) {
    const id = n.holding === 'bowl' || n.holding === 'posy' ? n.holding : !n.given.bowl ? 'bowl' : 'posy';
    if (n.given[id]) return null;
    if (n.holding === id) return { key: `3.mat.${id}`, goal: MAT, caller: gran, cueText: id === 'bowl' ? 'Put the bowl of noodles on Gran\'s lunch mat, and press E there' : 'Put the flowers in the jar on Gran\'s lunch mat, and press E there' };
    return { key: `3.${id}`, goal: AT[id], caller: id === 'bowl' ? noodles : flowers, take: take(id), cueText: id === 'bowl' ? 'Pick up the bowl of noodles by the noodle seller: press E at the glint' : 'Pick up the posy by the flower seller: press E at the glint' };
  }
  return null; // (lunch is shared: she only sits)
}
