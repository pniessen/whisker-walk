// GROOMING CYCLE (cat motion round 11, build 1; look only). A realistic grooming rhythm:
// quick licks, a pause, paw wipes over the ear and face (body leans, ear flattens), longer lick,
// head shake, 6-8 second cycle, seeded per cat so two cats are never in step. Only the parts
// the groom pose already moves: head bobbing, paw folding, body lean, one ear drop. No new mesh,
// reduced motion keeps the old slow sine.

export const GROOM_CYCLE = Object.freeze({
  period: 7, // s: target cycle period (6-8 s range)
  licks: 1.5, // s: quick licks phase
  pause: 0.5, // s: brief pause
  wipe: 2.0, // s: paw wipe over ear and face
  longLick: 1.0, // s: longer lick
  shake: 1.0, // s: head shake
  // lick bob (m)
  quickBob: 0.04,
  longBob: 0.06,
  // body lean (share of lean toward the paw during wipe, 0..1)
  bodyLean: 0.08,
  // ear drop (rad, the far ear flattens during wipe)
  earDrop: 0.3,
});

// Smooth easing function (Hermite)
/** @type {(x: number) => number} */
const smooth = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

/**
 * Returns the grooming cycle phase at time t (normalized 0..1).
 * @param {number} t time in seconds (absolute)
 * @returns {number} phase 0..1 within the cycle
 */
export function groomPhase(t) {
  return (t % GROOM_CYCLE.period) / GROOM_CYCLE.period;
}

/**
 * Builds the grooming motion values for this frame.
 * Returns { headBob, bodyLean, earDrop, phaseName } for use in poseGroom.
 * @param {number} t time in seconds (absolute)
 * @returns {{ headBob: number, bodyLean: number, earDrop: number }}
 */
export function groomMotion(t) {
  const phase = groomPhase(t);
  const c = GROOM_CYCLE;
  const p = phase * c.period;

  let headBob = 0;
  let bodyLean = 0;
  let earDrop = 0;

  // Quick licks: rapid head bobs
  if (p < c.licks) {
    const q = p / c.licks;
    const freq = 5; // 5 quick licks in this phase
    const bob = Math.sin(q * freq * Math.PI) * Math.sin(2 * Math.PI * q);
    headBob = bob * c.quickBob;
  }
  // Pause: head still
  else if (p < c.licks + c.pause) {
    headBob = 0;
  }
  // Paw wipe: larger motion, body leans, ear flattens
  else if (p < c.licks + c.pause + c.wipe) {
    const q = (p - c.licks - c.pause) / c.wipe;
    // Two wipe strokes
    const wipeStrokes = Math.sin(q * Math.PI * 2) * smooth(q);
    headBob = wipeStrokes * c.longBob * 0.5;
    // Body leans in with an ease
    bodyLean = smooth(q) * c.bodyLean;
    // Far ear drops during the wipe
    earDrop = smooth(q) * c.earDrop;
  }
  // Longer lick
  else if (p < c.licks + c.pause + c.wipe + c.longLick) {
    const q = (p - c.licks - c.pause - c.wipe) / c.longLick;
    headBob = Math.sin(q * Math.PI) * c.longBob;
  }
  // Head shake
  else if (p < c.licks + c.pause + c.wipe + c.longLick + c.shake) {
    const q = (p - c.licks - c.pause - c.wipe - c.longLick) / c.shake;
    headBob = Math.sin(q * Math.PI * 3) * smooth(q) * c.quickBob * 0.5;
  }
  // Rest: return to 0 over remainder
  else {
    const restDur = c.period - (c.licks + c.pause + c.wipe + c.longLick + c.shake);
    if (restDur > 0) {
      const q = (p - (c.licks + c.pause + c.wipe + c.longLick + c.shake)) / restDur;
      headBob = (1 - smooth(q)) * 0;
      bodyLean = (1 - smooth(q)) * 0;
      earDrop = (1 - smooth(q)) * 0;
    }
  }

  return { headBob, bodyLean, earDrop };
}
