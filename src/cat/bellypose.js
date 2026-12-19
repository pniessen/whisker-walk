// THE BELLY SLIDE POSE (Aurora Ice Bay slice 2; docs/superpowers/specs/2026-12-08-aurora-bay-design.md section 2). The state 'belly': she lies flat on the ice with the forelegs stretched
// ahead, the hind legs trailing, the chin low and the tail streaming behind. It is the jump's extended shape (cat/jumppose.js) laid flat with the chest down. Look only: the ride
// (world/auroraslidelive.js) carries her, and nothing that bumps people reads her body then. Cats with folds only (posestates.js); a build without this file stands her up.
// Two numbers come in on the cat's userData, written by the ride each frame: `bellyU` (0 .. 1, the dive: 0 standing, 1 flat; unset means flat) and `bellyLean` (-1 .. 1, the
// bend she leans into: right is +). Reduced motion holds the glide frame still (no lean roll, no tail stream). Loaded with the Aurora stage, never at start-up. Allocates nothing.
// Signs as jumppose.js: a leg's swing + is forward, body pitch + lifts the nose, a tail pivot's + tips it down.

/** The glide frame, and how much of it each part has by the dive's progress (the dive is the same shape from standing). */
export const BELLY = Object.freeze({
  drop: 0.27, // how far the body sinks (m)
  squash: Object.freeze([1.1, 0.8, 1.04]), // body scale x, y, z: wide and flat
  pitch: 0.06, // a little nose-up, so the chin skims
  foreSwing: 1.25, hindSwing: -1.15, // legs stretched ahead and trailing
  hindOut: 0.035, // the hind legs splay out a little so they do not lie under the body
  headDY: -0.1, headDZ: -0.05, headTip: 0.14,
  roll: 0.3, // body roll into a bend (rad at full lean)
  tailX: 0.55, // the tail trails flat behind
  stream: 0.16, // the tail's slow wave (rad), not in reduced motion
  ears: 0.35, // ears laid back by the wind
});

/** The dive's own ease: a quick drop, then settling flat. @param {number} u */
export const diveEase = (u) => { const k = u < 0 ? 0 : u > 1 ? 1 : u; return k * k * (3 - 2 * k); };

/** @param {import('./posestates.js').PoseCtx} p */
export function poseBelly(p) {
  const { cat, t, body, head, tail, tailPivots, legs, earL, earR, base, bsx, bsy, bsz, hx, hy, hz, c, reducedMotion, folds } = p;
  if (!folds) return; // Hagrid keeps his own pose (the dispatcher already took the state, so he simply stands on the ice)
  const ud = cat.userData;
  const k = diveEase(typeof ud.bellyU === 'number' ? ud.bellyU : 1);
  const lean = reducedMotion ? 0 : Math.max(-1, Math.min(1, Number.isFinite(ud.bellyLean) ? ud.bellyLean : 0));
  body.position.y = base.bodyY - BELLY.drop * k;
  body.scale.set(bsx * (1 + (BELLY.squash[0] - 1) * k), bsy * (1 + (BELLY.squash[1] - 1) * k), bsz * (1 + (BELLY.squash[2] - 1) * k));
  body.rotation.x = BELLY.pitch * k;
  body.rotation.z = lean * BELLY.roll * k;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i];
    leg.position.y -= BELLY.drop * k * 0.95; // the hips go down with the body, so the paws lie on the ice
    leg.rotation.x = (i < 2 ? BELLY.foreSwing : BELLY.hindSwing) * k;
    if (i >= 2) leg.position.x += Math.sign(leg.userData.hipX ?? 0) * BELLY.hindOut * k;
  }
  head.position.set(hx, hy + BELLY.headDY * k, hz + BELLY.headDZ * k);
  head.rotation.x = BELLY.headTip * k;
  earL.rotation.z = 0.22 + BELLY.ears * k;
  earR.rotation.z = -0.22 - BELLY.ears * k;
  tail.rotation.x = BELLY.tailX * k + c * (1 - k);
  const wave = reducedMotion ? 0 : BELLY.stream * k;
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y = wave * Math.sin(t * 5 - i * 0.7);
}
