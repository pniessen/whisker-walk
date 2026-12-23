// What Button's New House wants of her, for the cue marks (?cues=1; placestory/cuestory.js; docs/superpowers/specs/2026-12-08-cue-language-design.md): the goal is where she goes next and Button is who calls.
// The shared marks only (the camera's look at the goal, a Twinkle on each shell, Call rings, the Pillar and the paw trail through the help ladder), the same as the Hollow's. No arrows in the world.
import { BEAT, SHELLS, BUTTON_STAND } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, holding: boolean, brought: number, lying: { id: string, x: number, z: number }[], trying: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function tidepoolcoveCue(n) {
  const caller = { x: BUTTON_STAND.x, z: BUTTON_STAND.z };
  if (n.beat === BEAT.MEET) return { key: '1.peek', goal: caller, caller, cueText: 'Button’s rock pool' };
  if (n.beat === BEAT.SHELLS) {
    if (n.holding || !n.lying.length) return { key: `2.show.${n.brought}`, goal: caller, caller, n: n.brought, paused: n.trying, cueText: 'Carry the shell to Button, waiting by his pool, and press E' };
    return { key: `2.shells.${n.brought}`, goal: n.lying[0], caller, take: n.lying, n: n.brought, cueText: `Walk to a shell on the dry sand and press E to pick it up (${n.brought} of ${SHELLS} shown to Button)` };
  }
  return null; // (the fitting and the end: she only watches)
}
