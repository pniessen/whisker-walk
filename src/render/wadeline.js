// The wade line, drawn. A cat without Sea Legs stops where the shallows end (world/water.js shallowExcess), so the water
// shows it: a clear step to the deeper colour and a pale line, `wade` metres in from the real shore.
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const LINE_M = 0.2; // the pale line's half width
const LINE_STRENGTH = 0.5; // how strongly it tints toward foam

/**
 * @param {number} t the ramp's depth fraction (0 at the rim, 1 deep) @param {number} d metres in from the shore @param {number} wade the wadeable band (0: none)
 * @returns {{ t: number, line: number }} the new depth fraction and the line's foam strength
 */
export function wadeLine(t, d, wade) {
  if (!(wade > 0) || d === Infinity) return { t, line: 0 };
  return { t: Math.min(1, t * 0.8 + 0.2 * smooth(wade - 0.12, wade + 0.12, d)), line: (1 - smooth(0, LINE_M, Math.abs(d - wade))) * LINE_STRENGTH };
}
