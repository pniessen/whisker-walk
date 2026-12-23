// What Mochi's open step wants of her, for the cue marks (?cues=1; placestory/cuestory.js): she comes to her at the gate, and the find she trots ahead to.
/** @typedef {{ x: number, z: number }} Pt */
/** @param {{ position: Pt } | null} k her kitten @param {string} mode @param {boolean} greeted @param {Pt | null} gate @param {Pt | null} look @param {{ n: number, at: Pt } | null} [ask] the Hush show to do next (half-steps so far, the prey) @returns {import('../cuestory.js').Cue | null} */
export function mochiCue(k, mode, greeted, gate, look, ask = null) {
  if (!k) return null;
  if (ask && mode === 'follow') return { key: `hush${ask.n}`, cueText: 'Creep up softly on the little creature Mochi is watching', take: [ask.at], beat: false }; // a Twinkle on the next prey, until that show is made
  const caller = { x: k.position.x, z: k.position.z };
  if (mode === 'gate' && !greeted && gate) return { key: 'gate', cueText: 'Go and greet Mochi, waiting at the gate', goal: gate, caller };
  return mode === 'look' && look ? { key: 'look', cueText: 'Follow Mochi to what she found', goal: look, caller, take: [look] } : null;
}
