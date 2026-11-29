// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 32 (2026-11-29), an owl on the cottage ridge at night. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE OWL   at night (1 walk in 3, calm weather, any season) a round-bodied owl with two ear tufts and big pale eyes sits on the cottage ridge, breathes, and blinks every few seconds (a second cell: the eyes shut).
// Reduced motion: the owl sits with its eyes open. Lite and the bare rung: none of it.
// No Date and no random number: the night comes in as a 0..1 weight, the walk's seconds add to it, a hash of the room seed decides the rare one. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { walk } from './lighthousemath.js';
import { COTTAGE, PLATEAU_Y } from './lighthouseplan.js';

export const D32 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 3, blinkEvery: 6.5, blinkLen: 0.22, x: COTTAGE.x - 0.9, z: COTTAGE.z, y: PLATEAU_Y + 4.55 });
/** Whether a walk in room `seed` sees the owl. Pure. */
export const owlWalk = (seed) => walk(seed, 181, 137, D32.every);
/** Whether the owl's eyes are shut at walk second t (a short blink every few seconds). Pure. */
export const owlBlink = (t) => ((t % D32.blinkEvery) + D32.blinkEvery) % D32.blinkEvery < D32.blinkLen;

/** One frame of pass 32. `put` is the tide module's, `nt` the night 0..1. Returns the glow weight (none). */
export function drawDetail32({ put, t, nt, motion, lite, wx, seed, owl, frozen }) {
  if (lite) return 0; const calm = 1 - Math.min(1, (wx ? wx.storm : 0) * 2); const e = nt * calm;
  if (e < 0.3 || !(owl === 'now' || (!frozen && owlWalk(seed)))) return 0;
  const br = motion ? 1 + 0.03 * Math.sin(t * 1.6) : 1;
  put(0, D32.x, D32.y, D32.z, 1.4 * br * Math.min(1, e * 1.5), 0.82, 0.64, 0.46, motion && owlBlink(t) ? KIND.owlB : KIND.owl);
  return 0;
}
