/** @import { Underside } from '../types/catmodel.js' */ import * as THREE from 'three';
import { TORSO, SIT, SIT_TAIL, NAP_TAIL, BOW, NAP, GROOM } from './torso.js';
import { layTail } from './taillay.js'; import { shakeJoint } from './shakewave.js';
import { restHead } from './restlook.js';
import { walkTrot } from './gait.js';
import { groomMotion } from './groomcycle.js';

// The state poses of pose() (animator.js), each lifted whole from it: a pose writes the parts of one state and the
// generic gait below it in pose() carries on or not exactly as before. Pure move, nothing changed (the long-function plan).
const GAIT_PHASE = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5]; // 4-beat: FL, FR, BL, BR
/** @typedef {{ cat: THREE.Object3D, state: string, t: number, moveSpeed: number, reducedMotion: boolean, amount: number, body: THREE.Object3D, head: THREE.Object3D, tail: THREE.Object3D, tailPivots: THREE.Object3D[], legs: THREE.Object3D[], earL: THREE.Object3D, earR: THREE.Object3D, underside: Underside | undefined, base: { bodyY: number, hipY: number }, bsx: number, bsy: number, bsz: number, hx: number, hy: number, hz: number, walking: boolean, bt: number, c: number, folds: boolean, trot: number, sinkChest: (body: THREE.Object3D, underside: Underside, sitting: boolean) => void }} PoseCtx */
// v20 "Ruffled Fur" — the 'cross' pose.
//
// Derived from 'scared' below (raised tail, flattened ears) because a scared
// cat and a cross cat share most of their anatomy, then inverted everywhere
// the READING differs: a scared cat shrinks and wants to leave, a cross cat
// makes itself bigger and holds its ground. Every difference below is one of
// those inversions.
//
// The rig is the constraint. Strays are built { simple: true }, which skips
// whiskers entirely, and the model has no mouth, no eyelids, no puffed-tail
// scale and no arched-back joint — so posture is the whole vocabulary here,
// and nothing below adds to the rig.
export const CROSS = {
  // Torso turned side-on while the head keeps facing you. This is THE angry-
  // cat silhouette, and it is nearly free: `head` and `legs` are parented to
  // the cat group rather than to `body`, so yawing the torso alone presents
  // the flank without twisting the face away or skewing the stance. ~13deg;
  // far enough to change the outline, short of dislocating the shoulders.
  bodyYaw: 0.22,
  // Up, not down. 'scared' drops the body 0.06; this lifts it a little and
  // bunches the torso taller/shorter (never longer) so the cat reads as
  // gathered and puffed rather than flattened. The rig has no fur, so the
  // torso itself has to do the puffing.
  bodyLift: 0.02,
  bodyScale: [1.05, 1.06, 0.96],
  // Braced: front paws planted forward, hind legs set back — the stance of
  // an animal that intends to stay where it is. Overwritten by the gait when
  // the cat is actually walking, which is correct; a cross cat that walks
  // still walks.
  legSplay: 0.16,
  // Pinned harder than 'scared' (0.6). Flat ears are the one unambiguous
  // signal this rig can make, and it is the cheapest thing a player reads at
  // a distance the name tag is not yet legible from.
  earPin: 0.78,
  // Higher and STRAIGHT, where 'scared' raises the tail to -1.35 and then
  // curls the segments round the body (pivot y 0.35, "tucked"). Leaving the
  // chain at zero yaw makes it a rigid, upright bottlebrush instead.
  tailRotX: -1.5,
  // The lash. The idle tail chain already sways at 2.6 rad/s; a cross tail
  // whips more than twice as fast and nearly twice as wide, which is the one
  // piece of MOTION in the pose and the part that catches the eye first.
  lashFreq: 6.2,
  lashScale: 1.9,
};

