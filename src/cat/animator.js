/** @import { Underside, RigNode, ClothFit } from '../types/catmodel.js' */ import * as THREE from 'three';
import { TORSO, HEAD, PAW_HALF, SIT, SIT_TAIL, NAP_TAIL, LEGS, REF_RIG, BOW, NAP, GROOM, NECK, SEAM, CHEST_BLEND, blendIntoTorso, weldedNormals, seamNormals } from './torso.js';
import { fitScars } from './scarmesh.js'; import { turnCat, turnLegs } from './turn.js'; // how a cat turns (look only)
import { HOOD, slideHoodTo } from './backitems.js';
import { layCapeTie } from './cape.js';
import { layNeck } from './neck.js'; import { restHead } from './restlook.js';
import { FOLDS, FOLD_BY_STATE, FOLD_LEG, applyFold } from './limbs.js';
import { strideLegs } from './stride.js';
import { layTail, resetTail } from './taillay.js'; import { shakeJoint } from './shakewave.js';
import { isHenFightState, poseHen, syncHenRig } from './henfight.js';
import { trotShare, walkTrot, gaitBob, settleLegs } from './gait.js'; import { wadePose, WADE } from './wadepose.js'; import { creepPose } from './stalkcreep.js';

const GAIT_PHASE = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5]; // 4-beat: FL, FR, BL, BR
const CAT_BASE = { bodyY: TORSO.CENTRE_Y, bodyScale: [...TORSO.SCALE], headPos: [...HEAD.POS], tailRotX: -0.6 };

// R3: the tail's resting curl (base.tailCurl per link) by state. Standing, walking, grooming and sniffing get the
// full curl; sitting a fifth, so the tail lies round the cat. Every other state (cross, scared, pounce, stretch) keeps
// today's straight chain; the stalk writes its own (STALK_CARRIAGE). A rig without tailCurl (Hagrid) gets no curl in
// any state. The nap took a fifth too until polish-pose Task 1: its pivots are now written outright (torso.js NAP_TAIL).
const TAIL_CURL_BY_STATE = { follow: 1, sniff: 1, groom: 1, land: 1, perch: 0.2, requestPet: 0.2 };

// Polish 1a, Task 5 (2026-11-02): the walking carriage. From the walk camera,
// behind the cat, the resting curl (link 0 level, straight back at the camera,
// the rest curling up) read as a lump with a horn on it. Walking, a cat holds
// its tail up in a soft S: these are the five pivots' bends (rotation.x; - is
// up) that, on the root's own 0.28 tilt, raise link 0 to ~0.77 rad, stand the
// middle at ~1.09 and curl the tip back to ~0.34. Well up, because the walk
// camera looks down ~25 degrees from behind and a tail leaning back toward it
// is seen end-on, a stub; no higher, because the tip then tops out exactly
// where the curl's did, under the ears (the gates' flap openings clear every
// cat walking by 1 cm, pushthrough.test.js). They replace the curl in a
// walking 'follow', eased in with speed (full at TAIL_S_SPEED), so a cat that
// stops lets its tail settle back to the curl.
// polish-catlooks (2026-11-02), Task 7: links 0 and 1 sit 0.1 and 0.07 rad lower (was -1.05, -0.32), to pay for the
// tip's forward curl (TAIL_HOOK_X): the walking tail's top stays under the old one (test/cattail.test.js).
const TAIL_S = [-0.95, -0.25, 0.0, 0.35, 0.40];
const TAIL_S_SPEED = 1.2;
// polish-catlooks (2026-11-02), Task 7: the question mark. Seen from straight
// behind (the walk camera, ~90% of the time) a tail that only bends in its own
// vertical plane is foreshortened into an upright stub. Walking, it now hooks
// over to one side: TAIL_HOOK is each pivot's rotation.y (rad), eased in with
// the same weight w as TAIL_S. The side is fixed for every cat (determinism;
// it reads the same for both kids): the cat's own LEFT. The cat faces -z and
// the tail runs back along +z, so a pivot's +rotation.y swings the links after
// it toward +x, the cat's right (measured: +0.5 on pivot 3 moves the tip
// +0.11 m in x); its left is -x, so TAIL_HOOK_SIDE is -1.
//
// It has to read as one relaxed curve, not a broken tail. The ruling's
// [0, 0, 0.15, 0.55, 0.65] (and a first tuning, [0, 0, 0.3, 0.4, 0.45]) bent
// hard at one joint into a horizontal stick. So: a small, even turn over the
// last three links; the sway on those links damped (TAIL_SWAY_DAMP) so that
// hook plus sway never turns one joint more than ~0.25 rad at any phase; and
// the tip's back-curl eased a little forward (TAIL_HOOK_X, added to TAIL_S)
// so the hooked links curve over rather than jut toward the camera. Links 0
// and 1 stay unturned: turning them swept the whole tail over the left of the
// back and hid a left back scar from the walk camera (scarmesh.test.js). The
// root keeps its full sway, so the whole hook still swings gently. Not on
// Hagrid (no curl), not stopped (w 0), not in other states.
const TAIL_HOOK = [0, 0, 0.2, 0.22, 0.22];
const TAIL_HOOK_SIDE = -1; // the cat's left (-x)
const TAIL_HOOK_X = [0, 0, -0.05, -0.15, -0.2];
const TAIL_SWAY_DAMP = [0, 0.2, 0.6, 0.8, 0.8];

