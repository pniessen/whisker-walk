// A place story's first steps come first: a gate's or a border post's "Head to ...?" stays quiet while she is still near
// where the walk began (the Souk's spawn is 1.4 m from its own gate), and once she has walked away it is never held again.
const START_HOLD_M = 6; // m
/** @type {WeakMap<object, { x: number, z: number, off: boolean }>} */
const walkStart = new WeakMap();

/** @param {object} s the walk's session @param {{ x: number, z: number }} p the cat @returns {boolean} true while the prompt is held back */
export function holdAtStart(s, p) {
  let w = walkStart.get(s);
  if (!w) walkStart.set(s, w = { x: p.x, z: p.z, off: false });
  if (!w.off && Math.hypot(p.x - w.x, p.z - w.z) > START_HOLD_M) w.off = true;
  return !w.off;
}
