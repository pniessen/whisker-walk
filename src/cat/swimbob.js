// THE SWIMMER'S HEAD BOB (cat motion round 2): once a stroke the head rises and tips nose up on the pull, and dips and
// tips nose down on the recovery. Pure numbers and no imports, so any swim pose can share it (npm run cycles).

export const SWIM_BOB = Object.freeze({
  height: 0.016, // m up and down
  pitch: 0.09, // rad, + nose up
  peak: 0.18, // the stroke phase of the top (the front left paw in the middle of its pull)
  size: Object.freeze([0.85, 1.15]), // each cat's own share of it, from her seed
  soft: 0.4, // reduced motion
});

const _bob = { height: 0, pitch: 0 };
/**
 * The bob at phase u (strokes; only the fraction counts), at k of full size. Shared result.
 * @param {number} u
 */
export function bobAt(u, k = 1) {
  const x = k * Math.cos(2 * Math.PI * (u - Math.floor(u) - SWIM_BOB.peak));
  _bob.height = SWIM_BOB.height * x;
  _bob.pitch = SWIM_BOB.pitch * x;
  return _bob;
}

/** A cat's own size of bob for a seeded number r (0..1), so two cats afloat together do not bob in unison. @param {number} r */
export const bobSize = (r) => SWIM_BOB.size[0] + (SWIM_BOB.size[1] - SWIM_BOB.size[0]) * r;
