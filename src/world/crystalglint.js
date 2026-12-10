// THE CRYSTAL CAVE: THE GLINTS' TWINKLE (CRY-1). The glints on the secondary shards (two crossed diamonds in the additive decor mesh) swell and flash on their own phase.
// Brightness only: never the glint's size or shape, so ?cues=1's round fleck stays a round fleck and the cue star is never imitated. No new mesh, draw, material or
// attribute: a glint's phase rides in the aMove slots every decor vertex already has (kind 0, y = phase, z = amplitude), and the one shader patch in crystaldecorparts.js
// calls GLINT_GLSL. Pure: no clock (the cave's own time is handed in), no random number (a phase is the glint's number in the golden-ratio sequence).
export const GLINT = Object.freeze({
  swell: 0.35, // Hz: the slow swell
  flash: 0.17, // Hz: the brief sharp peak, about every six seconds
  flashSharp: 24, // the higher, the briefer the peak
  base: 0.56, // lowest brightness, as a share of the built one (never below 0.55)
  swellGain: 0.43, // the swell is squared: glints spend most of their time dimmer and swell up to the built brightness
  flashGain: 0.25, // so the top is 1.24 (never above 1.25)
});

/** Phase of the n-th glint (0..1): neighbours in the list land far apart, and no two repeat. */
export const glintPhase = (/** @type {number} */ n) => (0.13 + n * 0.6180339887) % 1;

/** Brightness factor (1 = the built brightness) of a glint with this phase at the cave's time t. amp 0 (reduced motion, low tier) gives exactly 1. */
export function glintPulse(/** @type {number} */ phase, /** @type {number} */ t, amp = 1) {
  const s0 = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t * GLINT.swell + phase)); const sw = s0 * s0;
  const pk = Math.max(0, Math.sin(2 * Math.PI * (t * GLINT.flash + phase * 3))) ** GLINT.flashSharp;
  return 1 + amp * (GLINT.base + GLINT.swellGain * sw + GLINT.flashGain * pk - 1);
}

// The same function for the vertex shader (it reads the cave's uT).
export const GLINT_GLSL = /* glsl */`float glintPulse(float ph,float amp){float sw=.5+.5*sin(6.2831853*(uT*${GLINT.swell}+ph));sw*=sw;float pk=pow(max(0.,sin(6.2831853*(uT*${GLINT.flash}+ph*3.))),${GLINT.flashSharp}.);return 1.+amp*(${GLINT.base}+${GLINT.swellGain}*sw+${GLINT.flashGain}*pk-1.);}\n`;
