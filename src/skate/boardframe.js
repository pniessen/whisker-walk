// How a ridden board and its rider are drawn at one moment of the ride (boardsim.js's state): shared by her own cat (boardlive.js) and cat two (boardsecond.js).
// Reduced motion: no hop, flip, tail press or lean, and no turning in the air (she faces the new way when she lands).
export const TAIL_PITCH = 0.14; // rad the nose lifts at the middle of a tail stop
const FLIP_DIP = 0.12; // m the board drops away under her paws while it turns over
export const LEAN_ROLL = 0.14; // rad the deck rolls at a full carve

/** @typedef {import('./boardsim.js').BoardState} Board */

export const drawnHeading = (/** @type {Board} */ s, /** @type {boolean} */ reducedMotion) => (reducedMotion && s.mode === 'air' && s.from ? s.from.heading : s.heading);

/** `deck`: the board's roll; `pitch`: the tail stop's press; `lift`: how far off the deck's own height she is. */
export function rideFrame(/** @type {Board} */ s, /** @type {boolean} */ reducedMotion) {
  const wobble = s.mode === 'wobble' && !reducedMotion ? 0.22 * Math.sin(s.t * 28) : 0;
  const deck = wobble || (reducedMotion ? 0 : -LEAN_ROLL * s.lean);
  const pitch = !reducedMotion && s.trick === 'tailstop' ? TAIL_PITCH * Math.sin(Math.PI * s.trickT) : 0;
  const lift = reducedMotion ? 0 : s.hop + 0.25 * Math.sin(pitch); // the deck's middle, over the back wheels
  return { deck, pitch, lift, heading: drawnHeading(s, reducedMotion) };
}

/** The board under the rider, as it is drawn: leaning, flipping, popped up. `floor`: the ground under it. */
export function layRidden(/** @type {ReturnType<typeof import('./boardmesh.js').createBoardMesh>} */ mesh, /** @type {Board} */ s, /** @type {number} */ floor, /** @type {boolean} */ reducedMotion) {
  const f = rideFrame(s, reducedMotion);
  const flipping = !reducedMotion && s.trick === 'kickflip';
  const lift = reducedMotion ? 0 : Math.max(0, s.hop - (flipping ? FLIP_DIP * Math.sin(Math.PI * s.trickT) : 0)); // under her paws while it turns
  mesh.lay(s.x, floor + lift, s.z, f.heading, f.deck, flipping ? 2 * Math.PI * s.trickT : 0, f.pitch);
}

/** Her stick, turned into the board's own frame. */
export function boardInput(/** @type {{ inputActive?: boolean, inputDirection(): { x: number, z: number } }} */ player, /** @type {number} */ heading) {
  if (!player.inputActive) return /** @type {import('./boardsim.js').BoardInput} */ ({});
  const d = player.inputDirection();
  return /** @type {import('./boardsim.js').BoardInput} */ ({ fwd: d.x * Math.sin(heading) + d.z * Math.cos(heading), side: d.x * -Math.cos(heading) + d.z * Math.sin(heading) });
}