// Fight actions (2026-11-01 fight moves and scars): the six action states.
// Each writes only parts the base reset below resets (body/head position,
// rotation and scale, leg rotation and scale, tail, tail pivots, ears) and
// never a leg position. Pitch, roll and lift are the GROUP's (fightactions.js
// placeFrame); these only shape the cat inside it.
//
// Front legs swung past fitLongLegs' 1.0 rad limit are left at their length
// (a swing that crossed the limit would pop the leg's length), so the swats
// and the tuck stay above it.
export const ARCH = {
  // The Halloween-cat arch: side-on like 'cross' but more, taller and more
  // bunched, head low, tail straight up. Falls through to the lash.
  bodyYaw: 0.34, bodyLift: 0.05, bodyScale: [1.06, 1.14, 0.92],
  headDrop: 0.03, headTip: 0.2, earPin: 0.85, tailRotX: -1.65,
};
export const REAR_UP = {
  // Up on the hind legs (the group is pitched ~0.9 nose-up by the caller):
  // the head tips back down so the face still looks at the other cat, the
  // tail goes up so the pitch does not swing it into the ground, and the
  // front paws box in turn.
  swat: 1.4, swatAmp: 0.32, swatFreq: 9, headTip: 0.7, tailRotX: -1.5, earPin: 0.9,
};
const FLINCH = {
  // Leaning back, face turned away, ears flat, the tail drooped and quivering.
  bodyDrop: 0.05, bodyBack: 0.05, bodyTip: -0.08, head: [0, -0.04, 0.07], headRot: [-0.1, 0.35, 0.1],
  frontLegs: -0.2, hindLegs: 0.1, earPin: 0.95, tailRotX: 0.35, quiverFreq: 14, quiver: 0.12,
};
const PINNED = {
  // Flattened under the other cat: lower and flatter than a nap, head down, ears flat.
  bodyDrop: 0.1, bodyScale: [1.12, 0.72, 1.0], legs: 0.3, head: [0, -0.22, -0.04], headTip: 0.2,
  earPin: 0.95, tailRotX: -0.05,
};
const PINNING = {
  // Crouched on the other cat's back, front paws reaching forward and down.
  // The hind legs keep their length (a shortened leg pulls its paw up off
  // the back it is standing on); the body sinks between them instead.
  bodyDrop: 0.12, bodyScale: [1.05, 0.9, 1.05], frontLegs: 0.5, head: [0, -0.1, -0.04],
  headTip: 0.35, earPin: 0.85, tailRotX: -0.9,
};
const ROLL = {
  // A ball of fur: legs tucked (front back under the chest, hind forward
  // under the belly), body rounded, head down, tail wrapped.
  tuck: 1.25, bodyScale: [1.05, 1.05, 0.9], head: [0, -0.1, 0.04], headTip: 0.4, earPin: 0.9, tailWrap: 0.5,
};


export const LAND_HEAD = Object.freeze({ dy: -0.075, dz: -0.02, tip: -0.1 });

// The ordinary walk gait's legs, shared by the walk below and the shake (a cat shaking as it walks still walks).
// Returns the stride frequency. Each leg keeps its phase and amplitude for its bend (limbs.js strideLegs).
/** @param {THREE.Object3D[]} legs @param {number} t @param {number} moveSpeed */ export function walkGait(legs, t, moveSpeed, freqK = 1, ampK = 1, ampMax = 0.6) {
  const freq = (4.5 + moveSpeed * 1.4) * freqK;
  const amp = Math.min(ampMax, (0.25 + moveSpeed * 0.09) * ampK);
  for (let i = 0; i < 4; i++) {
    const ud = legs[i].userData;
    legs[i].rotation.x = Math.sin(ud.gait = t * freq + GAIT_PHASE[i]) * (ud.gaitAmp = amp);
  }
  return freq;
}

// polish-catlooks Task 6 (2026-11-02): the stalk's tail leaves the rump
// cleanly. The stalk drops the body 10 cm, but the tail hangs on the cat, not
// the body, so its root ball stayed where it stood: a round bulb 18-22 cm over
// the rump's end in the side view (folds.test.js 'the stalk reads as one
// body'). Stalking, the root rides the body (bob included), TAIL_DY above
// the torso's centre and TAIL_DZ forward of its built place: the root ball
// sunk into the rump and the tail streaming out of its back, low behind the
// creeping cat. TAIL_DY 0.02 leaves the root at most -0.3 cm over the rump's
// line (0.04 stood 1.7 cm over its end).
export const STALK_TAIL = Object.freeze({ DY: 0.02, DZ: -0.03 });

const PADDLE_PHASE = [0, Math.PI, Math.PI, 0]; // swimming (sketch A): the legs paddle in diagonal pairs

// The lying tails: a plumed cat's own (model.js base.sitTail / napTail,
// torso.js SIT_TAIL_PLUME / NAP_TAIL_PLUME), else today's.
export const sitTail = (/** @type {THREE.Object3D} */ cat) => cat.userData.base?.sitTail ?? SIT_TAIL;
export const napTail = (/** @type {THREE.Object3D} */ cat) => cat.userData.base?.napTail ?? NAP_TAIL;

export const TAIL_HOOK_SIDE = -1; // the cat's left (-x)


