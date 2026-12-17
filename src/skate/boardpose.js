// THE RIDING POSE (the skateboard, design 2026-12-10). Look only: it turns drawn parts on top of the pose animateCat just wrote (pose() and its fits reset every one of
// them next frame) and nothing reads them back. boardlive.js installs it on her cat as userData.rideDo while she rides, so the neck, cape and scars are fitted after it.
// The whole cat leans with the deck as a group (boardlive.js session.rideTilt); here the body leans a little further into the turn and the tail swings the other way.
//
//   stance   all four paws on the deck, front pair a little forward, back low, tail out behind, head up; ears slightly back at speed
//   lean     the same, in a carve
//   push     at low speed, now and then the back left paw reaches down and pushes off the ground
//   crouch, pop, tuck, land   the ollie's four shapes (the kickflip's and the spin's too), by the trick clock (board.trick, board.trickT, boardsim.js). A tail stop is a crouch.
//   wobble   a quick side-to-side balance before the soft step-off
//
// Reduced motion: the stance only (no push, no tuck, no lean, no wobble, a still tail); during a trick (`hold`) one held crouch. Cats with folds only: Hagrid stands on the board in his plain pose.
// Lengths are in the cat's own frame, whose y = 0 is the deck top (the group is scaled by the breed's size). No clock, no random number; one record-free pass a frame.
import * as THREE from 'three';
import { applyStride } from '../cat/stride.js';
import { PAW_HALF } from '../cat/torso.js';
import { DECK_TOP } from './boardmesh.js';

export const RIDE_POSE = Object.freeze({
  reach: Object.freeze({ frontZ: 0.29, hindZ: 0.25, x: 0.11 }), // m on the deck: no paw further out than this, however big the cat
  swing: Object.freeze([0.22, 0.22, -0.06, -0.06]), // rad, + forward: front left, front right, back left, back right
  drop: 0.035, speedDrop: 0.02, // how low the back is, and how much lower at full speed
  lean: 0.16, // rad the body rolls further than the deck at a full carve
  tailLean: 0.2, // rad per link, the tail to the outside
  tailX: -0.3, tailLift: -0.05, tailWave: 0.06,
  ears: 0.22, headUp: 0.08,
  push: Object.freeze({ every: 1.4, part: 0.55, from: 0.3, below: 0.55, out: 0.3, swing: 0.45, leg: 2, drop: 0.03 }), // seconds, share of a cycle, m/s, share of top speed
  wobbleRate: 28,
});

/** The trick clock's shapes: how far the back drops (m), the nose-up pitch (rad), how far the front and hind paws leave the deck (m), their bend (0..1), head tip (rad). */
const SHAPES = Object.freeze({
  crouch: Object.freeze({ drop: 0.1, pitch: -0.04, front: 0, hind: 0, bend: 0, head: -0.05 }),
  pop: Object.freeze({ drop: -0.01, pitch: 0.3, front: 0.1, hind: 0, bend: 0.5, head: 0.12 }),
  tuck: Object.freeze({ drop: 0.03, pitch: 0.04, front: 0.08, hind: 0.08, bend: 0.9, head: 0.04 }),
  land: Object.freeze({ drop: 0.09, pitch: -0.08, front: 0, hind: 0, bend: 0, head: -0.08 }),
});
const CLOCK = Object.freeze(/** @type {[number, keyof typeof SHAPES | null][]} */ ([[0, null], [0.12, 'crouch'], [0.28, 'pop'], [0.5, 'tuck'], [0.74, 'tuck'], [0.88, 'land'], [1, null]]));
const AIR_TRICKS = new Set(['ollie', 'kickflip', 'spin']);

/** @typedef {import('./boardsim.js').BoardState} Board */
/** @typedef {{ reducedMotion?: boolean, pushing?: boolean, hold?: boolean }} PoseOpts `pushing`: her stick is held forward (so a coast never pushes); `hold`: reduced motion's held trick */
/** @typedef {{ drop: number, pitch: number, front: number, hind: number, bend: number, head: number }} Shape */

const clamp01 = (/** @type {number} */ v) => (v > 0 ? Math.min(1, v) : 0);
const smooth = (/** @type {number} */ k) => k * k * (3 - 2 * k);

