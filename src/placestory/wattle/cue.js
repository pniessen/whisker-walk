// What the Wattle Creek story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Dusty is who calls. No arrows in the world: the shared marks only.
import { BEAT, POOL_AT, THREAD_ROUTE } from './beats.js';
const THREAD_END = Object.freeze({ x: THREAD_ROUTE[THREAD_ROUTE.length - 1].x, z: THREAD_ROUTE[THREAD_ROUTE.length - 1].z }); // where the thread ends, by the billabong
const THREAD_BENDS = Object.freeze(THREAD_ROUTE.slice(1, -1).map((p) => Object.freeze({ x: p.x, z: p.z }))); // the creek's bends, in order: the pin walks her down them

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, dusty: { x: number, z: number }, front: number }} n what the story is doing now (where Dusty stands, how far the water has run)
 * @returns {Cue | null}
 */
export function wattleCue(n) {
  const caller = { x: n.dusty.x, z: n.dusty.z };
  if (n.beat === BEAT.EAR) return { key: '1.ear', goal: caller, caller, cueText: 'Dusty, on the creek bank' };
  if (n.beat === BEAT.FOLLOW) return { key: '2.follow', goal: caller, caller, cueText: 'Dusty, walking up the dry creek toward Leaning Rock' };
  if (n.beat === BEAT.SEEP) return { key: '3.seep', goal: { x: POOL_AT.x, z: POOL_AT.z }, caller: { x: POOL_AT.x, z: POOL_AT.z }, cueText: 'The rock pool at the foot of Leaning Rock' };
  if (n.beat === BEAT.RUN) return { key: '4.run', goal: THREAD_END, via: THREAD_BENDS, caller, cueText: 'Walk with the silver thread down the creek to the billabong: it runs on as you walk, and waits when you stop' }; // (play-test 16: a pin on the moving front ran away from her; the creek's own bends stand still)
  if (n.beat === BEAT.DRINK) return { key: '5.drink', goal: caller, caller, cueText: 'Dusty, drinking in the billabong' };
  return null; // (the creek runs: she only watches)
}