// Swimming and wading (Task 5). Each writes its parts and returns before the
// generic gait. waterlook.js sinks the whole group so the water hides the
// rest; these only shape what shows above it.
/** @param {PoseCtx} p */ export function poseWade(p) {
  const { t, moveSpeed, reducedMotion, body, head, tail, tailPivots, legs, hy, walking, bt } = p;
  // Sketch C: belly-deep, high careful steps — a slower, higher stride.
  if (walking) {
    const freq = walkGait(legs, t, moveSpeed, 0.7, 1.5, 0.75);
    if (!reducedMotion) {
      body.position.y += Math.abs(Math.sin(t * freq)) * 0.028;
      body.rotation.z = Math.sin(t * freq * 0.5) * 0.03;
    }
  }
  head.position.y = hy + 0.03;
  head.rotation.x = -0.08;
  tail.rotation.x = -1.0; // held up out of the water
  const sway = walking ? 0.1 + moveSpeed * 0.03 : 0.16;
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y += Math.sin(bt * 2.6 - i * 0.65) * sway;
  return;
}

/** @param {PoseCtx} p */ export function poseSwim(p) {
  const { t, body, head, tail, tailPivots, legs, hx, hy, hz, walking, bt } = p;
  // Sketch A: shoulders under, head and back up, the tail floating flat.
  body.rotation.x = -0.12;
  head.position.set(hx, hy + 0.06, hz - 0.04);
  head.rotation.x = -0.3;
  const f = walking ? 5.5 : 3;
  const a = walking ? 0.7 : 0.35;
  for (let i = 0; i < 4; i++) legs[i].rotation.x = Math.sin(t * f + PADDLE_PHASE[i]) * a;
  tail.rotation.x = -0.08;
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y = Math.sin(bt * 1.8 - i * 0.5) * 0.12;
  return;
}

/** @param {PoseCtx} p */ export function poseShake(p) {
  const { cat, t, moveSpeed, amount, body, head, tail, tailPivots, legs, earL, earR, bsx, bsy, bsz, walking, trot } = p;
  // Sketch D. The body wobble is a roll of the whole group (waterlook.js),
  // so back-slot items, the name tag and the bubble go with it.
  if (walking && trot >= 0) { walkGait(legs, t, moveSpeed); walkTrot(cat, t, moveSpeed, trot); } else if (walking) walkGait(legs, t, moveSpeed); // as she walks (gait.js)
  if (cat.userData.breed === 'hagrid') {
    // A chicken fluffs its feathers instead.
    const fluff = 1 + 0.12 * amount * (0.5 + 0.5 * Math.sin(t * 18));
    body.scale.set(bsx * fluff, bsy * fluff, bsz);
    head.rotation.x = 0.1 * amount;
    return;
  }
  const sp = cat.userData.shakeP, flop = Math.abs(shakeJoint('ear', t, amount, sp)) * 1.3; head.rotation.z = 0 - shakeJoint('head', t, amount, sp); // head first, tail last (shakewave.js)
  earL.rotation.z = 0.22 + flop;
  earR.rotation.z = -0.22 - flop;
  body.rotation.z += shakeJoint('body', t, amount, sp);
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y = shakeJoint('tail', t, amount, sp, i);
  return;
}