/** How far the push is on at time t, 0..1, and where along the stroke the paw is. */
function pushAt(/** @type {Board} */ b, /** @type {number} */ t, /** @type {boolean} */ pushing) {
  const P = RIDE_POSE.push;
  const u = (((t / P.every) % 1) + 1) % 1;
  if (!pushing || b.mode !== 'ride' || Math.abs(b.lean) > 0.2 || b.v < P.from || b.v > P.below * b.run * 1.6 || u >= P.part) return null;
  const q = u / P.part;
  return { w: smooth(clamp01(Math.min(q, 1 - q) / 0.3)), q };
}

/** @returns {'stance' | 'lean' | 'push' | 'crouch' | 'pop' | 'tuck' | 'land' | 'wobble'} */
export function ridePhase(/** @type {Board} */ board, /** @type {number} */ t, /** @type {PoseOpts} */ { reducedMotion = false, pushing = true } = {}) {
  if (reducedMotion) return 'stance';
  if (board.mode === 'wobble') return 'wobble';
  if (board.trick === 'tailstop') return 'crouch';
  if (board.trick && AIR_TRICKS.has(board.trick)) {
    const k = board.trickT ?? 0;
    return k < 0.2 ? 'crouch' : k < 0.4 ? 'pop' : k < 0.8 ? 'tuck' : 'land';
  }
  if (board.mode === 'air') return 'tuck';
  if (pushAt(board, t, pushing)) return 'push';
  return Math.abs(board.lean) > 0.12 ? 'lean' : 'stance';
}

/** The shape this frame: the stance, eased along the trick clock. @returns {Shape} */
function shapeOf(/** @type {Board} */ b, /** @type {string} */ phase, /** @type {number} */ speed) {
  const stance = { drop: RIDE_POSE.drop + RIDE_POSE.speedDrop * speed, pitch: 0, front: 0, hind: 0, bend: 0, head: 0 };
  if (phase === 'stance' || phase === 'lean' || phase === 'push' || phase === 'wobble') return stance;
  if (b.trick === 'tailstop') return { ...SHAPES.crouch, drop: 0.08, pitch: 0.08 };
  if (!b.trick) return SHAPES.tuck;
  const k = clamp01(b.trickT ?? 0);
  let i = 1;
  while (i < CLOCK.length - 1 && CLOCK[i][0] < k) i++;
  const [k0, a] = CLOCK[i - 1];
  const [k1, c] = CLOCK[i];
  const f = smooth(clamp01((k - k0) / (k1 - k0)));
  const from = a ? SHAPES[a] : stance;
  const to = c ? SHAPES[c] : stance;
  const out = { ...stance };
  for (const key of /** @type {(keyof Shape)[]} */ (Object.keys(out))) out[key] = from[key] + (to[key] - from[key]) * f;
  return out;
}

const _v = new THREE.Vector3();
/** The lowest point of a leg's paw and whatever it wears, in the cat's frame (every child but the limb itself, children[0]). */
export function pawLow(/** @type {THREE.Object3D} */ leg) {
  leg.updateMatrix();
  let low = Infinity;
  for (let i = 1; i < leg.children.length; i++) {
    const m = /** @type {THREE.Mesh} */ (leg.children[i]);
    const p = m.geometry?.attributes.position;
    if (!p || !m.visible) continue;
    m.updateMatrix();
    for (let j = 0; j < p.count; j++) low = Math.min(low, _v.fromBufferAttribute(p, j).applyMatrix4(m.matrix).applyMatrix4(leg.matrix).y);
  }
  return low;
}

/** Swing leg i to `swing` (and `out` sideways), bend it, and stretch it so the sole of its paw is at height `floor`, hips dropped by `drop`. */
function setLeg(/** @type {THREE.Object3D} */ leg, /** @type {{ x: number, z: number, swing: number, out: number, drop: number, floor: number, bend: number }} */ o) {
  const ud = leg.userData;
  applyStride(leg, o.bend);
  const hip = ud.hipY0 - o.drop;
  const drop = PAW_HALF * ud.paw.scale.y - ud.paw.position.y; // hip to sole, unscaled
  leg.rotation.set(o.swing, 0, o.out);
  leg.scale.set(1, Math.max(0.5, Math.min(1.5, (hip - o.floor) / (drop * Math.cos(o.swing) * Math.cos(o.out)))), 1);
  leg.position.set(o.x, hip, o.z);
  const low = pawLow(leg);
  if (Number.isFinite(low)) leg.position.y += o.floor - low;
}