// Polish 1a, Task 5 brought a worn collar onto the neck in the stalk (the
// head dropped low and forward of the chest, and a head-locked collar's front
// stuck out under the chin as a black rod with the tag dangling in the air);
// the fix wave (polish-5) did the same for the sniff and the pinned pose.
// Accessories polish Task 4: the collar and the neck pieces now ride the neck
// in EVERY pose (fitNeck), so a head that lifts, turns or tucks (the walk, the
// sit, the nap, the groom) never swings them forward under the jaw. At rest
// the carry is the identity: the standing cat wears them exactly as built.
//
// Two poses fold the cat so the chest-to-head line stops being a neck. The
// nap squashes the torso until the chest centre sits level with the head and
// just in front of it (the line swings ~55° back and sideways): turned with
// it, the streamers, tie and charms stuck straight out forward, and carried
// at the head's own drop the streamers went 9 cm into the ground. So in the
// nap they take a little of the neck's turn (0.15; 0.10 since the smaller head) about a point a third of
// the way from the chest to the head (NECK_FIT: `turn` the share of the turn
// taken; `anchor` -1 at the chest, 0 at the neck's midpoint, 1 at the head;
// any other pose takes the neck's own move, { turn: 1, anchor: 0 }). Measured
// on every preset with each neck item and the full kit at t 0.4/1.3/2.2:
// clear of the ground (0.2 mm at the least; the head-locked items went 9 mm
// in), behind the nose and below the mouth. In the swim, which sinks the
// shoulders and holds the head up out of the water, they are worn on the head
// as built (HEAD_NECKWEAR): carried on the neck, Digit's tag collar dipped
// under the waterline; on the head it stays up with it.
// 2026-11-15 (cat realism A7): the stretch left HEAD_NECKWEAR. Its old pose
// dropped the head below a raised chest (~118°), where a carried ring flipped
// onto the back of the head; the play bow holds the head forward of and over
// the lowered chest, a neck again, so the collar and the neck pieces ride it
// as in any other pose (the longest, the streamer scarf on Digit, ends 5 mm
// in the ground; every other piece on every cat is clear of it).
// 2026-11-15 (cat realism B3, head 8% smaller): the nap's share of the turn
// 0.15 -> 0.10. The smaller head's nose sits 1-2 mm further back, and at 0.15
// the bell's front edge came out just ahead of it.
// 2026-11-15 (cat realism, the nap's head down on the paws, torso.js NAP):
// anchor -0.35 -> -0.6. The head now lies 8 cm lower, and carried a third of
// the way to it the streamers went 1.5 cm into the ground; nearer the chest
// every piece is clear of it again (1.4 cm at the least), the ring lying
// between the shoulders and the back of the head.
// 2026-11-16 (cat realism B11): the stretch carries them from nearer the head
// (anchor 0.5). At the neck's midpoint the longest piece, the streamer scarf
// on Digit, ended 5 mm in the ground under the bowed chest; now every piece
// on every cat is clear of it (1 mm at the least).
export const NECK_FIT = { nap: { turn: 0.10, anchor: -0.6 }, stretch: { turn: 1, anchor: 0.5 } };
const NECK_FIT_DEFAULT = { turn: 1, anchor: 0 };
const HEAD_NECKWEAR = new Set(['swim']);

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
const CROSS = {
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
const ARCH = {
  // The Halloween-cat arch: side-on like 'cross' but more, taller and more
  // bunched, head low, tail straight up. Falls through to the lash.
  bodyYaw: 0.34, bodyLift: 0.05, bodyScale: [1.06, 1.14, 0.92],
  headDrop: 0.03, headTip: 0.2, earPin: 0.85, tailRotX: -1.65,
};
const REAR_UP = {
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

// Poses are expressed as deltas/ratios from the model's declared base pose
// (cat.userData.base) so differently proportioned avatars — like Hagrid the
// chicken — animate without being squashed into cat proportions.
// reducedMotion (settings.reducedMotion): only the player's own cat call
// site (main.js) ever passes this — it skips the vertical body-bob + slight
// roll below, which is what actually feeds into the camera (camera.position
// follows avatar.position every frame), leaving the leg gait itself intact.
// amount (0..1) scales the 'shake' only (the swimming shake's envelope);
// every other state ignores it. jump (0..1): how far through the pounce's air or the landing (cat/jumppose.js).
/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed */ export function animateCat(cat, state, t, moveSpeed, reducedMotion = false, amount = 1, jump = /** @type {number | undefined} */ (undefined)) {
  pose(cat, state, t, moveSpeed, reducedMotion, amount, jump); stretchEase?.(cat, state, idleClock(cat, t), reducedMotion); turnCat(cat, state, t, moveSpeed, reducedMotion); // bent as its heading turns (cat/turn.js)
  strideLegs(cat.userData.parts.legs); landGive?.(cat, state, reducedMotion); // a walking leg bends as it swings forward (round 4); a landing's legs give
  // Hagrid's fight wings (henfight.js): shown in a hen state, put away otherwise.
  if (cat.userData.breed === 'hagrid') syncHenRig(cat, state);
  // Hagrid's comb (R11) is his ears: every ear write above is damped about the
  // rest (±0.22) by base.combGive, so a twitch is a small wobble and the
  // cross/fight ear-pin never splits the crest. At rest it is exactly ±0.22.
  const give = cat.userData.base?.combGive;
  if (give !== undefined) {
    const { earL, earR } = cat.userData.parts;
    earL.rotation.z = 0.22 + (earL.rotation.z - 0.22) * give;
    earR.rotation.z = -0.22 + (earR.rotation.z + 0.22) * give;
  }
  if (cat.userData.base?.tailAnchor) rideTail(cat);
  const { underside } = cat.userData.parts;
  if (underside) keepChestUnderHead(cat.userData.parts.body, underside);
  const base = cat.userData.base;
  const sitting = (state === 'requestPet' || state === 'perch') && cat.userData.parts.legs[0].userData.folds;
  // The balloons (userData.float, below: floatBalloons) remember their rest
  // here, before fitLongLegs first moves anything; they are written outright
  // every frame, so never restored.
  for (const item of cat.children) {
    if (!item.userData.float) continue;
    item.userData.rest ??= { position: item.position.clone(), quaternion: item.quaternion.clone(), scale: item.scale.clone() };
  }
  flutterWings(cat.userData.parts.body, idleClock(cat, t), reducedMotion, sitting);
  if (base?.legLift) fitLongLegs(cat);
  if (base?.poseFit?.[state]) applyPoseFit(cat, base.poseFit[state]); turnLegs(cat); // a lean's inside legs, after the long-leg fit (cat/turn.js)
  // The stalk's tail root rides the body (STALK_TAIL), once the body is where
  // the long-leg fit left it. Cats with folds only: Hagrid's tail rides his
  // body already (rideTail).
  if (state === 'stalk' && cat.userData.parts.legs[0].userData.folds) {
    const { tail, body } = cat.userData.parts;
    // (The z half is set in pose(), with the stalk's other folds offsets.)
    tail.position.y = body.position.y + STALK_TAIL.DY - STALK_CARRIAGE.plumeSink * (base.tailPlume ?? 0);
  }
  // The sitting tail's root rides the posed body (SIT_TAIL.ROOT, polish-sit
  // Task 2), once the pose fit has set the body down: the tail hangs on the
  // cat, so without this it stayed 18 cm off the pitched rump. The napping
  // tail's root rides the lowered, squashed and breathing nap body the same
  // way (NAP_TAIL.ROOT, polish-pose Task 1; it stayed 12.7 cm out of the
  // rump). Only y and z are written (x stays 0); fitLongLegs and pose() put
  // both back next frame. Cats with folds only, as the sit's.
  const napping = state === 'nap' && cat.userData.parts.legs[0].userData.folds;
  wearClothes(cat.userData.parts.body, sitting, sitting ? 'sit' : napping ? 'loaf' : null);
  if (sitting || napping) {
    const { tail, body } = cat.userData.parts;
    const [, sy, sz] = cat.userData.base.bodyScale;
    const root = (sitting ? sitTail(cat) : napTail(cat)).ROOT;
    body.updateMatrix();
    _anchor.set(0, root[0] / sy, root[1] / sz).applyMatrix4(body.matrix);
    tail.position.y = _anchor.y;
    tail.position.z = _anchor.z;
  }
  // The stretch's tail root rides the pitched rump (cat realism A7): the tail
  // hangs on the cat, so it is carried by the body's own move from rest.
  if ((state === 'stretch' || cat.userData.landRide || (jumpPose && (state === 'pounce' || state === 'land'))) && cat.userData.parts.legs[0].userData.folds) {
    const { tail } = cat.userData.parts;
    carryBody(cat);
    _anchor.set(0, tail.position.y, tail.position.z).applyMatrix4(_ride);
    tail.position.y = _anchor.y;
    tail.position.z = _anchor.z;
  }
  bodyLook?.(cat, state, t, moveSpeed, reducedMotion); cat.userData.swimDo?.(cat, t); // the head's and tail's life (cat/catlife.js); the Reef's swim pose, blended over this one (cat/reefswim.js; only her own cat afloat)
  // Every state, once the body is where the pose fit left it.
  floatBalloons(cat);
  fitNeckSkin(cat, state);
  fitNeck(cat, state);
  tieCape(cat, state);
  cat.userData.suitTick?.(cat, t, reducedMotion);
  slideHood(cat);
  lids(cat, state, t, moveSpeed);
  idleLife?.(cat, state, t, moveSpeed, reducedMotion); // a still cat's breathing, ears, glance, tail (idlelife.js), once the game installs it
  // Last: a scar rides the head and torso where everything above left them.
  if (cat.userData.parts.scars || cat.userData.parts.marks || cat.userData.parts.deputyMark) fitScars(cat);
}

// THE LIDS (cat-beauty). A cat that never blinks reads as a toy, and one that naps with its eyes wide open reads as staring.
// Each eye is closed by flattening it (the eye's own white-less ball sinks into the skull) while its pupil widens into the dark lid line; the catchlight goes out.
//   * nap: closed.
//   * every state: a quick blink every BLINK.every seconds, offset per cat by
//     userData.blinkSeed (0..1; the stray and clan crowds set it from the
//     cat's index or id, so they do not blink in step). Two identical cats at
//     the same t pose identically (animator.test.js, folds.test.js).
//   * sitting, or standing still: now and then the SLOW blink, half closed for most of a second (more in idlelife.js).
//   * pupils: wide when scared, stalking or pouncing (a hunting or frightened
//     cat's pupils dilate), narrow slits when cross.
// Scales only, about the built ones (remembered on first use): allocates
// nothing after the first frame.
export const BLINK = Object.freeze({
  every: 4.7, quick: 0.16, slowEvery: 11.3, slow: 1.2, slowLow: 0.4, shut: 0.06, line: 0.32, lineWide: 2.4,
  pupil: { scared: 1.5, stalk: 1.35, pounce: 1.35, cross: 0.6 },
});
const lidBase = (/** @type {THREE.Object3D} */ m) => (m.userData.lidScale ??= m.scale.clone());
const bump = (/** @type {number} */ x) => Math.sin(Math.PI * Math.min(1, Math.max(0, x))); // 0 → 1 → 0
/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed */ function lids(cat, state, t, moveSpeed) {
  const set = cat.userData.parts.head.userData.eyes;
  if (!set) return; // Hagrid
  const off = cat.userData.blinkSeed ?? 0; t = idleClock(cat, t); // 0..1, set by whoever places many cats (strays, clan cats)
  let open = 1;
  if (state === 'nap') open = 0;
  else {
    const q = (t + off * BLINK.every) % BLINK.every;
    if (q < BLINK.quick) open = 1 - bump(q / BLINK.quick);
    const idle = state === 'perch' || state === 'requestPet' || (state === 'follow' && moveSpeed <= 0.1);
    if (idle) {
      const r = (t + off * BLINK.slowEvery) % BLINK.slowEvery;
      // ease down, hold, ease up: the flat-topped bump of a slow blink
      if (r < BLINK.slow) open = Math.min(open, 1 - (1 - BLINK.slowLow) * Math.min(1, 1.6 * bump(r / BLINK.slow)));
    }
  }
  const lid = Math.max(BLINK.shut, open);
  const dilate = /** @type {Record<string, number | undefined>} */ (BLINK.pupil)[state] ?? 1;
  for (const e of set.eyes) { const b = lidBase(e); e.scale.set(b.x, b.y * lid, b.z); }
  for (const p of set.pupils) {
    const b = lidBase(p);
    // open: the pupil (dilated by mood); closing: it widens into the lid line
    const w = dilate + (BLINK.lineWide - dilate) * (1 - open);
    p.scale.set(b.x * w, b.y * Math.max(BLINK.line, lid), b.z);
  }
  for (const sh of set.shines) { const b = lidBase(sh); sh.scale.copy(b).multiplyScalar(open > 0.5 ? 1 : 1e-4); }
}

// A cape (and the confetti cape's dots) wears its sit cloth in the sit and
// its standing cloth in every other pose (model.js CAPE_SIT, userData.capeGeo:
// both built with the cat, so this only points at one). In the sit the
// standing hem lay over the tail curled round the haunch.
// Clothes over the haunch (2026-11-16, drape.js): a piece with userData.drape
// (a coat's shell, a cape's cloth, its dots) is laid over the haunch of the
// fold the hind legs take (`fold`: 'sit', 'loaf' or null). Its points and
// normals are written only when that changes, as a leg's fold is: the fold's
// own (model.js buildCat, userData.drape; kept) on the way down, the built ones exactly on
// the way up. Allocates nothing once a fold has been worn.
/** @param {RigNode} body @param {boolean} sitting @param {string | null} fold */ function wearClothes(body, sitting, fold) {
  const kids = body.children;
  for (let i = 0; i < kids.length; i++) {
    const ud = kids[i].userData;
    const geo = ud.capeGeo;
    if (geo) kids[i].geometry = sitting ? geo.sit : geo.stand;
    const d = ud.drape;
    if (d && d.worn !== fold) {
      if (d.worn) layCloth(d.fit(d.worn), true);
      if (fold) layCloth(d.fit(fold), false);
      d.worn = fold;
    }
  }
}
/** @param {ClothFit | null} fit @param {boolean} back */ function layCloth(fit, back) {
  if (!fit) return;
  const { position, normal } = fit.geo.attributes;
  position.array.set(back ? fit.rest.pos : fit.pos); position.needsUpdate = true;
  normal.array.set(back ? fit.rest.nor : fit.nor); normal.needsUpdate = true;
}

// The hood (backitems.js buildHood) slides back along the back when the head
// comes back over the shoulders or down onto them (the cross cat's drawn-back
// chin, the pounce's crouch, the nap's head laid on the front of the back):
// how far it slides (0..1, backitems.js slideHoodTo) is how much nearer the
// head's centre has come to the hood (userData.hoodRef, the standing hood's
// spot) than where it rests, less HOOD.still (so the breathing does not
// shuffle it), over HOOD.slide. Measured in the body's frame at its resting
// scale, so the body's turn, pitch and squash count as well as
// the head's move: in the sit the pitched torso takes the hood away from the
// head and it stays put. Allocates nothing.
const _hoodV = new THREE.Vector3();
const _hoodR = new THREE.Vector3();
const _hoodQ = new THREE.Quaternion();
function slideHood(/** @type {THREE.Object3D} */ cat) {
  const { body, head } = cat.userData.parts;
  const { bodyY, bodyScale, headPos } = cat.userData.base ?? CAT_BASE;
  const kids = body.children;
  for (let i = 0; i < kids.length; i++) {
    const hood = kids[i];
    if (!hood.userData.hood) continue;
    _hoodR.fromArray(hood.userData.hoodRef);
    // the resting distance: head and body as pose()'s reset leaves them
    hood.userData.hoodRest ??= Math.hypot(headPos[0] - _hoodR.x, headPos[1] - bodyY - _hoodR.y, headPos[2] - _hoodR.z);
    _hoodV.subVectors(head.position, body.position).applyQuaternion(_hoodQ.copy(body.quaternion).invert());
    _hoodV.set(_hoodV.x / body.scale.x * bodyScale[0], _hoodV.y / body.scale.y * bodyScale[1], _hoodV.z / body.scale.z * bodyScale[2]);
    const nearer = hood.userData.hoodRest - _hoodV.distanceTo(_hoodR);
    slideHoodTo(hood, Math.min(1, Math.max(0, (nearer - HOOD.still) / HOOD.slide)));
  }
}

// The butterfly wings flutter (accessories polish Task 2): each wing hangs
// under a pivot on the body (userData.wingPivot, scale 1 / bodyScale), so the
// pivot's frame is the body-SCALED frame and a turn there is a true rotation.
// The wing (the pivot's mesh, userData.wing -1 | 1) turns about its hinge
// (userData.hinge: the root point and the in-plane upright, pivot frame) by
// side · WING_FLUTTER.amp · sin(t · WING_FLUTTER.rate), the two sides
// mirrored. At sin 0, and always under reducedMotion, it is exactly as built:
// its rest (remembered on first use, as restore() reads it) is copied back.
// In the sit the torso pitches nose-up (SIT.pitch), which tipped the wings
// back to lie along the sloping back like flaps; there each wing also turns
// back by WING_FLUTTER.sitStand (all) of the body's pitch about the x axis
// through its point nearest the back (userData.hinge.low), so it stands as it
// does standing, and rises WING_FLUTTER.sitLift (1 cm, pivot frame) so that
// point stays off the sloping sitting back (Digit's dipped 1.4 mm without it).
// Allocates nothing after the first frame.
export const WING_FLUTTER = Object.freeze({ amp: 0.12, rate: 3, sitStand: 1, sitLift: 0.01 });
const _hingeQ = new THREE.Quaternion();
const _hingeAxis = new THREE.Vector3();
const _hingeAt = new THREE.Vector3();
const _standQ = new THREE.Quaternion();
const _X1 = new THREE.Vector3(1, 0, 0);
/** @param {THREE.Object3D} body @param {number} t @param {boolean} reducedMotion @param {boolean} sitting */ function flutterWings(body, t, reducedMotion, sitting) {
  const kids = body.children;
  const stand = sitting ? -WING_FLUTTER.sitStand * body.rotation.x : 0;
  for (let i = 0; i < kids.length; i++) {
    if (!kids[i].userData.wingPivot) continue;
    const w = kids[i].children[0], side = w.userData.wing;
    const rest = (w.userData.rest ??= { position: w.position.clone(), quaternion: w.quaternion.clone() });
    const angle = reducedMotion ? 0 : side * WING_FLUTTER.amp * Math.sin(t * WING_FLUTTER.rate);
    if (angle === 0 && stand === 0) { w.position.copy(rest.position); w.quaternion.copy(rest.quaternion); continue; }
    const { point, dir, low } = w.userData.hinge;
    _hingeQ.setFromAxisAngle(_hingeAxis.fromArray(dir), angle);
    w.quaternion.multiplyQuaternions(_hingeQ, rest.quaternion);
    _hingeAt.fromArray(point);
    w.position.copy(rest.position).sub(_hingeAt).applyQuaternion(_hingeQ).add(_hingeAt);
    if (stand) {
      // then the sit's stand, about the wing's lowest point (as fluttered)
      _standQ.setFromAxisAngle(_X1, stand);
      _hingeAt.fromArray(low).applyQuaternion(w.quaternion).add(w.position);
      w.quaternion.premultiply(_standQ);
      w.position.sub(_hingeAt).applyQuaternion(_standQ).add(_hingeAt);
      w.position.y += WING_FLUTTER.sitLift;
    }
  }
}

// R4: the underside hangs on the torso, so a yawed torso ('cross') would swing
// the chest out from under the chin. It turns back by the yaw, but the torso's
// scale is not uniform, so R_y(θ)·S·R_y(-θ) is not the identity: the chest
// would still drift. So the underside is also moved (in the body's frame) by
//   p = S⁻¹·Q⁻¹·S·c − R_y(-θ)·c,
// c the chest centre, S the body's scale, Q its whole rotation (yaw and the
// gait's roll), which lands the chest centre exactly where an unturned torso
// carries it: Q·S·(p + R_y(-θ)·c) = S·c. With no yaw both are reset to 0, so
// nothing accumulates. A rig without an underside (Hagrid) never gets here.
// Never writes -0.
const _c = new THREE.Vector3();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _yaw = new THREE.Quaternion();
const _Y = new THREE.Vector3(0, 1, 0);
// Hagrid's tail rides his body (base.tailAnchor: the tail group's resting spot,
// cat frame). The tail group hangs on the cat, not the body, so a pose that
// drops, squashes or pitches the body (nap, requestPet, swim, the shake's
// fluff) would leave the fan's root in the air behind his back. Here the
// anchor is carried by the body's posed transform, so the feather roots stay
// in the back wherever the body went. At rest the body's transform puts it
// back where it was built.
const _anchor = new THREE.Vector3();
function rideTail(/** @type {THREE.Object3D} */ cat) {
  const { body, tail } = cat.userData.parts;
  const { tailAnchor: [x, y, z], bodyY, bodyScale: [sx, sy, sz] } = cat.userData.base;
  body.updateMatrix();
  _anchor.set(x / sx, (y - bodyY) / sy, z / sz).applyMatrix4(body.matrix);
  tail.position.copy(_anchor);
}

// The posed body's carry: _ride = bodyPosed · bodyRest⁻¹, the body's rest
// being (0, base.bodyY, 0), unrotated, at base.bodyScale (floatBalloons).
// Allocates nothing.
const _ride = new THREE.Matrix4();
const _rideAt = new THREE.Vector3();
const _rideScale = new THREE.Vector3();
function carryBody(/** @type {THREE.Object3D} */ cat) {
  const { body } = cat.userData.parts;
  const { bodyY, bodyScale } = cat.userData.base;
  body.updateMatrix();
  _ride.compose(_rideAt.set(0, bodyY, 0), _noTurn, _rideScale.fromArray(bodyScale)).invert().premultiply(body.matrix);
}
// The balloons float upright in every pose (polish-pose Task 3, ruling P3).
// Carried like the sit's back items they leaned back ~45° with the sitting
// torso, and in the nap the string's tie hung in the air over the lowered
// back. Now only the TIE rides the posed body, in every state: tieNow =
// _ride · tie (model.js userData.float.tie, cat frame), Δ = tieNow − tie.
// The balloons and the knot never turn; they keep their built height unless
// the tie rises (then they rise with it), and follow the tie sideways:
// position = rest + (Δx, max(0, Δy), Δz), quaternion and scale as built. Each
// string (userData.span: its knot end and built length) stretches from the
// carried tie to its knot end, top = span.top + (Δx, max(0, Δy), Δz): placed
// at the midpoint, its axis (+y) turned onto foot → top, scale.y the stretch.
//
// Measured tie moves (the single balloon's tie on a tabby; Digit, the
// longest legs, in brackets; the bunch's tie within 0.5 cm of it): the sit
// (requestPet, perch) carries the tie 33.2 cm [45.4] down and 7.2 cm back, the
// nap 26.0 cm [38.2] down, the stalk 19.0 cm [31.3], the land 10.7 cm; the
// cross lifts it 3.6 cm and swings it 3.6 cm sideways. So in a sit or a nap a
// string is that much longer than standing, its balloons where they always
// hang; in the cross the whole bunch rises 3.6 cm with the tie.
//
// FLOAT_SLACK: the string's play. Every component of Δ gives up its first
// 5 mm (Δ − clamp(Δ, ±5 mm), continuous), so the follow's breathing (the
// body's scale.y ± 0.012 moves the tie up to ± 4.3 mm) and the matrix's float
// noise (~1e-17) leave every piece exactly as built: standing still, the
// balloons are exactly where they always were. The string's foot is the tie
// carried within that play (≤ 5 mm from tieNow in practice, Δy alone being
// large). Allocates nothing.
const FLOAT_SLACK = 0.005;
const _tie = new THREE.Vector3();
const _rise = new THREE.Vector3();
const _top = new THREE.Vector3();
const _foot = new THREE.Vector3();
const _span = new THREE.Vector3();
const slack = (/** @type {number} */ d) => d - Math.min(FLOAT_SLACK, Math.max(-FLOAT_SLACK, d));
function floatBalloons(/** @type {THREE.Object3D} */ cat) {
  let carried = false;
  for (const item of cat.children) {
    const { float, span, rest } = item.userData;
    if (!float) continue;
    if (!carried) { carryBody(cat); carried = true; }
    _tie.fromArray(float.tie);
    _foot.copy(_tie).applyMatrix4(_ride).sub(_tie); // Δ
    _foot.set(slack(_foot.x), slack(_foot.y), slack(_foot.z));
    if (_foot.x === 0 && _foot.y === 0 && _foot.z === 0) { restore(item); continue; }
    _rise.set(_foot.x, Math.max(0, _foot.y), _foot.z);
    if (!span) {
      item.position.copy(rest.position).add(_rise);
      item.quaternion.copy(rest.quaternion);
      item.scale.copy(rest.scale);
      continue;
    }
    _foot.add(_tie);
    _top.fromArray(span.top).add(_rise);
    _span.subVectors(_top, _foot);
    const len = _span.length();
    item.position.addVectors(_top, _foot).multiplyScalar(0.5);
    item.quaternion.setFromUnitVectors(_Y, _span.divideScalar(len));
    item.scale.set(1, len / span.len, 1);
  }
}

//
// The sit flattens the underside (its own z scaled by SIT.chestDepth, set in
// pose(); every other state leaves it at 1). Scaled about the underside's
// origin that would slide the chest centre back too, so the position also
// carries R_y(-θ)·(c − K·c), K the underside's scale: the chest centre lands
// exactly where the unscaled underside put it (polish-catlooks, 2026-11-02).
// At K = 1 that term is exactly zero (+ 0 turns its -0 into 0). The sit also
// lowers the whole underside by SIT.chestDrop (userData.drop, which pose()
// sets in the sit and zeroes in every other state; dropChest below).
const _k = new THREE.Vector3();
/** @param {THREE.Object3D} body @param {THREE.Object3D} underside */ function keepChestUnderHead(body, underside) {
  const yaw = body.rotation.y;
  const c = underside.userData.chestCentre;
  const K = underside.scale;
  _k.set(c[0] * (1 - K.x) + 0, c[1] * (1 - K.y) + 0, c[2] * (1 - K.z) + 0); // c − K·c
  if (!yaw) {
    underside.rotation.y = 0;
    underside.position.copy(_k);
    if (underside.userData.drop) dropChest(body, underside);
    if (underside.userData.aside) underside.position.x += underside.userData.aside; // the nap's chest follows the tucked head (NAP.chest.aside)
    return;
  }
  underside.rotation.y = -yaw;
  const S = body.scale;
  _c.fromArray(c);
  _p.copy(_c).multiply(S).applyQuaternion(_q.copy(body.quaternion).invert()).divide(S); // S⁻¹·Q⁻¹·S·c
  _yaw.setFromAxisAngle(_Y, -yaw);
  _c.applyQuaternion(_yaw);                                                             // R_y(-θ)·c
  _p.sub(_c).add(_k.applyQuaternion(_yaw));                                             // + R_y(-θ)·(c − K·c)
  underside.position.set(_p.x + 0, _p.y + 0, _p.z + 0);
  if (underside.userData.drop) dropChest(body, underside);
}
// The sit lowers the underside by SIT.chestDrop, straight down in the cat's
// frame: in the body's own frame that is S⁻¹·Q⁻¹·(0, -drop, 0).
/** @param {THREE.Object3D} body @param {THREE.Object3D} underside */ function dropChest(body, underside) {
  _c.set(0, -underside.userData.drop, 0).applyQuaternion(_q.copy(body.quaternion).invert()).divide(body.scale);
  underside.position.add(_c);
}

// The sitting chest is drawn into the chest line (torso.js SIT.chestSink,
// chestFlat; cat realism 2026-11-15). The chest ball's own vertices, and the
// tufts and ruff that lie on it (the underside's ranges; never the belly or
// the neck), are written SIT.chestSink lower (straight down in the cat's
// frame, so S⁻¹·Q⁻¹·(0, -sink, 0) in the body's, over the underside's own
// scale) and SIT.chestFlat as deep about the chest's centre when the cat sits
// down, and put back exactly (from a copy kept the first time) when it gets
// up. A write only when the cat sits down or gets up, as a fold's is; no
// triangle is added. The offset is worked out from the sitting body the first
// time and kept (the sit's pitch and scale are the same every time).
// Cat realism B11 (2026-11-16): that shift carried the chest's rim across the
// torso (and the sit's flattened, lowered underside the belly's), where each
// showed as a pale cap with a ragged edge. The first time a cat sits, the
// chest and the belly as the sit leaves them are drawn into the sitting torso
// round their rims (torso.js blendIntoTorso), their normals are made for that
// shape and flowed into the torso's, and each point
// takes the coat painted under where it now lies (sitColourAt). The arrays
// are kept and written when the cat sits down, the built ones when it gets
// up. The tufts and the ruff make the plain shift, as before.
const _sinkC = new THREE.Color();
const _sinkM = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** @param {THREE.Object3D} body @param {Underside} underside @param {boolean} sitting */ function sinkChest(body, underside, sitting) {
  const ud = underside.userData;
  ud.sunk = sitting;
  const { ranges } = ud;
  if (!ranges?.chest) return;
  const geo = underside.geometry;
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color;
  if (!ud.sit) {
    // every span the sit rewrites: [from, to, sunk (the chest's shift), blended into the torso, coloured by]
    const spans = [[...ranges.chest, true, true, 'chest'], [...ranges.belly, false, true, 'belly']];
    // the chest's tufts are drawn in twice as far as the chest they lie on: under its surface, where the sit's plain shift had left them (out of it they show as dark flecks on the bib)
    if (ranges.tufts) spans.push([...ranges.tufts, true, 'points', null]);
    if (ranges.ruff) spans.push([...ranges.ruff, true, false, null]);
    /** @type {(a: any, sp: any) => any} */ const cut = (a, [from, to]) => a.array.slice(from * 3, to * 3);
    const rest = spans.map((sp) => ({ pos: cut(pos, sp), nor: cut(nor, sp), col: cut(col, sp) }));
    _c.set(0, -SIT.chestSink, 0).applyQuaternion(_q.copy(body.quaternion).invert()).divide(body.scale).divide(underside.scale);
    const dx = _c.x, dy = _c.y, dz = _c.z, cz = ud.chestCentre[2];
    // where the sitting underside lies in the torso's frame: its scale, and
    // the place keepChestUnderHead and dropChest give it (no yaw in a sit)
    const K = underside.scale, c = ud.chestCentre;
    _c.set(0, -SIT.chestDrop, 0).applyQuaternion(_q).divide(body.scale);
    const k = [K.x, K.y, K.z], o = [c[0] * (1 - K.x) + _c.x, c[1] * (1 - K.y) + _c.y, c[2] * (1 - K.z) + _c.z];
    const scale = [body.scale.x, body.scale.y, body.scale.z];
    _sinkM[0] = k[0]; _sinkM[5] = k[1]; _sinkM[10] = k[2]; _sinkM[12] = o[0]; _sinkM[13] = o[1]; _sinkM[14] = o[2];
    // worked out in the geometry's own arrays (the faces index them), then kept
    spans.forEach(([from, to, sunk, blend, paint], s) => {
      const r = rest[s].pos, P = pos.array;
      if (sunk) for (let i = 0; i < r.length; i += 3) {
        P[from * 3 + i] = r[i] + dx;
        P[from * 3 + i + 1] = r[i + 1] + dy;
        P[from * 3 + i + 2] = cz + (r[i + 2] - cz) * SIT.chestFlat + dz;
      }
      if (blend === 'points') { blendIntoTorso(P, from, to, scale, k, o, null, /** @type {any} */ (2 * CHEST_BLEND.toe)); return; }
      const colourAt = paint && ud.sitColourAt?.[paint];
      if (!colourAt) return;
      blendIntoTorso(P, from, to, scale, k, o, (i, out, unit) => {
        const j = (i - from) * 3;
        colourAt(r[j], r[j + 1], r[j + 2], unit, _sinkC);
        col.array[i * 3] = _sinkC.r; col.array[i * 3 + 1] = _sinkC.g; col.array[i * 3 + 2] = _sinkC.b;
      }, undefined, geo.userData.blendFloor);
      weldedNormals(P, nor.array, geo.index.array, from, to);
      seamNormals(P, nor.array, _sinkM, scale, SEAM.underReach, from, to);
    });
    ud.sit = { spans, rest, sat: spans.map((sp) => ({ pos: cut(pos, sp), nor: cut(nor, sp), col: cut(col, sp) })) };
  }
  const { spans, rest, sat } = ud.sit;
  for (let s = 0; s < spans.length; s++) {
    const a = sitting ? sat[s] : rest[s], at = spans[s][0] * 3;
    pos.array.set(a.pos, at); nor.array.set(a.nor, at); col.array.set(a.col, at);
  }
  pos.needsUpdate = true; nor.needsUpdate = true; col.needsUpdate = true;
  geo.userData.resend = true; // the neck's own write must not narrow this one (neck.js layNeck)
}

// The collar on the neck, in every pose (accessories polish Task 4; it was
// only the stalk, the sniff and the pinned pose before). The neck joins the
// chest (the underside's chestCentre) to the head's centre. Resting, the
// collar sits on it as built (model.js NECK_RING_TILT squares its ring to that
// neck); in any pose it is carried from the resting neck to the posed one:
// moved with the neck's midpoint and turned as the neck turned (chest-to-head
// direction), so it keeps its place and tilt on the neck and the tag still
// hangs at the throat, whatever the head does. Everything is in the cat's own
// frame, then put back into the head's. At rest (follow, breathing at 0) the
// carry is the identity. A rig with no underside (Hagrid) has no chest to
// carry from: his collar is put back where it was built (its rest, remembered
// the first time it is moved), as always; so is everyone's in the swim
// (HEAD_NECKWEAR). The nap takes a little of the neck's move (NECK_FIT).
// Deterministic.
//
// Fix wave (polish-5): the posed chest is read through the underside
// (keepChestUnderHead holds it at the unyawed point once the torso yaws, which
// the body's matrix alone misses). The neck-slot pieces (model.js records them
// in head.userData.neckwear: bandana, necktie, bowtie, scarf, the streamer
// scarf) hang at the collar's seam, so they make the very same rigid move, each
// from its own rest; without a collar they still do. A collar shed off the head
// (housecats.js shedKittypetCollar) is left alone.
const _h0 = new THREE.Vector3();
const _c0 = new THREE.Vector3();
const _c1 = new THREE.Vector3();
const _n0 = new THREE.Vector3();
const _n1 = new THREE.Vector3();
const _turn = new THREE.Quaternion();
const _M = new THREE.Matrix4();
const _R = new THREE.Matrix4();
const _X = new THREE.Matrix4();
const _one = new THREE.Vector3(1, 1, 1);
const _noTurn = new THREE.Quaternion();
const _sc = new THREE.Vector3();
/** @param {THREE.Object3D} cat @param {string | undefined} state */ function fitNeck(cat, state) {
  const { head } = cat.userData.parts;
  const collar = head.userData.collar;
  const neckwear = head.userData.neckwear;
  const wearsCollar = collar?.parent === head;
  if (!wearsCollar && !neckwear?.length) return;
  if (!cat.userData.parts.underside || /** @type {Set<string | undefined>} */ (HEAD_NECKWEAR).has(state)) {
    if (wearsCollar) restore(collar);
    if (neckwear) for (const item of neckwear) restore(item);
    return;
  }
  const { turn, anchor } = NECK_FIT[/** @type {keyof typeof NECK_FIT} */ (state)] ?? NECK_FIT_DEFAULT;
  neckMove(cat, turn, anchor);
  if (wearsCollar) carry(collar);
  if (neckwear) for (const item of neckwear) carry(item);
}

// The neck's skin (cat realism B1, neck.js; full builds only, a simple cat
// has none and leaves at the first check). Its torso end rides the body, its
// skull end the head, and its middle the neck line exactly as a collar does
// (the same neckMove, the same NECK_FIT; with the head as built in the
// swim), so whatever is worn round the neck rests on it in
// every pose. 60 points, no allocation.
const _neckM = new THREE.Matrix4();
/** @param {THREE.Object3D} cat @param {string | undefined} state */ function fitNeckSkin(cat, state) {
  const { body, head, underside } = cat.userData.parts;
  const neck = underside?.userData.neck;
  if (!neck) return;
  body.updateMatrix(); head.updateMatrix(); underside.updateMatrix();
  if (/** @type {Set<string | undefined>} */ (HEAD_NECKWEAR).has(state)) _neckM.copy(head.matrix);
  else {
    const { turn, anchor } = NECK_FIT[/** @type {keyof typeof NECK_FIT} */ (state)] ?? NECK_FIT_DEFAULT;
    neckMove(cat, turn, anchor);
    _neckM.multiplyMatrices(head.matrix, _X);
  }
  const geo = underside.geometry;
  layNeck(neck, body.matrix, head.matrix, _neckM, underside.matrix, geo, state === 'perch' || state === 'requestPet' ? NECK.SIT_DIP : 0);
  // layNeck sends only the neck's own points to the graphics chip. When the
  // sitting chest was rewritten this frame (sinkChest sets `resend`) the whole
  // arrays go once: before 2026-11-16 the neck's range replaced that write, so
  // on a cat already drawn the sitting chest's move never reached the screen.
  if (geo.userData.resend) {
    geo.userData.resend = false;
    geo.attributes.position.clearUpdateRanges(); geo.attributes.normal.clearUpdateRanges();
  }
}

// The cape's clasp and front bands (cape.js CAPE_TIE, owner 2026-11-04): the
// clasp rides the neck exactly as the collar does (the same neckMove carry; on
// the head as built in the swim), and each band runs from the
// cloth at the shoulder to it, bowed out from the posed chest and head, and
// kept clear of the skull, the torso and the chest (cape.js). Re-laid
// every frame, once the head, the body and the chest are where this frame
// leaves them. A cat without a cape skips it at the first child scan.
const _tieM = new THREE.Matrix4();
/** @param {THREE.Object3D} cat @param {string | undefined} state */ function tieCape(cat, state) {
  const { body, head, underside } = cat.userData.parts;
  if (!underside) return;
  const kids = body.children;
  let tie = null;
  for (let i = 0; i < kids.length; i++) if (kids[i].userData.capeClasp) { tie = kids[i]; break; }
  if (!tie) return;
  body.updateMatrix(); head.updateMatrix(); underside.updateMatrix();
  if (/** @type {Set<string | undefined>} */ (HEAD_NECKWEAR).has(state)) _tieM.copy(head.matrix);
  else {
    const { turn, anchor } = NECK_FIT[/** @type {keyof typeof NECK_FIT} */ (state)] ?? NECK_FIT_DEFAULT;
    neckMove(cat, turn, anchor);
    _tieM.multiplyMatrices(head.matrix, _X);
  }
  layCapeTie(tie, _tieM, body.matrix, head.matrix, underside.matrix);
}

// For a caller that moves the head or torso after animateCat (the tests' yawed
// torso; the den's loaf nap, dencats.js sleepyLoaf): the chest, then the neck
// and its pieces, then the cape's clasp and front bands, refit to where they are now.
/** @param {THREE.Object3D} cat @param {string | undefined} state */ export function refitNeck(cat, state) {
  const { body, underside } = cat.userData.parts;
  if (underside) keepChestUnderHead(body, underside);
  fitNeckSkin(cat, state);
  fitNeck(cat, state);
  tieCape(cat, state);
}

function restore(/** @type {THREE.Object3D} */ item) {
  const rest = item.userData.rest;
  if (rest) { item.position.copy(rest.position); item.quaternion.copy(rest.quaternion); if (rest.scale) item.scale.copy(rest.scale); }
}

// item (head frame) = _X · rest, its rest remembered the first time it is moved
function carry(/** @type {THREE.Object3D} */ item) {
  const rest = (item.userData.rest ??= { position: item.position.clone(), quaternion: item.quaternion.clone() });
  _M.compose(rest.position, rest.quaternion, _one).premultiply(_X);
  _M.decompose(item.position, item.quaternion, _sc);
}

// _X = head⁻¹ · T(neck1) · R(turn) · T(-neck0) · H0: the neck's move, in the head's frame.
// NECK_FIT: the turn taken `w` of the way; neck0/neck1 the point (1 + a) / 2 of
// the way from the chest to the head (a = 0: the neck's midpoint).
/** @param {THREE.Object3D} cat @param {number} w @param {number} a */ function neckMove(cat, w, a) {
  const { head, body, underside } = cat.userData.parts;
  const { bodyY, bodyScale: [sx, sy, sz], headPos } = cat.userData.base ?? CAT_BASE;
  const [cx, cy, cz] = underside.userData.chestCentre;
  // the resting neck: head and body as pose()'s reset leaves them
  _h0.fromArray(headPos);
  _c0.set(cx * sx, bodyY + cy * sy, cz * sz);
  // the posed neck, the chest read through the underside (T + S·c once yawed)
  body.updateMatrix(); head.updateMatrix(); underside.updateMatrix();
  _c1.set(cx, cy, cz).applyMatrix4(underside.matrix).applyMatrix4(body.matrix);
  // The nap lowers the chest ball out of sight (NAP.chest.drop); the neck, the
  // collar and the neck pieces keep the line to where the chest was, so they
  // lie as high as they did (lowered with it, a necktie went 1 cm into the ground).
  if (underside.userData.neckUp) _c1.y += underside.userData.neckUp;
  _n0.subVectors(_h0, _c0).normalize();
  _n1.subVectors(head.position, _c1).normalize();
  _turn.setFromUnitVectors(_n0, _n1);
  if (w !== 1) _turn.slerp(_noTurn, 1 - w);
  _X.compose(_h0, _noTurn, head.scale);
  _c0.lerp(_h0, 0.5 + a / 2); // neck0
  _c1.lerp(head.position, 0.5 + a / 2); // neck1
  _X.premultiply(_R.makeTranslation(-_c0.x, -_c0.y, -_c0.z));
  _X.premultiply(_R.makeRotationFromQuaternion(_turn));
  _X.premultiply(_R.makeTranslation(_c1.x, _c1.y, _c1.z));
  _X.premultiply(_R.copy(head.matrix).invert());
}

// torso.js POSE_FIT: a per-state height correction, measured against the old
// rig, for a pose that the new torso's shape leaves resting too high or too
// low. It moves every part fitLongLegs moves — body (and the underside on it), tail, body-
// and back-slot items — so the torso never pulls away from its tail and items;
// the head gets its own `head` value when the fit gives one. A rig without
// poseFit (Hagrid) never reaches here.
/** @param {THREE.Object3D} cat @param {{ body?: number, head?: number }} fit */ function applyPoseFit(cat, fit) {
  const { head, legs } = cat.userData.parts;
  const dBody = fit.body ?? 0;
  const dHead = fit.head ?? dBody;
  for (const child of cat.children) {
    if (legs.includes(child) || child.userData.liftY === undefined) continue;
    // += is safe only because fitLongLegs has just reset every liftY child to its authored y this frame.
    child.position.y += child === head ? dHead : dBody;
  }
}

// Every cat now stands on longer legs than the reference rig (torso.js
// REF_RIG, hip 0.3) that every pose in pose() below was written for: its hips,
// body, head and everything else sit Δ = base.legLift higher (0.09 for a
// standard cat, more for Digit's STYLE.legLen). A longer leg scaled or swung
// about a higher hip puts its paw somewhere else — the cat hovered in a sit, a
// nap and a stalk. This pass, run after the pose, re-fits the cat to the pose:
//
//   * a crouch (any leg squashed, scale.y < 1, or folded with a fold marked
//     `crouch`, limbs.js FOLDS) brings everything but the legs down by Δ, so
//     the body rests exactly as low as a standard cat's does;
//   * a folded leg (fold other than 'stand') is left as its fold made it: the
//     fold is already shaped in the ground frame (R2);
//   * every leg the pose scaled or swung (up to ~57°, so a raised grooming paw
//     is left alone) gets the scale that lands its sole where a standard leg's
//     sole would land: hip + Δ - s'·(R + Δ)·cosθ = hip - s·R·cosθ.
//   * then every leg is capped so its sole cannot pass below the ground
//     (ruling R2): s'·D·cosθ <= hip, where D is THIS leg's hip-to-sole drop
//     read off its paw (a boot or sock makes the paw taller than the bare
//     R + Δ). This is what keeps the stretch's lengthened hind legs out of
//     the ground.
//
// A standing cat is untouched; a walking one has its swinging legs re-fit each
// frame so its paws track the reference rig's. A rig without legLift (Hagrid)
// never reaches here at all. Deterministic: it reads only the pose just written.
const LONG_LEG_MAX_SWING = 1.0;
function fitLongLegs(/** @type {THREE.Object3D} */ cat) {
  const { body, head, legs } = cat.userData.parts;
  const { legLift: lift, legReach: reach, hipY } = cat.userData.base;
  // Contract with pose(): it may only shrink a leg (scale.y < 1), or fold one
  // with a fold marked `crouch` (limbs.js FOLDS), when it also lowers the body.
  const crouch = legs.some((/** @type {THREE.Object3D} */ leg) => leg.scale.y < 1 || /** @type {Record<string, { crouch?: boolean } | undefined>} */ (FOLDS)[leg.userData.fold]?.crouch);
  for (const child of cat.children) {
    if (legs.includes(child) || child.userData.liftY === undefined) continue;
    if (child === body || child === head) {
      if (crouch) child.position.y -= lift; // the pose wrote these this frame
    } else {
      child.position.y = child.userData.liftY - (crouch ? lift : 0);
    }
  }
  for (const leg of legs) {
    if (leg.userData.air) { leg.userData.air = false; continue; } // in a jump's air (cat/jumppose.js): its own length
    // A folded leg is its fold's shape, already in the ground frame: no re-fit, no ground cap (a capped fold would be a squash).
    if (leg.userData.fold && leg.userData.fold !== 'stand') {
      leg.scale.y = 1;
      continue;
    }
    const s = leg.scale.y;
    const swing = Math.abs(leg.rotation.x);
    const c = Math.cos(swing);
    if (!(s === 1 && swing === 0) && swing <= LONG_LEG_MAX_SWING) {
      leg.scale.y = (s * reach * c + lift) / ((reach + lift) * c);
    }
    if (c > 0) {
      const { paw } = leg.userData;
      const drop = PAW_HALF * paw.scale.y - paw.position.y; // hip to sole, unscaled
      leg.scale.y = Math.min(leg.scale.y, hipY / (drop * c));
    }
  }
}

// The landing's head (cat realism A7): the squash (body y -0.05, scale y 0.78, z 1.05) takes the chest 6.3 cm down, the
// shoulders 8; the head goes down `dy`, forward `dz` and ducks `tip`, so the neck is no longer than standing (catrealposes.test.js).
let jumpPose = /** @type {null | ((cat: THREE.Object3D, state: string, u: number | undefined, t: number, reducedMotion: boolean, c: number) => void)} */ (null), landGive = /** @type {null | ((cat: THREE.Object3D, state: string, reducedMotion: boolean) => void)} */ (null); // the jump and its landing's give (cat/jumppose.js), once loaded (game/jumpclock.js); until then, and on Hagrid, the old poses
export const setJumpPose = (/** @type {typeof jumpPose} */ fn, /** @type {typeof landGive} */ give = null) => { jumpPose = fn; landGive = give; };
let idleLife = /** @type {null | ((cat: THREE.Object3D, state: string, t: number, moveSpeed: number, reducedMotion: boolean) => void)} */ (null), idleClock = (/** @type {THREE.Object3D} */ cat, /** @type {number} */ t) => t; // the idle life (cat/idlelife.js), installed at start-up (main.js); tests pin the pose without it; idleClock: a cat's own time for its resting rhythms
export const setIdleLife = (/** @type {typeof idleLife} */ fn, /** @type {typeof idleClock} */ clock) => { idleLife = fn; idleClock = clock; };
let bodyLook = /** @type {typeof idleLife} */ (null); export const setBodyLook = (/** @type {typeof idleLife} */ fn) => { bodyLook = fn; }; let stretchEase = /** @type {null | ((cat: THREE.Object3D, state: string, bt: number, reducedMotion: boolean) => void)} */ (null); export const setStretchEase = (/** @type {typeof stretchEase} */ fn) => { stretchEase = fn; }; // the wake-up stretch's ease in and out (cat/stretchease.js)
export const LAND_HEAD = Object.freeze({ dy: -0.075, dz: -0.02, tip: -0.1 });

// The ordinary walk gait's legs, shared by the walk below and the shake (a cat shaking as it walks still walks).
// Returns the stride frequency. Each leg keeps its phase and amplitude for its bend (limbs.js strideLegs).
/** @param {THREE.Object3D[]} legs @param {number} t @param {number} moveSpeed */ function walkGait(legs, t, moveSpeed, freqK = 1, ampK = 1, ampMax = 0.6) {
  const freq = (4.5 + moveSpeed * 1.4) * freqK;
  const amp = Math.min(ampMax, (0.25 + moveSpeed * 0.09) * ampK);
  for (let i = 0; i < 4; i++) {
    const ud = legs[i].userData;
    legs[i].rotation.x = Math.sin(ud.gait = t * freq + GAIT_PHASE[i]) * (ud.gaitAmp = amp);
  }
  return freq;
}

// The stalk's stride as a share of the walk's (amplitude and its cap; the
// frequency is the walk's): tabby to Digit, every crouched point stays under
// the back's top at every phase and speed (folds.test.js).
export const STALK_SWING = 0.3;

// polish-catlooks Task 6 (2026-11-02): the stalk's tail leaves the rump
// cleanly. The stalk drops the body 10 cm, but the tail hangs on the cat, not
// the body, so its root ball stayed where it stood: a round bulb 18-22 cm over
// the rump's end in the side view (folds.test.js 'the stalk reads as one
// body'). Stalking, the root rides the body (bob included), TAIL_DY above
// the torso's centre and TAIL_DZ forward of its built place: the root ball
// sunk into the rump and the tail streaming out of its back, low behind the
// creeping cat. TAIL_DY 0.02 leaves the root at most -0.3 cm over the rump's
// line (0.04 stood 1.7 cm over its end).
const STALK_TAIL = Object.freeze({ DY: 0.02, DZ: -0.03 });

// polish-tails (2026-11-03), Task 2: the stalking tail's carriage. It was a
// straight spike down-back from the rump, its tip the lowest point. Now the
// root leaves as it did (today's root tilt on the generic slow bob: a
// steeper root lifted the root ring 1-2 cm over the rump's line, folds.test.js
// 'the tail root does not bulge'), link 1 droops so the middle hangs ~12 cm
// over the ground, and the last links bend up so the end is lifted ~7 cm
// over that, bent evenly over the last three joints so it reads as one
// soft line (pivotX: + tips a link down). A plume's first link is fuller
// (torso.js PLUME): its top stood 1-1.6 cm over the rump, so a plumed tail
// (base.tailPlume) has its stalk root sunk plumeSink (times the plume)
// deeper into the rump (animateCat, with STALK_TAIL.DY); bending link 0
// instead only moved the bulge from the root ring to the link's far end.
// The side sway is damped near the root (swayKeep: a stalking tail is
// still) and the last two links
// twitch: a fast flick under a slow envelope, plus a small slow flick so it
// is never dead still, and the tip lifts with the fast flick. All of it is a
// function of t; reducedMotion keeps the curve and the slow flick only.
// Cats with folds only (base.tailCurl): Hagrid keeps the generic chain.
export const STALK_CARRIAGE = Object.freeze({
  plumeSink: 0.014,
  pivotX: Object.freeze([0.00, 0.22, -0.34, -0.38, -0.36]),
  swayKeep: Object.freeze([0.2, 0.2, 0.3, 0.5, 0.5]),
  twitch: Object.freeze({ amp: 0.2, freq: 9, slow: 0.7, flick: 0.08, flickFreq: 2.3, lift: 0.08, share: Object.freeze([0, 0, 0.3, 0.6, 0.8]) }),
});

// polish-catlooks Task 6 (2026-11-02): the walking stalk swings a crouched leg
// about its hip pivot, which a long-legged cat carries higher (base.hipY) over
// the same crouched top (limbs.js FOLDS.crouch, at the lowered hip): Digit's
// top hangs 31 cm under its pivot against a standard cat's 19, so the same
// swing rocked its upper legs 1.6 times as far, out through its narrow chest
// and rump. The swing is scaled by the standard pivot-to-top drop over this
// rig's, so every cat's crouched top travels alike (exactly 1 on every cat
// but Digit; Digit's swing is 0.61 of what it was, its paws stepping 0.8 as
// far as a tabby's).
function stalkReach(/** @type {{ hipY?: number }} */ base) {
  const top = REF_RIG.HIP_Y - FOLDS.crouch.drop;
  return base.hipY ? (LEGS.HIP_Y - top) / (base.hipY - top) : 1;
}

const PADDLE_PHASE = [0, Math.PI, Math.PI, 0]; // swimming (sketch A): the legs paddle in diagonal pairs

// The lying tails: a plumed cat's own (model.js base.sitTail / napTail,
// torso.js SIT_TAIL_PLUME / NAP_TAIL_PLUME), else today's.
const sitTail = (/** @type {THREE.Object3D} */ cat) => cat.userData.base?.sitTail ?? SIT_TAIL;
const napTail = (/** @type {THREE.Object3D} */ cat) => cat.userData.base?.napTail ?? NAP_TAIL;

/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion @param {number} amount @param {number | undefined} jump */ function pose(cat, state, t, moveSpeed, reducedMotion, amount, jump) {
  const { body, head, tail, tailPivots, legs, earL, earR } = cat.userData.parts;
  const base = cat.userData.base ?? CAT_BASE;
  const [bsx, bsy, bsz] = base.bodyScale;
  const [hx, hy, hz] = base.headPos;
  const walking = moveSpeed > 0.1, bt = idleClock(cat, t); // bt: the cat's own time (idlelife.js); gaits and actions keep t
  // Each pivot bends the tail up by c. A pose that writes its own tail angle
  // adds c back to it, so link 0 leaves at the angle it always did.
  const c = (base.tailCurl ?? 0) * (/** @type {Record<string, number | undefined>} */ (TAIL_CURL_BY_STATE)[state] ?? 0);

  body.position.y = base.bodyY; // base pose reset
  body.position.z = 0; // only backUp and flinch move it
  body.scale.set(bsx, bsy, bsz);
  body.rotation.set(0, 0, 0);
  head.position.set(hx, hy, hz);
  head.rotation.set(0, 0, 0);
  tail.rotation.set(base.tailRotX, 0, 0);
  for (const leg of legs) {
    leg.rotation.set(0, 0, 0);
    leg.scale.set(1, 1, 1);
    // The sit moves the front hips forward (SIT.foreZ); every other state puts
    // them back where they were built (remembered the first time).
    leg.position.z = leg.userData.hipZ ??= leg.position.z;
    leg.position.x = leg.userData.hipX ??= leg.position.x; leg.position.y = leg.userData.hipY0 ??= leg.position.y; // the stalk and the sit bring Digit's in; a jump lifts them
  }
  tail.position.z = tail.userData.rootZ ??= tail.position.z; // the stalk moves it (STALK_TAIL)
  const { underside } = cat.userData.parts;
  if (underside) {
    underside.scale.set(1, 1, 1); underside.userData.drop = 0; underside.userData.aside = 0; underside.userData.neckUp = 0;
    if (underside.userData.sunk) sinkChest(body, underside, false); // getting up from a sit: the chest's own vertices go back (SIT.chestSink)
  } // the sit flattens and lowers it (SIT.chestDepth, chestDrop)
  resetTail(tail, tailPivots, c); // never -0 (Hagrid); every link its built length
  // The folds (body refinement Task 5, R1/R3): each leg takes its state's fold
  // (a write only when the fold changes). A rig with folds no longer squashes a
  // folded leg, and roll drops its +-ROLL.tuck leg rotations (a walking stalk
  // swings the crouched legs at STALK_SWING of the walk's stride); a rig
  // without them (Hagrid) keeps today's lines.
  const f = /** @type {Record<string, readonly string[] | undefined>} */ (FOLD_BY_STATE)[state];
  const own = /** @type {Record<string, Readonly<Record<number, string>> | undefined>} */ (FOLD_LEG)[state];
  const ff = f ? f[0] : 'stand', fh = f ? f[1] : 'stand';
  if (own) legs.forEach((/** @type {THREE.Object3D} */ leg, /** @type {number} */ i) => applyFold(leg, own[i] ?? (i < 2 ? ff : fh)));
  else { applyFold(legs[0], ff); applyFold(legs[1], ff); applyFold(legs[2], fh); applyFold(legs[3], fh); }
  const folds = !!legs[0].userData.folds, trot = walking && (state === 'follow' || state === 'shake') && folds ? trotShare(moveSpeed) : -1; // -1: today's gait

  // ear twitches: brief, occasional, alternating
  const twitchWindow = Math.sin(bt * 0.37) > 0.965 ? 1 : 0;
  const twitch = twitchWindow * Math.max(0, Math.sin(bt * 9)) * 0.3;
  earL.rotation.z = 0.22 + twitch;
  earR.rotation.z = -0.22 - (twitchWindow ? 0 : Math.max(0, Math.sin(bt * 9 + 2)) * (Math.sin(bt * 0.53) > 0.97 ? 0.3 : 0));

  // Hagrid fights like a hen (henfight.js): his own fight poses, nothing below.
  if (cat.userData.breed === 'hagrid' && isHenFightState(state)) { poseHen(cat, state, t, reducedMotion); return; }
  if (jumpPose && folds && (state === 'pounce' || state === 'land')) return jumpPose(cat, state, jump, t, reducedMotion, c); // the jump (cat/jumppose.js)

  // Swimming and wading (Task 5). Each writes its parts and returns before the
  // generic gait. waterlook.js sinks the whole group so the water hides the
  // rest; these only shape what shows above it.
  if (state === 'wade') {
    // Sketch C: belly-deep, high careful steps. A cat with folds picks her paws up one at a time (cat/wadepose.js); Hagrid keeps the old stride.
    if (folds) wadePose(cat, t, moveSpeed, reducedMotion, hy);
    else {
      if (walking) {
        const freq = walkGait(legs, t, moveSpeed, 0.7, 1.5, 0.75);
        if (!reducedMotion) { body.position.y += Math.abs(Math.sin(t * freq)) * 0.028; body.rotation.z = Math.sin(t * freq * 0.5) * 0.03; }
      }
      head.position.y = hy + 0.03; head.rotation.x = -0.08;
    }
    tail.rotation.x = -1.0; // held up out of the water; stepping, it sways quicker than standing (wadepose.js)
    const sway = walking ? 0.1 + moveSpeed * 0.03 : 0.16;
    for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y += Math.sin(bt * (folds && walking ? WADE.tailRate : 2.6) - i * 0.65) * sway;
    return;
  }

  if (state === 'swim') {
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

  if (state === 'shake') {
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

  if (state === 'nap') {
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

  if (state === 'stretch') {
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

  if (state === 'groom') {
    if (folds) {
      // The raised paw is the front right leg's own fold (limbs.js FOLDS.lick,
      // applied above); the head comes down to it (torso.js GROOM).
      head.rotation.set(GROOM.rot[0], GROOM.rot[1], GROOM.rot[2]);
      head.position.set(hx, hy + GROOM.head[0] + Math.sin(t * 7) * GROOM.lick, hz + GROOM.head[1]); // little licks
    } else {
      head.rotation.set(0.5, 0.65, 0.1);
      head.position.y = hy - 0.06 + Math.sin(t * 7) * 0.02; // little licks
      legs[1].rotation.x = -1.15; // raised front paw
    }
    tail.rotation.x = -0.35 + c;
    for (const p of tailPivots) p.rotation.y = Math.sin(bt * 1.6) * 0.12;
    return;
  }

  if (state === 'requestPet' || state === 'perch') {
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
  if (state === 'sniff') {
    const rl = cat.userData.restKind ? restHead(cat.userData.restKind, cat.userData.restT ?? t, reducedMotion) : null; // at water or food: the lap or the nibble (cat/restlook.js)
    head.position.set(hx, hy - 0.18 + (rl ? rl.dy : 0), hz - 0.06 + (rl ? rl.dz : 0));
    head.rotation.set(rl ? 0.6 + rl.rx : 0.6 + Math.sin(t * 10) * 0.04, 0, rl ? rl.rz : 0); // snuffling
  }

  if (state === 'stalk') {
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

  if (state === 'pounce') {
    body.scale.set(bsx * 0.94, bsy * 0.83, bsz * 1.15); // stretched mid-leap
    body.position.y = base.bodyY + 0.02;
    legs[0].rotation.x = 0.8;
    legs[1].rotation.x = 0.8;
    legs[2].rotation.x = -0.8;
    legs[3].rotation.x = -0.8;
    tail.rotation.x = -0.2 + c; // c = 0: a straight tail
    return;
  }

  if (state === 'scared') {
    body.position.y = base.bodyY - 0.06;
    tail.rotation.set(-1.35, 0, 0);
    for (const p of tailPivots) p.rotation.y = 0.35; // tucked
    earL.rotation.z = 0.6;
    earR.rotation.z = -0.6;
  }

  if (state === 'cross') {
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
  if (state === 'swipe') {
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

  if (state === 'backUp') {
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

  if (state === 'rearUp') {
    const sw = Math.sin(t * REAR_UP.swatFreq) * REAR_UP.swatAmp;
    legs[0].rotation.x = REAR_UP.swat + sw;
    legs[1].rotation.x = REAR_UP.swat - sw;
    head.rotation.x = REAR_UP.headTip;
    tail.rotation.set(REAR_UP.tailRotX, 0, 0);
    earL.rotation.z = REAR_UP.earPin;
    earR.rotation.z = -REAR_UP.earPin;
    return;
  }

  if (state === 'flinch') {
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

  if (state === 'pinned') {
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

  if (state === 'pinning') {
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

  if (state === 'roll') {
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

  if (state === 'arch') {
    // Falls through to the tail chain below, lashing like 'cross'.
    body.position.y = base.bodyY + ARCH.bodyLift;
    body.scale.set(bsx * ARCH.bodyScale[0], bsy * ARCH.bodyScale[1], bsz * ARCH.bodyScale[2]);
    body.rotation.y = ARCH.bodyYaw;
    head.position.set(hx, hy - ARCH.headDrop, hz);
    head.rotation.x = ARCH.headTip;
    earL.rotation.z = ARCH.earPin;
    earR.rotation.z = -ARCH.earPin;
  }

  if (state === 'land') {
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

  if (state === 'stalk' && folds) creepPose(cat, t, moveSpeed, reducedMotion, STALK_SWING * stalkReach(base)); // the hunting creep (cat/stalkcreep.js)
  else if (walking) {
    // (the stalk's low creep is cat/stalkcreep.js; a rig without folds (Hagrid) keeps today's full swing)
    const freq = walkGait(legs, t, moveSpeed);
    const ph = trot < 0 ? t * freq : walkTrot(cat, t, moveSpeed, trot); // her walk and trot (gait.js): the legs re-timed, leaned in
    if (!reducedMotion) {
      body.position.y += trot < 0 ? Math.abs(Math.sin(ph)) * 0.028 : gaitBob(ph, trot);
      body.rotation.z = Math.sin(t * freq * 0.5) * 0.03;
    }
  } else if (state === 'follow') {
    body.scale.y += Math.sin(bt * 1.8) * 0.012; // breathing
    if (folds) settleLegs(cat, t); // just stopped: the legs settle (gait.js)
  }

  // lively lagged tail chain
  const sway = walking ? 0.1 + moveSpeed * 0.03 : 0.16;
  const raisedTailX = state === 'scared' ? -1.35 : state === 'cross' ? CROSS.tailRotX : state === 'arch' ? ARCH.tailRotX : base.tailRotX;
  tail.rotation.x = raisedTailX + Math.sin(bt * 2.1) * 0.08;
  // The cross lash. reducedMotion is honoured the same way the walk cycle
  // honours it — the exaggeration is dropped and the ordinary sway remains,
  // so the pose still reads without a fast whipping element on screen. (In
  // practice only main.js's own-cat call site ever passes reducedMotion;
  // strays never do. This is here so the flag stays true for the player's
  // cat if a future caller ever poses it 'cross'.)
  const lashing = (state === 'cross' || state === 'arch') && !reducedMotion;
  const lashFreq = lashing ? CROSS.lashFreq : 2.6;
  const lashSway = lashing ? sway * CROSS.lashScale : sway;
  for (let i = 0; i < tailPivots.length; i++) {
    tailPivots[i].rotation.y += Math.sin(bt * lashFreq - i * 0.65) * lashSway;
  }
  // The walking carriage (TAIL_S), on a rig with the resting curl (not Hagrid).
  if (state === 'follow' && c && moveSpeed > 0) {
    const w = Math.min(1, moveSpeed / TAIL_S_SPEED);
    for (let i = 0; i < tailPivots.length; i++) {
      tailPivots[i].rotation.x = -c + (TAIL_S[i] + TAIL_HOOK_X[i] + c) * w;
      // in a follow, rotation.y here is the plain sway the loop above wrote
      tailPivots[i].rotation.y = tailPivots[i].rotation.y * (1 - TAIL_SWAY_DAMP[i] * w) + TAIL_HOOK_SIDE * TAIL_HOOK[i] * w; // the question mark (TAIL_HOOK)
    }
  }
  // The stalking carriage (STALK_CARRIAGE), on a rig with the resting curl.
  if (state === 'stalk' && base.tailCurl) {
    const SC = STALK_CARRIAGE, TW = SC.twitch;
    // (the root keeps the generic chain's tilt and slow bob, written above)
    const fast = reducedMotion ? 0 : Math.max(0, Math.sin(bt * TW.slow)) * Math.sin(bt * TW.freq);
    const side = TW.amp * fast + TW.flick * Math.sin(bt * TW.flickFreq);
    for (let i = 0; i < tailPivots.length; i++) {
      tailPivots[i].rotation.x = SC.pivotX[i];
      tailPivots[i].rotation.y = tailPivots[i].rotation.y * SC.swayKeep[i] + TW.share[i] * side;
    }
    tailPivots[tailPivots.length - 1].rotation.x -= TW.lift * Math.abs(fast); // the tip lifts as it flicks
  }
}