/** @param {PoseCtx} p */ export function poseNap(p) {
  const { cat, body, head, tail, tailPivots, legs, underside, base, bsx, bsy, bsz, hx, hy, hz, bt, c, folds } = p;
  if (folds) {
    // The loaf (torso.js NAP, cat realism B11): low on the ground, the back
    // high and round, the haunches out at the sides.
    body.position.y = base.bodyY - NAP.drop;
    body.scale.set(bsx * NAP.scale[0], bsy * NAP.scale[1], bsz * NAP.scale[2]);
    body.rotation.x = NAP.pitch;
    for (let i = 2; i < 4; i++) legs[i].position.x += Math.sign(legs[i].userData.hipX) * NAP.hindOut;
  } else {
    body.position.y = base.bodyY - 0.1;
    body.scale.set(bsx * 1.12, bsy * 0.73, bsz * 0.89);
  }
  if (folds) {
    head.position.set(hx + NAP.head[0], hy + NAP.head[1], hz + NAP.head[2]);
    head.rotation.set(NAP.rot[0], NAP.rot[1], NAP.rot[2]);
  } else {
    head.position.set(hx + 0.08, hy - 0.24, hz + 0.14);
    head.rotation.set(0.55, 0.5, 0);
  }
  if (!folds) for (const leg of legs) leg.scale.y = 0.25;
  if (folds && underside) {
    // The chest lies low behind the tucked head (torso.js NAP.chest): at its
    // standing size it stood up between the head and the shoulders as a
    // lump. The underside's own scale and place, so nothing is uploaded.
    underside.scale.set(NAP.chest.scale[0], NAP.chest.scale[1], NAP.chest.scale[2]);
    underside.userData.drop = NAP.chest.drop;
    underside.userData.aside = NAP.chest.aside;
    underside.userData.neckUp = NAP.chest.drop; // the neck line keeps the chest's undropped height (neckMove)
  }
  if (folds) {
    // polish-pose Task 1: the tail lies flush on the ground and curls round
    // the left haunch, toward the nose (the head above turns it to the
    // cat's left), torso.js NAP_TAIL. Every pivot is written outright, so
    // the nap no longer takes the resting curl (TAIL_CURL_BY_STATE drops
    // it): bending each link up would lift the chain off the ground. The
    // root rides the posed body (animateCat). The tip link sways slowly.
    const NT = napTail(cat);
    tail.rotation.set(NT.rotX, 0, 0);
    layTail(tail, tailPivots, NT, TAIL_HOOK_SIDE); // its links NT.stretch long, to reach the nose (taillay.js)
    tailPivots[tailPivots.length - 1].rotation.y += Math.sin(bt * 0.9) * NT.sway; // the tip sways
  } else {
    // Hagrid (ruling P1): his fan rides his body (rideTail) and keeps this.
    tail.rotation.set(-0.12 + c, 0, 0);
    for (const p of tailPivots) p.rotation.y = 0.55; // wrap around the body
  }
  body.scale.y += Math.sin(bt * 1.4) * 0.015; // slow sleepy breathing
  return;
}

/** @param {PoseCtx} p */ export function poseStretch(p) {
  const { cat, body, head, tail, legs, base, hx, hy, hz, c, folds } = p;
  if (folds) {
    // The play bow (torso.js BOW, cat realism A7): rump up on standing hind
    // legs, the torso pitched nose-down about the hind hips until the front
    // hips are BOW.shoulder over the ground, the forearms along the ground
    // (limbs.js FOLDS.bow, already applied above), the head low over the paws.
    const frontZ = legs[0].userData.hipZ, hindZ = legs[2].userData.hipZ, span = hindZ - frontZ;
    const p = Math.min(BOW.maxPitch, Math.asin(Math.min(1, (base.hipY - BOW.shoulder) / span)));
    const cp = Math.cos(p), sp = Math.sin(p);
    // the hind hip's place in the torso (from its centre) stays where it stands
    const hy0 = base.hipY - base.bodyY;
    body.rotation.x = -p;
    body.position.y = base.hipY - (hy0 * cp + hindZ * sp);
    body.position.z = hindZ - (-hy0 * sp + hindZ * cp);
    const shoulderY = base.hipY - span * sp, shoulderZ = hindZ - span * cp;
    legs[0].position.z = shoulderZ;
    legs[1].position.z = shoulderZ;
    head.position.set(hx, shoulderY + BOW.head[0], shoulderZ + BOW.head[1]);
    head.rotation.x = BOW.headTip;
    tail.rotation.x = -1.15 + c; // c = 0: a straight tail
    return;
  }
  // Hagrid: front down, butt up
  body.rotation.x = 0.35;
  body.position.y = base.bodyY + 0.04;
  head.position.set(hx, hy - 0.24, hz - 0.06);
  head.rotation.x = 0.25;
  legs[0].rotation.x = 0.9;
  legs[1].rotation.x = 0.9;
  legs[2].scale.y = 1.1;
  legs[3].scale.y = 1.1;
  tail.rotation.x = -1.15 + c; // c = 0: a straight tail
  return;
}

/** @param {PoseCtx} p */ export function poseGroom(p) {
  const { t, head, tail, tailPivots, legs, body, earL, earR, hx, hy, hz, bt, c, folds, reducedMotion } = p;
  if (folds) {
    // The raised paw is the front right leg's own fold (limbs.js FOLDS.lick,
    // applied above); the head comes down to it (torso.js GROOM).
    head.rotation.set(GROOM.rot[0], GROOM.rot[1], GROOM.rot[2]);
    if (reducedMotion) {
      head.position.set(hx, hy + GROOM.head[0] + Math.sin(t * 7) * GROOM.lick, hz + GROOM.head[1]);
    } else {
      const motion = groomMotion(bt);
      head.position.set(hx, hy + GROOM.head[0] + motion.headBob, hz + GROOM.head[1]);
      body.position.x = motion.bodyLean * -0.015; // lean toward the raised right paw (negative x)
      earL.rotation.x += motion.earDrop; // far ear tilts back during wipe
    }
  } else {
    head.rotation.set(0.5, 0.65, 0.1);
    head.position.y = hy - 0.06 + Math.sin(t * 7) * 0.02; // little licks
    legs[1].rotation.x = -1.15; // raised front paw
  }
  tail.rotation.x = -0.35 + c;
  for (const p of tailPivots) p.rotation.y = Math.sin(bt * 1.6) * 0.12;
  return;
}