function ridingLegs(/** @type {THREE.Object3D} */ cat, /** @type {Shape} */ shape, /** @type {ReturnType<typeof pushAt>} */ push, /** @type {number} */ drop) {
  const R = RIDE_POSE;
  const size = cat.scale.x || 1;
  const legs = /** @type {THREE.Object3D[]} */ (cat.userData.parts.legs);
  legs.forEach((leg, i) => {
    const ud = leg.userData;
    const front = i < 2;
    let swing = R.swing[i];
    const pawZ = Math.sign(ud.hipZ) * Math.min(Math.abs(ud.hipZ) + (front ? 0.03 : 0), (front ? R.reach.frontZ : R.reach.hindZ) / size);
    let x = Math.sign(ud.hipX) * Math.min(Math.abs(ud.hipX), R.reach.x / size);
    let z = pawZ + (ud.hipY0 - drop) * Math.sin(swing);
    let floor = front ? shape.front : shape.hind;
    let out = 0;
    if (push && i === R.push.leg) {
      const w = push.w;
      const across = Math.sqrt(w); // out past the deck's edge before it goes down
      x += (ud.hipX - x) * across;
      out = Math.sign(ud.hipX) * R.push.out * across;
      swing += (R.push.swing * (1 - 2 * push.q) - swing) * w; // the stroke: from ahead to behind
      z += (ud.hipZ - z) * w;
      floor = (-DECK_TOP / size) * w * w;
    }
    setLeg(leg, { x, z, swing, out, drop, floor, bend: shape.bend });
  });
}

/** The head, ears and tail over the shape. `lean` -1..1 (+ turning left), `speed` 0..1. */
function upperParts(/** @type {THREE.Object3D} */ cat, /** @type {Shape} */ shape, /** @type {number} */ lean, /** @type {number} */ speed, /** @type {number} */ t, /** @type {number} */ wobble) {
  const R = RIDE_POSE;
  const { body, head, tail, tailPivots, earL, earR } = cat.userData.parts;
  body.rotation.set(shape.pitch, 0, R.lean * lean + 0.1 * wobble); // + z leans to her left (-x), into a left turn
  head.position.y += shape.pitch * 0.2;
  head.position.x -= 0.04 * lean;
  head.rotation.x += R.headUp + shape.head;
  head.rotation.z -= 0.08 * wobble;
  earL.rotation.z = 0.22 + R.ears * speed;
  earR.rotation.z = -0.22 - R.ears * speed;
  tail.rotation.set(R.tailX + shape.pitch * 0.4, 0, 0);
  tail.position.y -= shape.pitch * 0.2;
  for (let i = 0; i < tailPivots.length; i++) {
    // a link's + rotation.y swings what follows to her right: the outside of a left turn
    const wave = R.tailWave * Math.sin(t * 2.2 - i * 0.7) + 0.25 * wobble;
    tailPivots[i].rotation.set(R.tailLift, R.tailLean * lean + wave, 0);
  }
}

/** The riding pose, after pose() and its fits. @param {THREE.Object3D} cat @param {Board} board @param {number} t @param {PoseOpts} [opts] */
export function applyBoardPose(cat, board, t, opts = {}) {
  const parts = cat.userData.parts;
  if (!parts?.legs?.[0]?.userData.folds || !(parts.tailPivots?.length >= 5)) return; // Hagrid
  const reduced = !!opts.reducedMotion;
  const phase = ridePhase(board, t, opts);
  const speed = clamp01(board.v / (board.run * 1.6));
  const shape = reduced && opts.hold ? SHAPES.crouch : shapeOf(board, phase, speed);
  const push = phase === 'push' ? pushAt(board, t, opts.pushing ?? true) : null;
  const drop = shape.drop + (push ? RIDE_POSE.push.drop * push.w : 0);
  const lean = reduced ? 0 : board.lean;
  const wobble = phase === 'wobble' ? Math.sin(board.t * RIDE_POSE.wobbleRate) : 0;
  // everything but the legs comes down with the back (every one is written afresh next frame: animator.js fitLongLegs)
  if (cat.userData.base?.legLift) for (const child of cat.children) if (!parts.legs.includes(child) && child.userData.liftY !== undefined) child.position.y -= drop;
  ridingLegs(cat, shape, push, drop);
  upperParts(cat, shape, lean, speed, reduced ? 0 : t, wobble); // t drives only the tail's wave: held still with Reduced motion
}
