// The ?flow=1 fight's tell on the other cat's body, over its clue pose (flowfightui.js): a body-length stretch and a
// tail lash, bold enough to read on a phone. It runs after the pose each frame (animator.js setFightTell); the pose
// puts every bone back first, so nothing piles up. Reduced motion holds the stretch still, tail swept to one side.
const BUILD = 0.5;                       // s the shape takes to build
const STRETCH = Object.freeze({ pounce: 0.34, swipe: 0.08, charge: 0.24 }); // share of the torso's length, per move
const REACH = 0.3;                       // m of a torso: how far head, legs and tail root move for a stretch of 1
const LASH = Object.freeze({ pounce: 11, swipe: 8, charge: 6 });             // rad/s of the tail
const LASH_ROOT = 0.75, LASH_LINK = 0.32, HELD_SWEEP = 0.6;                  // rad

/** @typedef {{ position: { x: number, y: number, z: number }, rotation: { x: number, y: number, z: number }, scale: { x: number, y: number, z: number } }} Part */
/** @param {{ userData: { parts?: { body: Part, head: Part, tail: Part, tailPivots: Part[], legs: Part[], underside?: Part | null } } }} cat
 *  @param {string} move @param {number} t seconds of the clue @param {boolean} reducedMotion */
export function bendTell(cat, move, t, reducedMotion) {
  const parts = cat.userData?.parts;
  if (!parts || !Object.hasOwn(STRETCH, move)) return;
  const u = reducedMotion ? 1 : Math.max(0, Math.min(1, t / BUILD || 0));
  const k = u * u * (3 - 2 * u);
  const s = STRETCH[/** @type {keyof typeof STRETCH} */ (move)] * k;
  const d = s * REACH; // the cat's front is -z, its tail +z
  parts.body.scale.z *= 1 + s;
  if (parts.underside) parts.underside.scale.z *= 1 + s;
  parts.head.position.z -= d;
  parts.legs.forEach((leg, i) => { leg.position.z += i < 2 ? -d : d; });
  parts.tail.position.z += d;
  const beat = LASH[/** @type {keyof typeof LASH} */ (move)] * t;
  parts.tail.rotation.y += reducedMotion ? HELD_SWEEP : LASH_ROOT * k * Math.sin(beat);
  if (!reducedMotion) parts.tailPivots.forEach((p, i) => { p.rotation.y += LASH_LINK * k * Math.sin(beat - 0.7 * (i + 1)); });
}