/** @param {PoseCtx} p */ export function poseSit(p) {
  const { cat, state, body, head, tail, tailPivots, legs, underside, base, bsx, hx, hy, hz, bt, c, folds, sinkChest } = p;
  // upright sit
  if (folds) {
    // polish-sit (2026-11-02): the Warrior Cats sit (torso.js SIT). The
    // torso pitches nose-UP, lowered and moved forward so the rump rests on
    // the ground and the shoulders stand high over the forelegs. Cats only
    // (ruling R1): Hagrid, without folds, keeps his sit below line for line.
    body.rotation.x = SIT.pitch;
    body.position.y = base.bodyY - 0.02 + SIT.bodyDY;
    body.position.z = SIT.bodyZ;
  } else {
    body.rotation.x = -0.5;
    body.position.y = base.bodyY - 0.02;
    legs[2].scale.y = 0.45;
    legs[3].scale.y = 0.45;
    legs[2].rotation.x = -0.5;
    legs[3].rotation.x = -0.5;
  }
  if (underside) {
    // polish-catlooks (2026-11-02): no snowman. The chest is flattened (its
    // centre held by keepChestUnderHead) and the forelegs stand as columns
    // from inside the chest (torso.js SIT). Cats only: Hagrid has no
    // underside, and his legs are a chicken's. Digit's torso is 0.8 as wide
    // (STYLE.body) on the same hips, so all four hips come in by that share,
    // as the stalk's do: at full width its front hips stood out of the side
    // of its narrow chest, and its tucked thigh lay 2 mm under a hind scar
    // (1 on every other cat, which is left as it was).
    underside.scale.z = SIT.chestDepth;
    underside.userData.drop = SIT.chestDrop;
    if (!underside.userData.sunk && folds) sinkChest(body, underside, true); // sitting down (SIT.chestSink, chestFlat)
    const k = bsx / TORSO.SCALE[0];
    if (k !== 1) for (const leg of legs) leg.position.x = leg.userData.hipX * k;
    if (folds) for (let i = 2; i < 4; i++) legs[i].position.x += Math.sign(legs[i].userData.hipX) * SIT.hindOut; // the haunches stand out of the sides (SIT.hindOut)
    for (let i = 0; i < 2; i++) {
      const leg = legs[i];
      leg.position.z = leg.userData.hipZ + SIT.foreZ;
      leg.rotation.x = SIT.foreTilt;
    }
  }
  if (folds) head.position.set(hx, hy + SIT.headDY, hz + SIT.headDZ);
  else head.position.set(hx, hy + 0.06, hz + 0.1);
  head.rotation.x = state === 'perch' ? 0.05 : -0.18;
  if (folds) {
    // polish-sit Task 2: the tail lies round the paws (torso.js SIT_TAIL).
    // Every pivot is written outright, so the sit's resting curl
    // (TAIL_CURL_BY_STATE, c) is dropped here: bending each link up would
    // lift the chain off the ground it lies on. The root rides the posed
    // body (animateCat, after the pose fit). Only the tip link flicks.
    const ST = sitTail(cat);
    tail.rotation.set(ST.rotX, 0, 0);
    for (let i = 0; i < tailPivots.length; i++) {
      tailPivots[i].rotation.set(ST.pivotX[i], TAIL_HOOK_SIDE * ST.pivotY[i], 0);
    }
    tailPivots[tailPivots.length - 1].rotation.y += Math.sin(bt * 2.2) * ST.flick; // the tip flicks
    return;
  }
  tail.rotation.set(-0.1 + c, 0, 0);
  for (const p of tailPivots) p.rotation.y = 0.5; // tail curled round the front
  tailPivots[0].rotation.y = 0.2 + Math.sin(bt * 2.2) * 0.15; // tip flicks
  return;
}

