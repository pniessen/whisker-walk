// What the Cenote story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Miel is who calls. No arrows in the world: the shared marks only.
import { BEAT, POST, CORD_AT, HOOK_AT, HANDLE_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const AT = /** @type {Record<string, { x: number, z: number }>} */ ({ cord: CORD_AT, hook: HOOK_AT, handle: HANDLE_AT });
const TEXT = /** @type {Record<string, string>} */ ({ cord: 'The blue door down the lane, where the dog sleeps', hook: 'The low garden wall, at its far end', handle: 'The pool at the foot of the lane: wade in a little way' });

/**
 * @param {{ beat: number, miel: { x: number, z: number }, holding: string | null, lying: string | null, at: { x: number, z: number } | null }} n what the story is doing now: the thing lying out and where
 * @returns {Cue | null}
 */
export function cenoteCue(n) {
  const caller = { x: n.miel.x, z: n.miel.z };
  if (n.beat === BEAT.MEET) return { key: '1.miel', goal: caller, caller, cueText: 'Miel, by the bell post in the plaza' };
  if (n.beat === BEAT.TOLD) return null; // (the bell rings: she only watches)
  const name = n.beat === BEAT.CORD ? 'cord' : n.beat === BEAT.HOOK ? 'hook' : 'handle';
  if (n.holding) return { key: `${n.beat}.post`, goal: POST, caller, cueText: 'The bell post, at the top of the lane' };
  const where = n.at ?? AT[name];
  return { key: `${n.beat}.${name}`, goal: where, caller, take: n.lying ? [{ x: where.x, z: where.z, id: n.lying }] : null, cueText: TEXT[name] };
}