/** @param {PoseCtx} p */ export function poseSniff(p) {
  const { cat, t, reducedMotion, head, hx, hy, hz } = p;
  const rl = cat.userData.restKind ? restHead(cat.userData.restKind, cat.userData.restT ?? t, reducedMotion) : null; // at water or food: the lap or the nibble (cat/restlook.js)
  head.position.set(hx, hy - 0.18 + (rl ? rl.dy : 0), hz - 0.06 + (rl ? rl.dz : 0));
  head.rotation.set(rl ? 0.6 + rl.rx : 0.6 + Math.sin(t * 10) * 0.04, 0, rl ? rl.rz : 0); // snuffling
}

/** @param {PoseCtx} p */ export function poseStalk(p) {
  const { cat, body, head, tail, legs, base, bsx, hx, hy, hz, folds } = p;
  body.position.y = base.bodyY - 0.1;
  head.position.set(hx, hy - 0.16, hz - 0.08);
  head.rotation.x = 0.15;
  if (!folds) for (const leg of legs) leg.scale.y = 0.7;
  else {
    // polish-catlooks Task 6 (2026-11-02): Digit's torso is 0.8 as wide
    // (STYLE.body) on the same hips as every cat, so its crouched upper legs
    // stood 2-3 cm out of its sides however slim the fold (limbs.js
    // FOLDS.crouch): stalking, each hip comes in by the torso's width share,
    // the paws with it. 1 on every other cat, which is left as it was.
    const k = bsx / TORSO.SCALE[0];
    if (k !== 1) for (const leg of legs) leg.position.x = leg.userData.hipX * k;
    // (The y half is set in animateCat, after fitLongLegs has placed the body.)
    tail.position.z = tail.userData.rootZ + STALK_TAIL.DZ;
  }
}

/** @param {PoseCtx} p */ export function posePounce(p) {
  const { body, tail, legs, base, bsx, bsy, bsz, c } = p;
  body.scale.set(bsx * 0.94, bsy * 0.83, bsz * 1.15); // stretched mid-leap
  body.position.y = base.bodyY + 0.02;
  legs[0].rotation.x = 0.8;
  legs[1].rotation.x = 0.8;
  legs[2].rotation.x = -0.8;
  legs[3].rotation.x = -0.8;
  tail.rotation.x = -0.2 + c; // c = 0: a straight tail
  return;
}

/** @param {PoseCtx} p */ export function poseScared(p) {
  const { body, tail, tailPivots, earL, earR, base } = p;
  body.position.y = base.bodyY - 0.06;
  tail.rotation.set(-1.35, 0, 0);
  for (const p of tailPivots) p.rotation.y = 0.35; // tucked
  earL.rotation.z = 0.6;
  earR.rotation.z = -0.6;
}

/** @param {PoseCtx} p */ export function poseCross(p) {
  const { cat, body, head, tail, tailPivots, legs, earL, earR, base, bsx, bsy, bsz, hx, hy, hz } = p;
  // Falls through to the walk gait and the tail chain below, exactly as
  // 'scared' does — a cross cat still has to be able to wander off.
  body.position.y = base.bodyY + CROSS.bodyLift;
  body.scale.set(bsx * CROSS.bodyScale[0], bsy * CROSS.bodyScale[1], bsz * CROSS.bodyScale[2]);
  body.rotation.y = CROSS.bodyYaw;
  // Chin drawn back over the shoulders and tipped down: staring you out,
  // not craning towards you.
  head.position.set(hx, hy + 0.02, hz + 0.05);
  head.rotation.x = 0.12;
  legs[0].rotation.x = CROSS.legSplay;
  legs[1].rotation.x = CROSS.legSplay;
  legs[2].rotation.x = -CROSS.legSplay;
  legs[3].rotation.x = -CROSS.legSplay;
  tail.rotation.set(CROSS.tailRotX, 0, 0);
  // tailPivots are deliberately left at the reset zero — no tuck.
  earL.rotation.z = CROSS.earPin;
  earR.rotation.z = -CROSS.earPin;
}

// Clan Life Part 2: the fight's clues and answers. Both hold still (no gait,
// no breathing, no twitch) so the clue reads the same for its whole window.
/** @param {PoseCtx} p */ export function poseSwipe(p) {
  const { body, head, tail, legs, earL, earR, hx, hy, hz } = p;
  // The front-left paw swung forward and up, the torso leaning back a
  // little, the head up and the ears pinned. 1.2 rad is past fitLongLegs'
  // swing limit, so the raised leg keeps its length and only the ground cap
  // touches it.
  legs[0].rotation.x = -1.2;
  legs[2].rotation.x = 0.12;
  legs[3].rotation.x = 0.12;
  body.rotation.x = -0.12;
  head.position.set(hx, hy + 0.05, hz + 0.02);
  head.rotation.x = -0.15;
  tail.rotation.set(CROSS.tailRotX, 0, 0);
  earL.rotation.z = CROSS.earPin;
  earR.rotation.z = -CROSS.earPin;
  return;
}

/** @param {PoseCtx} p */ export function poseBackUp(p) {
  const { body, head, tail, legs, earL, earR, base, hx, hy, hz } = p;
  // Weight back: the torso moved back and lowered at the rear (nose-up
  // tilt), front legs braced out in front, the head low and level. The
  // clear "about to charge" look. Legs are only swung, never shortened, so
  // fitLongLegs re-fits their soles to the ground and no crouch is implied.
  body.position.y = base.bodyY - 0.04;
  body.position.z = 0.08;
  body.rotation.x = -0.1;
  legs[0].rotation.x = -0.35;
  legs[1].rotation.x = -0.35;
  legs[2].rotation.x = 0.25;
  legs[3].rotation.x = 0.25;
  head.position.set(hx, hy - 0.08, hz + 0.04);
  head.rotation.x = 0;
  tail.rotation.set(-0.35, 0, 0);
  earL.rotation.z = CROSS.earPin;
  earR.rotation.z = -CROSS.earPin;
  return;
}

/** @param {PoseCtx} p */ export function poseRearUp(p) {
  const { t, head, tail, legs, earL, earR } = p;
  const sw = Math.sin(t * REAR_UP.swatFreq) * REAR_UP.swatAmp;
  legs[0].rotation.x = REAR_UP.swat + sw;
  legs[1].rotation.x = REAR_UP.swat - sw;
  head.rotation.x = REAR_UP.headTip;
  tail.rotation.set(REAR_UP.tailRotX, 0, 0);
  earL.rotation.z = REAR_UP.earPin;
  earR.rotation.z = -REAR_UP.earPin;
  return;
}

/** @param {PoseCtx} p */ export function poseFlinch(p) {
  const { t, reducedMotion, body, head, tail, tailPivots, legs, earL, earR, base, hx, hy, hz } = p;
  body.position.y = base.bodyY - FLINCH.bodyDrop;
  body.position.z = FLINCH.bodyBack;
  body.rotation.x = FLINCH.bodyTip;
  head.position.set(hx + FLINCH.head[0], hy + FLINCH.head[1], hz + FLINCH.head[2]);
  head.rotation.set(FLINCH.headRot[0], FLINCH.headRot[1], FLINCH.headRot[2]);
  legs[0].rotation.x = FLINCH.frontLegs;
  legs[1].rotation.x = FLINCH.frontLegs;
  legs[2].rotation.x = FLINCH.hindLegs;
  legs[3].rotation.x = FLINCH.hindLegs;
  tail.rotation.set(FLINCH.tailRotX, 0, 0);
  if (!reducedMotion) {
    for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y = Math.sin(t * FLINCH.quiverFreq - i * 0.6) * FLINCH.quiver;
  }
  earL.rotation.z = FLINCH.earPin;
  earR.rotation.z = -FLINCH.earPin;
  return;
}

/** @param {PoseCtx} p */ export function posePinned(p) {
  const { body, head, tail, legs, earL, earR, base, bsx, bsy, bsz, hx, hy, hz, folds } = p;
  body.position.y = base.bodyY - PINNED.bodyDrop;
  body.scale.set(bsx * PINNED.bodyScale[0], bsy * PINNED.bodyScale[1], bsz * PINNED.bodyScale[2]);
  if (!folds) for (const leg of legs) leg.scale.y = PINNED.legs;
  head.position.set(hx + PINNED.head[0], hy + PINNED.head[1], hz + PINNED.head[2]);
  head.rotation.x = PINNED.headTip;
  tail.rotation.set(PINNED.tailRotX, 0, 0);
  earL.rotation.z = PINNED.earPin;
  earR.rotation.z = -PINNED.earPin;
  return;
}

/** @param {PoseCtx} p */ export function posePinning(p) {
  const { body, head, tail, legs, earL, earR, base, bsx, bsy, bsz, hx, hy, hz } = p;
  body.position.y = base.bodyY - PINNING.bodyDrop;
  body.scale.set(bsx * PINNING.bodyScale[0], bsy * PINNING.bodyScale[1], bsz * PINNING.bodyScale[2]);
  legs[0].rotation.x = PINNING.frontLegs;
  legs[1].rotation.x = PINNING.frontLegs;
  head.position.set(hx + PINNING.head[0], hy + PINNING.head[1], hz + PINNING.head[2]);
  head.rotation.x = PINNING.headTip;
  tail.rotation.set(PINNING.tailRotX, 0, 0);
  earL.rotation.z = PINNING.earPin;
  earR.rotation.z = -PINNING.earPin;
  return;
}

/** @param {PoseCtx} p */ export function poseRoll(p) {
  const { body, head, tailPivots, legs, earL, earR, bsx, bsy, bsz, hx, hy, hz, folds } = p;
  body.scale.set(bsx * ROLL.bodyScale[0], bsy * ROLL.bodyScale[1], bsz * ROLL.bodyScale[2]);
  if (!folds) {
    legs[0].rotation.x = -ROLL.tuck;
    legs[1].rotation.x = -ROLL.tuck;
    legs[2].rotation.x = ROLL.tuck;
    legs[3].rotation.x = ROLL.tuck;
  }
  head.position.set(hx + ROLL.head[0], hy + ROLL.head[1], hz + ROLL.head[2]);
  head.rotation.x = ROLL.headTip;
  for (const p of tailPivots) p.rotation.y = ROLL.tailWrap;
  earL.rotation.z = ROLL.earPin;
  earR.rotation.z = -ROLL.earPin;
  return;
}

/** @param {PoseCtx} p */ export function poseArch(p) {
  const { body, head, tail, earL, earR, base, bsx, bsy, bsz, hx, hy, hz } = p;
  // Falls through to the tail chain below, lashing like 'cross'.
  body.position.y = base.bodyY + ARCH.bodyLift;
  body.scale.set(bsx * ARCH.bodyScale[0], bsy * ARCH.bodyScale[1], bsz * ARCH.bodyScale[2]);
  body.rotation.y = ARCH.bodyYaw;
  head.position.set(hx, hy - ARCH.headDrop, hz);
  head.rotation.x = ARCH.headTip;
  earL.rotation.z = ARCH.earPin;
  earR.rotation.z = -ARCH.earPin;
}

/** @param {PoseCtx} p */ export function poseLand(p) {
  const { cat, body, head, base, bsx, bsy, bsz, hx, hy, hz, folds } = p;
  // landing squash: wide and low for a beat
  body.scale.set(bsx * 1.14, bsy * 0.78, bsz * 1.05);
  body.position.y = base.bodyY - 0.05;
  // Cat realism A7 (2026-11-15): the head comes down with the squashed
  // shoulders (LAND_HEAD). It stayed where the standing cat holds it, so for
  // that beat it floated 6-8 cm clear of the body on a stretched neck.
  // Cats only: Hagrid's neck is built for his still head (hen.js).
  if (folds) {
    head.position.set(hx, hy + LAND_HEAD.dy, hz + LAND_HEAD.dz);
    head.rotation.x = LAND_HEAD.tip;
  }
  return;
}
export const LATE_POSES = /** @type {Record<string, (p: PoseCtx) => void>} */ ({}); // poses a lazy stage adds (Aurora Ice Bay: belly, cat/bellypose.js); none until it loads

/** The state poses, in order (pose() builds P only for a state that gets here: follow never does). True when the state's pose is the whole pose (pose() returns); false falls through to the walk gait and the tail chain. @param {PoseCtx} P */
export function poseState(P) {
  const { state } = P;
  if (state === 'wade') { poseWade(P); return true; }
  if (state === 'swim') { poseSwim(P); return true; }
  if (state === 'shake') { poseShake(P); return true; }
  if (state === 'nap') { poseNap(P); return true; }
  if (state === 'stretch') { poseStretch(P); return true; }
  if (state === 'groom') { poseGroom(P); return true; }
  if (state === 'requestPet' || state === 'perch') { poseSit(P); return true; }
  if (state === 'sniff') { poseSniff(P); }
  if (state === 'stalk') { poseStalk(P); }
  if (state === 'pounce') { posePounce(P); return true; }
  if (state === 'scared') { poseScared(P); }
  if (state === 'cross') { poseCross(P); }
  if (state === 'swipe') { poseSwipe(P); return true; }
  if (state === 'backUp') { poseBackUp(P); return true; }
  if (state === 'rearUp') { poseRearUp(P); return true; }
  if (state === 'flinch') { poseFlinch(P); return true; }
  if (state === 'pinned') { posePinned(P); return true; }
  if (state === 'pinning') { posePinning(P); return true; }
  if (state === 'roll') { poseRoll(P); return true; }
  if (state === 'arch') { poseArch(P); }
  if (state === 'land') { poseLand(P); return true; }
  if (LATE_POSES[state]) { LATE_POSES[state](P); return true; }
  return false;
}
