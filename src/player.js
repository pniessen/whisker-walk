import { climbArcOffset } from './climbarc.js';
import * as THREE from 'three';
import { bus } from './events.js';
import { CAT_LOOK_Y } from './cat/model.js';
import { cameraOffset, moveDirection, moveVector, viewForward, moveKeyHeld, isLetterMoveKey } from './catcam.js';
import { isStalkMag } from './touchinput.js';
import { hasSkill } from './skills.js';
import { waterClearance, nearestDry, shallowExcess, nearestShallow } from './world/builder.js';
import { createWaterState, stepWaterState, WADE_SPEED, SHAKE_PACE } from './waterstate.js';
import {
  DEFAULT_ZOOM_STEP, ZOOM_STEPS, MIN_CAMERA_Y, cameraPullScale, cameraClearFraction, CAM_CEIL_CLEAR, MIN_CAM_DIST, clampZoomStep, easeZoomLevel, zoomView, caveView, CAVE_VIEW,
} from './camzoom.js';
import { FLAT_GROUND, MAX_PATH_GRADE, standOn } from './ground.js';
import { underCeiling } from './caves.js';
import { headBoxIn } from './cat/headbox.js';

// You ARE the cat: arrows move the cat avatar at its breed's pace, the camera
// follows behind/above with mouse-orbit, and the cat stays centered on screen.

export const CAT_RADIUS = 0.35;
// No soft bumps (people): the default, one frozen list shared.
const NO_BUMPS = /** @type {{ x: number, z: number, r: number }[]} */ (/** @type {unknown} */ (Object.freeze([])));

// ---- her points for the soft bumps (rulings R28-R30) --------------------------
// The bumps keep four points of her out of each circle, each pushed as a
// collider pushes her middle (a slide, never a shove): her middle by
// r + CAT_RADIUS, her head's middle by r + her head's half width, and each
// end of her body by r + her body's radius. The head and the body are where
// her pose has them now (a stalk or a sniff carries her head forward), turned
// as she turns this frame. Her head's box (cat/headbox.js, as the head
// scratch reads it) is measured once per head part, in its own frame; on the
// ground only its width and depth count, which a hat leaves alone (a tall hat
// would otherwise hold her further from the person's hand). The body's box
// is measured once per body part.
const HEAD_BOX = new WeakMap(); // head part -> [cx, cy, cz, half width (m)] (head frame)
const BODY_BOX = new WeakMap(); // body part -> its geometry's box
const _box = new THREE.Box3();
const _pt = new THREE.Vector3();
const _sc = new THREE.Vector3();
const _q = new THREE.Quaternion();
// her points as offsets from her middle (x, z) and their own radius, filled per frame
const PTS = new Float64Array(12);
let nPts = 1;
// her points are looked at only with a circle this near her middle (m, past
// its r): her head's and her body's ends' reach is under 1 m for every cat
const BUMP_NEAR = 1.5;

function headBoxOf(parts) {
  const head = parts.head;
  let hb = HEAD_BOX.get(head);
  if (hb) return hb;
  headBoxIn(parts, _box);
  head.matrixWorld.decompose(_pt, _q, _sc);
  const half = Math.max(_box.max.x - _box.min.x, _box.max.z - _box.min.z) / 2;
  const rLoc = Math.max(_box.max.x - _box.min.x, _box.max.y - _box.min.y, _box.max.z - _box.min.z) / 2;
  hb = [(_box.min.x + _box.max.x) / 2, _box.max.y - rLoc, (_box.min.z + _box.max.z) / 2, half * Math.max(_sc.x, _sc.y, _sc.z)];
  HEAD_BOX.set(head, hb);
  return hb;
}

function bodyBoxOf(body) {
  let bb = BODY_BOX.get(body);
  if (bb) return bb;
  const g = body.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  bb = g.boundingBox.clone();
  BODY_BOX.set(body, bb);
  return bb;
}

// one point of hers (world x, z, own radius) into PTS, as an offset from her
// middle (ptX/ptZ) turned by this frame's turn (ptC, ptS)
let ptX = 0, ptZ = 0, ptC = 1, ptS = 0;
function put(x, z, r) {
  const ox = x - ptX, oz = z - ptZ;
  PTS[nPts * 3] = ox * ptC + oz * ptS;
  PTS[nPts * 3 + 1] = -ox * ptS + oz * ptC;
  PTS[nPts * 3 + 2] = r;
  nPts++;
}

// Fills PTS for this frame: her middle, then (when she has the parts) her
// head's middle and her body's two ends, as offsets from her middle turned
// to `yaw`, the heading she takes this frame.
function catPoints(cat, yaw) {
  PTS[0] = 0; PTS[1] = 0; PTS[2] = CAT_RADIUS;
  nPts = 1;
  const parts = cat.userData?.parts;
  if (!parts?.head || !parts?.body) return;
  // her matrices as she stands now (before this frame's turn): only near a
  // person, so a walk elsewhere pays nothing
  cat.updateMatrixWorld(true);
  ptX = cat.position.x; ptZ = cat.position.z;
  const turn = yaw - cat.rotation.y;
  ptC = Math.cos(turn); ptS = Math.sin(turn);
  const hb = headBoxOf(parts);
  _pt.set(hb[0], hb[1], hb[2]).applyMatrix4(parts.head.matrixWorld);
  put(_pt.x, _pt.z, hb[3]);
  // the body's capsule (as the people kit has it): along the box's longest
  // side, as wide as the larger of the other two, its ends a radius in
  const bb = bodyBoxOf(parts.body);
  const e = parts.body.matrixWorld.elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
  const hx = ((bb.max.x - bb.min.x) / 2) * sx, hy = ((bb.max.y - bb.min.y) / 2) * sy, hz = ((bb.max.z - bb.min.z) / 2) * sz;
  let half, rad, col, len;
  if (hz >= hx && hz >= hy) { half = hz; rad = Math.max(hx, hy); col = 8; len = sz; }
  else if (hx >= hy) { half = hx; rad = Math.max(hy, hz); col = 0; len = sx; }
  else { half = hy; rad = Math.max(hx, hz); col = 4; len = sy; }
  _pt.set((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).applyMatrix4(parts.body.matrixWorld);
  const k = Math.max(0, half - rad) / (len || 1);
  put(_pt.x + e[col] * k, _pt.z + e[col + 2] * k, rad);
  put(_pt.x - e[col] * k, _pt.z - e[col + 2] * k, rad);
}

// The camera's pitch at the start of a walk (radians).
export const DEFAULT_PITCH = 0.18;
// The highest the camera may be pitched up over the cat (radians).
export const PITCH_MAX = 0.85;
// Camera pull-in tuning (see stepPull in createPlayer).
const PULL_IN_SPEED = 12; // metres per second, at most
const PULL_OUT_SPEED = 6; // metres per second, at most: letting go is gentler
const PULL_HOLD = 0.3; // seconds
// Gorge part 1 (R8): on raised ground the camera always looks at least this
// far ahead of itself horizontally, so a camera pressed right over her head
// at a cliff foot never looks straight down (see placeCameraOnGround).
const MIN_LOOK_RUN = 0.1; // metres
const UP = new THREE.Vector3(0, 1, 0);
// The Reef's float (milestone R1): the held kick eases to its rise speed over FLOAT_EASE seconds; the camera sits at `dist` metres (default step) and
// follows `follow` of the float height. Floor clamp: the camera never lower than the seabed + MIN_CAMERA_Y (0.5, above the plan's 0.4).
const FLOAT_EASE = 0.2;
const FLOAT_CAM = Object.freeze({ dist: 4.0, follow: 0.6 });
// Gorge part 3 (C4): how fast the cave view eases in under a ceiling and back
// out once she is out, as a linear rate of the 0..1 blend per second. Going
// out waits PULL_HOLD first, so stepping back and forth over a mouth does not
// pump the camera; and the blend is slowed further so the view moves at no
// more than PULL_IN_SPEED metres a second going in and PULL_OUT_SPEED coming
// out (rulings C-F6, C-F7).
const CAVE_IN_RATE = 3;
const CAVE_OUT_RATE = 1.5;

// Screen-space touch vector {x, z, mag} -> camera-relative world direction,
// rotated by yaw exactly like moveDirection does for keys. Because
// joystickVector already clamps magnitude into x/z, the rotated vector's
// length stays equal to mag, so target speed scales with it for free.
// Gorge part 1 (R6): the target speed going straight up a 1-in-3 path is
// this much slower; gentler slopes scale with their grade, and level ground
// and downhill are unchanged.
export const UPHILL_SLOW = 0.15;
// Reused every frame for ground.gradient, so the hot path allocates nothing.
const slopeScratch = { x: 0, z: 0 };

function touchDirection(vec, yaw) {
  return new THREE.Vector3(vec.x, 0, vec.z).applyAxisAngle(UP, yaw);
}

// Zoomies tuning. Two knobs, both baselined at exactly today's behaviour:
//
//  - chargeTime — seconds of accumulated full-speed running before `zooming`
//    engages. 1.5s is the shipped number.
//  - holdTime  — seconds of NOT-running that the charge survives before it is
//    wiped. 0 is the shipped number, i.e. any stop, stalk or freeze resets
//    instantly (see the reset branch below: with holdTime 0 the very first
//    non-running frame resets, exactly as the old unconditional reset did).
export const ZOOM_CHARGE_TIME = 1.5;
export const ZOOM_HOLD_TIME = 0;

// v18 "Cat Skills" — Long Zoomies.
//
// SPEC DISCREPANCY, recorded rather than papered over. The spec's traversal
// table says "Zoomies charge runs 2.5s (from 1.5s)", which reads the 1.5
// constant as the DURATION of the zoomies burst. It is not: 1.5 is the
// charge-UP threshold, and a burst, once engaged, runs for as long as the
// player keeps running — there is no duration to lengthen. Taken literally,
// 1.5 → 2.5 would make the charge-up 67% slower, i.e. a straight nerf, which
// contradicts both the ability's own catalog text ("Your zoomies charge runs
// much longer and recharges faster", src/skills.js) and the spec's locked
// design decision that "abilities make things easier and faster".
//
// So the two halves of the ability are mapped onto the two knobs that
// actually exist, keeping the spec's 2.5 and making both halves a buff:
//
//  - "runs much longer" → the charge now survives 2.5s of not-running, so a
//    corner, a stumble into a collider, or a brief scare no longer throws the
//    whole run away; the zoom picks straight back up.
//  - "recharges faster"  → the charge-up threshold drops 1.5s → 0.9s.
export const LONG_ZOOM_CHARGE_TIME = 0.9;
export const LONG_ZOOM_HOLD_TIME = 2.5;

export const BASE_ZOOM_TUNING = Object.freeze({ chargeTime: ZOOM_CHARGE_TIME, holdTime: ZOOM_HOLD_TIME });
const LONG_ZOOM_TUNING = Object.freeze({ chargeTime: LONG_ZOOM_CHARGE_TIME, holdTime: LONG_ZOOM_HOLD_TIME });

// zoomTuning(state) → the tuning for one save. `state` is the raw save
// object and every read goes through hasSkill, which is total over any input
// (see src/skills.js's hostile-state preamble), so a null/garbage state
// yields the baseline tuning rather than throwing.
export function zoomTuning(state) {
  return hasSkill(state, 'long-zoomies') ? LONG_ZOOM_TUNING : BASE_ZOOM_TUNING;
}

// Per-field coercion with a baseline fallback, so a partially-built tuning
// object (or a NaN out of some future UI slider) degrades to today's number
// instead of poisoning every comparison — `time >= NaN` is false forever,
// which would silently delete the zoomies.
function tuningField(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
}

// Pure zoomies state machine. `active && !stalking && speedRatio > 0.85 &&
// speedFactor > 0` (full-speed running, not stalking, not frozen) charges
// for `chargeTime` of accumulated time, then flips to `zooming`. A stop,
// stalk or freeze starts draining a hold window; once `holdTime` of
// not-running has accumulated the charge is wiped, so no charge carries over
// and a jittery input can't "bank" partial charge beyond the window.
//
// With the baseline holdTime of 0 the first non-running frame resets — the
// behaviour this function shipped with — and callers that pass no tuning at
// all get exactly that.
//
// Two extra state fields, both absent from the plain
// `{ charging: false, zooming: false, time: 0 }` literals in createPlayer's
// reset paths (hence the ?? defaults below):
//
//  - `idle`   — seconds of not-running accumulated so far in the hold window.
//  - `banked` — "was zooming when the hold window opened". `zooming` itself
//    goes FALSE the instant the cat stops, even inside the hold window,
//    because main.js drives the 77° FOV widening and the sparkle trail
//    straight off player.zooming: leaving it true would leave a stationary
//    cat wearing a wide-angle lens and dribbling sparkles for 2.5s. `banked`
//    is what actually survives the pause, and it snaps the zoom back on the
//    first running frame instead of making the player re-charge.
//
// speedFactor gates the running condition directly (rather than leaving
// freeze-detection to speedRatio alone) because speedRatio's denominator is
// `pace * speedFactor || 1` — when speedFactor is 0 that denominator falls
// back to 1, so residual velocity from before a freeze can push speedRatio
// past 0.85 and falsely read as "still running". Requiring speedFactor > 0
// here makes the reset correct regardless of whether a given freeze call
// site (e.g. a puddle balk) remembers to also call player.halt().
export function zoomState(prev, dt, { active, stalking, speedRatio, speedFactor = 1, chargeTime, holdTime } = /** @type {any} */ ({})) {
  const charge = tuningField(chargeTime, ZOOM_CHARGE_TIME);
  const hold = tuningField(holdTime, ZOOM_HOLD_TIME);
  const running = active && !stalking && speedRatio > 0.85 && speedFactor > 0;
  if (!running) {
    const idle = (prev.idle ?? 0) + Math.max(dt, 0);
    if (idle >= hold) return { charging: false, zooming: false, time: 0, idle: 0, banked: false };
    return {
      charging: false,
      zooming: false,
      time: prev.time,
      idle,
      banked: !!(prev.zooming || prev.banked),
    };
  }
  const time = prev.time + dt;
  const zooming = prev.zooming || !!prev.banked || time >= charge;
  return { charging: !zooming, zooming, time, idle: 0, banked: false };
}

// ---------------------------------------------------------------------------
// v18 CF-9a — the pounce hop arc, and Spring Paws' half of it.
//
// WHAT WAS MISSING. Spring Paws ships as two promises: "your pounce jump goes
// markedly higher" and "you can reach perches a longer hop away". Only the
// second one existed — climbing.js's SPRING_PAWS_CLIMB (1.6 -> 2.2) is the
// perch budget and it works. The first one had nothing behind it at all:
// pounce() below was a purely horizontal velocity lunge (dir.setY(0)), and
// avatar.position.y was pinned to api.perchY every single frame, so the game
// had no vertical movement of any kind for an ability to make "higher".
//
// WHY THIS IS FEEL AND NOT RULE. The hop is a RENDER offset added on top of
// api.perchY; it never writes perchY and nothing reads it back. That is not
// tidiness, it is the only safe shape:
//
//   * player.js's collider push is skipped whenever perchY !== 0 (a perched
//     cat stands on the very collider that would shove it off). A hop stored
//     in perchY would switch the push off for its whole duration and let a
//     pouncing cat sail through buildings.
//   * main.js feeds perchY to goldMice.checkFind, which matches within 0.9
//     vertically — a 0.9m hop stored in perchY would silently change which
//     golden mice a pounce can find.
//   * game/interactions.js reads perchY as "the height I am climbing FROM"
//     for the entire perch-chain rule (bestPerch/canReach).
//
// So a hop can never acquire a perch, can never find a mouse, and can never
// unlock a chain step. The arc is what a pounce LOOKS like; climbBudget stays
// the sole authority on what a cat can get on top of.
//
// THE TWO NUMBERS.
//
// POUNCE_HOP_TIME = 0.3 is not a new timeline: it is exactly the pounce pose
// window that already exists (game/interactions.js sets session.pounceTime =
// 0.3 on the same press, and game/avatar.js fires the landing dust-poof,
// audio.landThump() and the 0.12s 'land' pose on the frame that timer
// expires). Both are driven off the same dt stream from the same press, so
// the paws touch down on the frame the thump plays. A hop that outlived the
// pose would land the cat after its own landing sound.
//
// BASE_POUNCE_HOP = 0.35 is CAT_RADIUS — the cat lifts by its own body's
// half-width. It is deliberately small because there is no jump today, so
// ANY baseline arc is a new feel for every existing player, and it is bounded
// by content rather than by taste: the lowest perch that ships anywhere in
// the game is the seaside overlook boulder at y 0.72, so a no-skill pounce
// visually tops nothing at all. The drama belongs to the earned ability.
//
// SPRING_PAWS_HOP = 0.9 is 2.6x the baseline, which is what makes "markedly
// higher" legible without a side-by-side comparison. Its ceiling comes from
// the same content argument, run the other way: 0.9 clears the only two
// ground-tier perches in the game (the 0.72 overlook boulder and the 0.75
// low perch) and stops well short of the next tier at 1.35. Those two are
// reachable from the ground under EVERY budget including the unskilled 1.6,
// so the taller arc never shows the cat sailing over something it is not
// allowed to stand on — and 0.9 is itself under 1.6, so even a baseline
// cat's climb rule out-promises the skilled cat's arc. The arc can never
// look like it should have landed on something canReach refused.
export const POUNCE_HOP_TIME = 0.3;
export const BASE_POUNCE_HOP = CAT_RADIUS; // 0.35 — the cat's own half-width
export const SPRING_PAWS_HOP = 0.9;

export const BASE_POUNCE_ARC = Object.freeze({ height: BASE_POUNCE_HOP, time: POUNCE_HOP_TIME });
const SPRING_POUNCE_ARC = Object.freeze({ height: SPRING_PAWS_HOP, time: POUNCE_HOP_TIME });
// A flat arc — reducedMotion, and the explicit "no hop" any caller can ask
// for. Kept as a real arc object rather than null so every path through
// pounce() takes the same shape.
export const FLAT_POUNCE_ARC = Object.freeze({ height: 0, time: POUNCE_HOP_TIME });

// pounceArc(state, { reducedMotion }) → the arc for one press.
//
// `state` is the raw save object and the only read goes through hasSkill,
// which is total over any input (see src/skills.js's hostile-state preamble),
// so a null/garbage state yields the baseline arc rather than throwing —
// exactly like zoomTuning above and climbBudget in climbing.js.
//
// reducedMotion flattens the arc entirely rather than shrinking it, which is
// the same treatment the setting already gets elsewhere: animator.js drops
// the walk body-bob outright and fx.js's burst returns without emitting. The
// hop is decoration on top of a pounce that is otherwise byte-identical —
// same lunge, same speed, same cooldown, same landing thump, same mid-air
// catch window — so removing it costs the player nothing but the bounce.
export function pounceArc(state, /** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
  if (reducedMotion) return FLAT_POUNCE_ARC;
  return hasSkill(state, 'spring-paws') ? SPRING_POUNCE_ARC : BASE_POUNCE_ARC;
}

// hopOffset(elapsed, arc) → metres to add to the rendered Y at `elapsed`
// seconds into the hop. Pure, so the whole arc is testable without a scene.
//
// The shape is the ballistic parabola 4u(1-u) rather than sin(pi*u): both
// peak at exactly `height` halfway through, but the parabola leaves and
// meets the ground at full vertical speed, which reads as a cat launching
// and landing. The sine eases out at both ends and reads as floating.
//
// It returns EXACTLY 0 (not an epsilon) at and past the end of the window,
// which is what lets update() below put the cat back on api.perchY with no
// drift — a hop always ends at the height it started.
export function hopOffset(elapsed, arc) {
  const height = tuningField(arc?.height, 0);
  const time = tuningField(arc?.time, POUNCE_HOP_TIME);
  if (height <= 0 || time <= 0) return 0;
  const u = elapsed / time;
  if (u <= 0 || u >= 1) return 0;
  return height * 4 * u * (1 - u);
}

// =============================================================================
// WATER IS SOLID — v20.
//
// Water in this game never carried a collider: the park pond, the seaside sea
// and the Docks canal were walk-over surfaces, which is why v18's CF-12 ruling
// descoped Sea Legs ("water becomes traversable at reduced speed" described
// traversal the player already had, minus speed — an ability that is a
// downgrade). v19 made the flip safe: every water body is declared as data in
// its area's `waters`, the content that sat in the drink was relocated, and
// test/water.test.js pins that nothing the player must reach is wet and that
// the dry land is one connected piece. This is the pass that makes CF-12's
// premise false.
//
// WHY ITS OWN PASS, NOT AN ENTRY IN `colliders`. That array is circles only
// ({x, z, r}) and is consumed by this loop and by world/spots.js. The seaside
// sea is an 80x140 rect; approximating it with circles would be dozens of
// them, wrong at the corners, and would drag world/spots.js along with it.
// Water also has semantics a collider does not: a swim capability makes it
// passable-but-slow, and `decks` (the seaside pier, the Docks' two bridges)
// punch dry holes straight through it. So it gets its own pass, reading the
// same footprint helpers scent.js already reads — waterGap/onDeck/inWater/
// nearestDry in world/builder.js. There is exactly one copy of that geometry.
//
// ONLY THE PLAYER IS PUSHED. Critters, stray cats, ghosts, remote co-walk
// pets and the thrown toy are bounds-only and stay that way: the park and
// Docks ducks paddle INSIDE the footprints deliberately and the seaside gulls
// spawn over the sea. Water going solid must not touch them. Remote co-walk
// cats LOOK wet (they wade and swim where they stand), but nothing moves them.
// (main.js floats a SETTLED yarn ball ashore, which is a fetchability fix —
// the ball still has no collision and still flies over the canal — see the
// note at that call.)
//
// SINCE SWIMMING, every cat wades: a footprint with a `shallow` width lets a
// cat without Sea Legs into the band that wide at its shore, and holds it at
// the band's inner line (pushIntoShallow). A footprint without one is still a
// wall (pushOutOfWater). src/waterstate.js says whether the cat is dry,
// wading or swimming.
// =============================================================================

// How far clear of the waterline a blocked cat is held. CAT_RADIUS is the same
// number the collider push uses (it stops the cat at c.r + CAT_RADIUS), so the
// cat's body stops at the water's edge rather than half in it, and the rule
// reads identically at a wall and at a shoreline. It is also what makes the
// push invisible in normal play: a cat walks ~5cm per frame, so the correction
// on the frame it reaches the edge is smaller than that.
const WATER_MARGIN = CAT_RADIUS;

// Fraction of the cat's pace it keeps while swimming.
//
// The binding constraint is CF-12's own principle: an ability must never be a
// downgrade, so swimming must always beat the dry detour it replaces. The
// worst detour in the game sets the ceiling — the Docks canal is 7m wide and
// spans the whole map, and from the east end of a bank the nearest bridge is
// 38m away, i.e. up to 76m of walking against 7m of water. At 0.55 that
// crossing costs the equivalent of 12.7 walked metres, so even the cheapest
// swim in the game wins by a factor of six; the number is therefore set by
// FEEL rather than by arithmetic. 0.55 is slow enough that water reads as
// water (the park pond's 14m takes ~8s at a mid breed's pace) and fast enough
// that no crossing outlasts a child's patience.
export const SWIM_SPEED = 0.55;

// canSwim(state) → may this save cross water?
//
// WIRED LIVE, NOT STUBBED. 'sea-legs' is not in src/skills.js's catalog yet —
// a second agent reinstates it — and hasSkill is total over any input, so an
// unknown id returns false and every save today is a non-swimmer. Reading it
// through hasSkill anyway is the CF-10 lesson: this project has twice shipped
// an ability fully built and inert because an activating argument was never
// passed. The moment the catalog gains the entry, this lights up with no edit
// here.
export function canSwim(state) {
  return hasSkill(state, 'sea-legs');
}

// isWalkableAt(area, x, z) -> may a grounded cat stand here?
//
// The predicate form of the three passes update() applies: inside the bounds,
// clear of every collider by c.r + CAT_RADIUS, and at least WATER_MARGIN from
// every water. Written next to them, from the same constants, so a rule added
// to one is added to both. `area` is the built area ({colliders, bounds,
// waters}). Used by the rival chase to pick a landing spot; update() keeps its
// push form (it needs to move the cat, not judge a point). Swimming is
// deliberately ignored: a landing in the water is never wanted.
export function isWalkableAt(area, x, z) {
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const b = area?.bounds;
  if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return false;
  for (const c of area?.colliders ?? []) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS) return false;
  }
  return waterClearance(area?.waters, x, z) >= WATER_MARGIN;
}

// waterSets(waters) -> { walls, wades }: the footprints split on `shallow > 0`.
// Cached per array identity, so pass the stable area.waters.
const WATER_SETS = new WeakMap();
export function waterSets(waters) {
  let sets = WATER_SETS.get(waters);
  if (!sets) {
    sets = { walls: waters.filter((w) => !(w.shallow > 0)), wades: waters.filter((w) => w.shallow > 0) };
    WATER_SETS.set(waters, sets);
  }
  return sets;
}

// isWadeableAt(area, x, z) -> may a cat WITHOUT Sea Legs end a frame here?
// Inside the bounds, clear of every collider, WATER_MARGIN clear of every
// footprint with no shallow width, and in the shallow band of the rest.
// A point pushed exactly onto the band's line is in the band: float rounding
// there (3.5 - 1.2 is not exactly 2.3) must not count as deep.
const WADE_EPS = 1e-9;
export function isWadeableAt(area, x, z) {
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const b = area?.bounds;
  if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return false;
  for (const c of area?.colliders ?? []) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS) return false;
  }
  const waters = area?.waters;
  if (!waters || waters.length === 0) return true;
  if (waterClearance(waterSets(waters).walls, x, z) < WATER_MARGIN) return false;
  return shallowExcess(waters, x, z) <= WADE_EPS;
}

// Her middle out of each collider in turn, to c.r + CAT_RADIUS from it (a
// slide, never a shove).
function pushOutOfColliders(pos, colliders) {
  for (const c of colliders) {
    const dx = pos.x - c.x;
    const dz = pos.z - c.z, min = c.r + CAT_RADIUS;
    if (dx >= min || dx <= -min || dz >= min || dz <= -min) continue; // hypot(dx, dz) >= max(|dx|, |dz|) >= min: out of reach, no square root
    const d = Math.hypot(dx, dz);
    if (d < min && d > 0.0001) {
      pos.x = c.x + (dx / d) * min;
      pos.z = c.z + (dz / d) * min;
    }
  }
}

// Push `pos` (a THREE.Vector3, mutated in place) out to WATER_MARGIN clear of
// every water; returns whether it had to.
//
// The test is the MARGIN, not the waterline — clearance < 0.35, not < 0 —
// which is the same continuous stand-off the collider push maintains (it fires
// at d < c.r + CAT_RADIUS, not on overlap). Ejecting only on penetration would
// make the shoreline buzz: a cat walking into the pond steps 5cm in, is thrown
// 35cm out, walks back in, four times a second. Holding it 0.35 clear instead
// means it arrives at the edge once and stops there, dead still.
//
// Module-level and mutating so the per-frame path allocates nothing:
// waterClearance is pure arithmetic over the footprints, and nearestDry —
// which does allocate its handful of escape candidates — runs ONLY on a frame
// where the cat is at the water's edge or in it.
function pushOutOfWater(pos, waters) {
  if (waterClearance(waters, pos.x, pos.z) >= WATER_MARGIN) return false;
  const dry = nearestDry(waters, pos.x, pos.z, WATER_MARGIN);
  pos.x = dry.x;
  pos.z = dry.z;
  return true;
}

// Pull `pos` (mutated) back to the inner line of the shallow band, or onto
// the nearer deck edge; returns whether it had to. No stand-off here: the band
// line is not a wall the cat's body meets, and nearestShallow is a fixed point
// on it, so a cat pressing into the deep stops on the line dead still.
const SHALLOW_SCRATCH = { x: 0, z: 0 };
function pushIntoShallow(pos, waters) {
  if (!(shallowExcess(waters, pos.x, pos.z) > 0)) return false;
  nearestShallow(waters, pos.x, pos.z, SHALLOW_SCRATCH);
  pos.x = SHALLOW_SCRATCH.x;
  pos.z = SHALLOW_SCRATCH.z;
  return true;
}

export function createPlayer(camera, canvas, /** @type {{ headless?: boolean }} */ { headless = false } = {}) {
  let yaw = 0;
  let pitch = DEFAULT_PITCH;
  let enabled = false;
  let avatar = /** @type {THREE.Object3D | null} */ (null);
  let pace = 3.5;
  // The walk's ground (src/ground.js). walk.js sets it once per walk, after
  // setAvatar, which resets it to FLAT_GROUND. camGround is what the camera
  // keeps out of (placeCameraOnGround): the walk's ground unless the area hands
  // the camera its own (the Old House: its floors without the furniture tops she
  // stands on, so a bookcase's end never snaps the view in; its walls sink).
  let ground = FLAT_GROUND;
  let camGround = FLAT_GROUND;
  const keys = new Set();
  const velocity = new THREE.Vector3();
  let touchMove = /** @type {{ x: number, z: number, mag: number } | null} */ (null); // {x, z, mag} | null — overrides keys when set
  // The yaw the stick is turned by, when it is not the camera's: the balance
  // walk (src/traversallive.js) holds it while a stick held off a crossing
  // keeps its world direction. null (the default) is the camera's yaw.
  let inputYaw = /** @type {number | null} */ (null);
  let touchEngaged = false;
  let touchMode = false; // set by main when a touch UI is active — gates click-to-lock
  let invertY = false; // settings.invertY — negates the pitch delta in both orbit paths below
  let zoom = { charging: false, zooming: false, time: 0 };
  // Long Zoomies tuning. Baseline until a walk-start call site hands us the
  // save (see setZoomTuning); NOT reset by setAvatar/disable, because the
  // ability is permanent and always-on — only the charge STATE resets.
  let zoomTune = BASE_ZOOM_TUNING;
  // v18 CF-9a hop state. `hopArc` non-null means "airborne"; `hopTime` is
  // seconds into that arc. Deliberately NOT folded into api.perchY — see the
  // pounceArc header. Unlike zoomTune (a permanent ability's tuning) this is
  // per-press STATE, so it resets everywhere the other per-walk state does:
  // setAvatar, disable and halt.
  let hopArc = /** @type {{ height: number, time: number } | null} */ (null);
  let hopTime = 0;
  // A perch climb drawn as a jump (climbarc.js): render offset on top of the logical position, never in perchY.
  let climb = /** @type {{ dx: number, dy: number, dz: number, dur: number, apex: number } | null} */ (null);
  let climbTime = 0;
  const climbOff = { x: 0, y: 0, z: 0 };
  // Sea Legs. Like zoomTune this is a PERMANENT ability's capability, not
  // per-walk state, so setAvatar and disable deliberately leave it alone —
  // walk.js sets it once per walk from the save.
  let swim = false;
  // Camera zoom (src/camzoom.js). camTarget is the whole step the player
  // chose; camLevel is the float the camera is actually at while it eases
  // there. camPull is the safety pull-in (camzoom.js's cameraPullScale),
  // eased too so walking past a house does not make the camera jump. Not
  // reset by setAvatar: walk.js sets the step at every walk start.
  let camTarget = DEFAULT_ZOOM_STEP;
  let camLevel = DEFAULT_ZOOM_STEP;
  let camPull = 1;
  let snapPull = true; // next update sets camPull outright instead of easing
  let pullHold = 0; // seconds the camera has wanted to move back OUT
  // Reused every frame so the camera path allocates nothing.
  const camView = { dist: 0, height: 0 };
  const camOff = new THREE.Vector3();
  // Moves the eased pull-in toward this frame's target.
  //  - In (a wall is in the way): eased quickly, but never faster than
  //    PULL_IN_SPEED metres of camera travel per second, so even a sudden
  //    change of target cannot make the camera jump.
  //  - Out: only after the target has wanted out for PULL_HOLD seconds in a
  //    row, then eased gently and capped at PULL_OUT_SPEED. Grazing the edge of a footprint therefore
  //    does not make the camera pump in and out.
  // reducedMotion and walk start (snapPull) take the target as-is.
  // The pull is a fraction: it never leaves [0, 1], and the caps divide by a
  // distance of at least MIN_CAM_DIST (both are no-ops for every legal view).
  function stepPull(cur, target, dt, dist) {
    if (reducedMotion || snapPull) {
      snapPull = false;
      pullHold = 0;
      return target;
    }
    const d = Math.max(dist, MIN_CAM_DIST);
    let next = cur;
    if (target >= cur) {
      pullHold += dt;
      if (pullHold >= PULL_HOLD) {
        const out = (target - cur) * (1 - Math.exp(-5 * dt));
        next = cur + Math.min(out, (PULL_OUT_SPEED * dt) / d);
      }
    } else {
      pullHold = 0;
      const eased = (target - cur) * (1 - Math.exp(-20 * dt));
      const cap = (PULL_IN_SPEED * dt) / d;
      next = cur + Math.max(eased, -cap);
    }
    return Math.min(1, Math.max(0, next));
  }
  // Gorge part 1 (R8): the rock pull, raised ground only. rockFrac is the
  // eased fraction of the look-to-camera segment the camera may use
  // (camzoom.js's cameraClearFraction). It snaps IN on the same frame (a camera
  // that lags is a camera seen through rock) and eases back OUT with the same
  // PULL_HOLD / PULL_OUT_SPEED rule as stepPull, in its own state. Reset by
  // setAvatar and wherever snapPull is set.
  let rockFrac = 1;
  let rockHold = 0;
  let snapRock = true;
  const rockLook = new THREE.Vector3();
  const rockWant = new THREE.Vector3();
  const rockTarget = new THREE.Vector3();
  function stepRock(cur, target, dt, dist) {
    if (reducedMotion || snapRock) {
      snapRock = false;
      rockHold = 0;
      return target;
    }
    if (target < cur) {
      rockHold = 0;
      return target;
    }
    rockHold += dt;
    if (rockHold < PULL_HOLD) return cur;
    const out = (target - cur) * (1 - Math.exp(-5 * dt));
    return cur + Math.min(out, (PULL_OUT_SPEED * dt) / dist);
  }
  // Runs after the flat camera lines, only when !ground.flat: puts the camera
  // on the look-to-wanted segment at the rock fraction, then keeps it
  // MIN_CAMERA_Y above the ground under it and CAM_CEIL_CLEAR below any
  // ceiling (validateGround keeps those two from crossing). Allocates nothing.
  function placeCameraOnGround(dt) {
    rockLook.copy(/** @type {THREE.Object3D} */ (avatar).position);
    rockLook.y += CAT_LOOK_Y + camLift;
    rockWant.copy(/** @type {THREE.Object3D} */ (avatar).position).add(camOff);
    const len = rockLook.distanceTo(rockWant);
    const f = cameraClearFraction(rockLook, rockWant, camGround);
    rockFrac = stepRock(rockFrac, f, dt, Math.max(len, 1e-6));
    camera.position.copy(rockWant).sub(rockLook).multiplyScalar(rockFrac).add(rockLook);
    // Never nearer than MIN_CAM_DIST to the look point. Where the rock is
    // nearer than that behind her (backed right up to a cliff foot), the
    // camera keeps the clear point's x, z and rises (or drops, if it was
    // below the look point) until it is MIN_CAM_DIST away. Going on along
    // the segment instead would put it inside the rock, and lifting it out
    // from there would be a jump onto the rock above; this is continuous with
    // the clear point at exactly MIN_CAM_DIST.
    if (rockFrac * len < MIN_CAM_DIST && len > MIN_CAM_DIST) {
      const hx = camera.position.x - rockLook.x;
      const hz = camera.position.z - rockLook.z;
      const v = Math.sqrt(Math.max(0, MIN_CAM_DIST * MIN_CAM_DIST - hx * hx - hz * hz));
      camera.position.y = rockLook.y + (camera.position.y < rockLook.y ? -v : v);
    }
    // Where the camera looks. Backed right up to a rim the clear point can sit
    // straight above the look point, and looking straight down is degenerate
    // (eye - target parallel to up): the picture would roll 180 degrees and
    // stop following the yaw. So the target slides forward (away from the
    // camera's side) just enough that the camera is always at least
    // MIN_LOOK_RUN behind it horizontally. Elsewhere the target is the look
    // point itself, so this joins on continuously.
    rockTarget.copy(rockLook);
    const ol = Math.sqrt(camOff.x * camOff.x + camOff.z * camOff.z);
    if (ol > 1e-9) {
      const bx = camOff.x / ol;
      const bz = camOff.z / ol;
      const run = (camera.position.x - rockLook.x) * bx + (camera.position.z - rockLook.z) * bz;
      if (run < MIN_LOOK_RUN) {
        rockTarget.x -= (MIN_LOOK_RUN - run) * bx;
        rockTarget.z -= (MIN_LOOK_RUN - run) * bz;
      }
    }
    const cx = camera.position.x;
    const cz = camera.position.z;
    const lo = camGround.y(cx, cz) + MIN_CAMERA_Y;
    if (camera.position.y < lo) camera.position.y = lo;
    const hi = camGround.ceil(cx, cz) - CAM_CEIL_CLEAR;
    if (camera.position.y > hi) camera.position.y = hi;
  }
  // Gorge part 3 (C4): 0 in the open, 1 under a ceiling; the zoom view eases
  // toward camzoom.js's CAVE_VIEW by it, and the view shown is exactly
  // caveView(zoom view, caveBlend), so it is never nearer than the cave view
  // itself (final review C1). Raised ground only. setAvatar resets it, and it
  // snaps (rather than eases) wherever snapPull is set.
  //  - caveHold: seconds she has been out while the blend is still up; the
  //    blend only eases out after PULL_HOLD of them in a row.
  //  - The blend's rate is CAVE_IN_RATE / CAVE_OUT_RATE, slowed further so
  //    the view moves at most PULL_IN_SPEED m/s going in and PULL_OUT_SPEED
  //    coming out (`full` is how far the whole blend moves the view), so even
  //    the far step glides. Under a ceiling a zoom press changes only the
  //    remembered step; it shows once she is out.
  let caveBlend = 0;
  let caveHold = 0;
  let snapCave = true;
  function stepCaveBlend(dt, full) {
    const p = /** @type {THREE.Object3D} */ (avatar).position;
    const target = underCeiling(ground, p.x, p.y, p.z) ? 1 : 0;
    if (reducedMotion || snapCave) {
      snapCave = false;
      caveHold = 0;
      return target;
    }
    if (target >= caveBlend) {
      caveHold = 0;
      const rate = full > 0 ? Math.min(CAVE_IN_RATE, PULL_IN_SPEED / full) : CAVE_IN_RATE;
      return Math.min(target, caveBlend + rate * dt);
    }
    caveHold += dt;
    if (caveHold < PULL_HOLD) return caveBlend;
    const rate = full > 0 ? Math.min(CAVE_OUT_RATE, PULL_OUT_SPEED / full) : CAVE_OUT_RATE;
    return Math.max(target, caveBlend - rate * dt);
  }
  // Writes the cave view into camView (raised ground only).
  function applyCaveView(dt) {
    const d = camView.dist;
    const h = camView.height;
    const full = Math.hypot(d - Math.min(d, CAVE_VIEW.dist), h - Math.min(h, CAVE_VIEW.height));
    caveBlend = stepCaveBlend(dt, full);
    caveView(camView, caveBlend, camView);
  }
  let reducedMotion = false;
  // The water state (src/waterstate.js): one object for the player's whole
  // life, reset in place by setAvatar, exposed as api.waterState.
  const waterState = createWaterState();
  // The Reef's float (milestone R1). floatLift is the height above the seabed (api.floatY); floatCfg is the place's row ({ max, rise, sink } from
  // placephysics.placeFloat, null everywhere else, so every other place never moves a byte); floatKick is the held kick button (pad A, touch).
  let floatLift = 0;
  let floatVel = 0;
  let floatKick = false;
  let floatCfg = /** @type {{ max: number, rise: number, sink: number } | null} */ (null);
  let floatRow = /** @type {{ floatMax: number, rise: number, sink: number } | null} */ (null); // the row setFloat was given (the Sealab puts the Reef's own back when she climbs out)
  let camLift = 0; // the part of the float the camera follows this frame
  function stepFloat(dt) {
    if (!floatCfg) return;
    const d = Math.max(dt, 0);
    const held = floatKick || keys.has('Space');
    const target = held ? floatCfg.rise : -floatCfg.sink;
    floatVel += (target - floatVel) * (1 - Math.exp(-d / FLOAT_EASE));
    floatLift += floatVel * d;
    if (floatLift <= 0) { floatLift = 0; if (floatVel < 0) floatVel = 0; }
    else if (floatLift >= floatCfg.max) { floatLift = floatCfg.max; if (floatVel > 0) floatVel = 0; }
  }

  const api = {
    locked: false,
    speedFactor: 1, // 0 while frozen by a scare; 1 normally
    perchY: 0,
    // The Reef's float height above the seabed (milestone R0: the placeholder, always 0; R1 implements the float). Read-only, never saved,
    // never written to perchY, cleared on perch, nap and walk end (setAvatar). Only the readers in test/reefseams.test.js's allow-list may read it.
    get floatY() {
      return floatLift;
    },
    // The kick button held now (pad A, touch, Space): a Reef mount rises while it is (world/reefridelive.js).
    get kickHeld() {
      return floatKick || keys.has('Space');
    },
    // True in a place with a float row (the Reef): the pounce hop does not run there, the kick button does the climbing.
    get canFloat() {
      return floatCfg !== null;
    },
    // The row the place's float was set from (what setFloat was last given), so a stage that switches the float off can put it back.
    get floatRow() {
      return floatRow;
    },
    // The place's float numbers ({ floatMax, rise, sink } or null), once per walk, after setAvatar.
    setFloat(row) {
      floatRow = row ?? null;
      floatCfg = row ? { max: row.floatMax, rise: row.rise, sink: row.sink } : null;
      floatLift = 0; floatVel = 0; floatKick = false;
    },
    // The kick button held or let go (pad A, the touch kick button); the keyboard's Space is read from the held keys.
    setKick(v) {
      floatKick = !!v;
    },
    // Back to the sand at once (a perch, a nap, a warm bubble's lift): the height and its speed go to 0.
    clearFloat() {
      floatLift = 0; floatVel = 0; floatKick = false;
    },
    // Written by update from the water state, read from where the cat stood at
    // the top of the frame:
    //   water    — 'dry' | 'wade' | 'swim';
    //   swimming — deep water only (Sea Legs);
    //   wading   — in the shallow band;
    //   inWater  — wading or swimming;
    //   shaking  — shaking itself dry after leaving the water;
    //   waterState — the state object itself (the same one every frame).
    water: 'dry',
    swimming: false,
    wading: false,
    inWater: false,
    shaking: false,
    waterState,
    setAvatar(cat, catPace) {
      avatar = cat;
      pace = catPace;
      ground = FLAT_GROUND;
      camGround = FLAT_GROUND;
      rockFrac = 1;
      rockHold = 0;
      snapRock = true;
      caveBlend = 0;
      caveHold = 0;
      snapCave = true;
      yaw = 0;
      pitch = DEFAULT_PITCH;
      velocity.set(0, 0, 0);
      api.perchY = 0;
      floatLift = 0; floatVel = 0; floatKick = false; floatCfg = null;
      touchMove = null;
      touchEngaged = false;
      inputYaw = null;
      zoom = { charging: false, zooming: false, time: 0 };
      hopArc = null;
      hopTime = 0;
      climb = null; climbOff.x = 0; climbOff.y = 0; climbOff.z = 0;
      Object.assign(waterState, createWaterState());
    },
    // Mid-walk resume: the heading the camera looks along, read for the note
    // and put back when the walk is picked up again (after setAvatar).
    viewYaw() {
      return yaw;
    },
    setViewYaw(v) {
      if (Number.isFinite(v)) yaw = v;
    },
    // Turn the stick by `v` instead of the camera's yaw; null (or anything
    // not finite) gives it back to the camera. setAvatar and disable reset it.
    setInputYaw(v) {
      inputYaw = Number.isFinite(v) ? v : null;
    },
    // Gorge part 1: the walk's ground. Call once per walk, after setAvatar.
    // The camera keeps out of it too, until setCameraGround says otherwise.
    setGround(g) {
      ground = g || FLAT_GROUND;
      camGround = ground;
    },
    // The ground the camera keeps out of (placeCameraOnGround): its rock pull,
    // its floor under the camera and its ceiling. Call after setGround; none:
    // the walk's own. It holds only until the next setGround or setAvatar,
    // which both put the camera back on the walk's ground (so a walk in an
    // area that names none never keeps an earlier walk's).
    setCameraGround(g) {
      camGround = g || ground;
    },
    forward() {
      return viewForward(yaw);
    },
    get position() {
      return avatar ? avatar.position : camera.position;
    },
    get speed() {
      return velocity.length();
    },
    get inputActive() {
      return moveKeyHeld(keys) || (!!touchMove && touchMove.mag > 0);
    },
    // The way the keys or the stick push right now, in the world: a new
    // Vector3, zero when nothing is held. (For a one-off question, such as
    // which side of a ride to get off: src/fairlive.js. Not for every frame.)
    inputDirection() {
      const turn = inputYaw ?? yaw;
      return touchMove ? touchDirection(touchMove, turn) : moveDirection(keys, turn);
    },
    // The stick or keys in screen space, before the camera turn, written into `out` (no allocation).
    // For the balance walk (src/traversallive.js), which turns the stick by its own held yaw.
    stickInput(out) {
      if (touchMove) {
        out.x = touchMove.x;
        out.z = touchMove.z;
        return out;
      }
      return moveVector(keys, out);
    },
    get stalking() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight') ||
        (!!touchMove && isStalkMag(touchMove.mag));
    },
    get engaged() {
      return api.locked || touchEngaged;
    },
    get zooming() {
      return zoom.zooming;
    },
    setTouchMove(vec) {
      touchMove = vec || null;
    },
    // v18 Long Zoomies. Call with the raw save state at walk start:
    //   player.setZoomTuning(zoomTuning(progression.state))
    // Passing nothing (or anything unusable) restores the baseline tuning, so
    // a caller that has not been threaded yet — and a save without the skill
    // — both get exactly today's 1.5s-charge / instant-reset zoomies.
    setZoomTuning(tuning) {
      zoomTune = tuning && typeof tuning === 'object' ? tuning : BASE_ZOOM_TUNING;
    },
    // v20 Sea Legs. Call with the raw save state at walk start:
    //   player.setSwim(canSwim(progression.state))
    // Passing nothing leaves the cat unable to swim, which is the shipped
    // behaviour for every save today — an un-threaded call site gets solid
    // water, never accidental swimming.
    setSwim(v) {
      swim = !!v;
    }, get canSwim() { return swim; }, // (the water hint, game/tips.js, goes by it)
    // Camera zoom step (camzoom.js). `instant` skips the ease — walk start
    // uses it so a walk never opens with the camera gliding out. Under
    // reducedMotion every change is instant.
    setCameraZoom(step, /** @type {{ instant?: boolean }} */ { instant = false } = {}) {
      camTarget = clampZoomStep(step);
      if (instant || reducedMotion) {
        camLevel = camTarget;
        snapPull = true;
        snapRock = true;
        snapCave = true;
      }
    },
    setReducedMotion(v) {
      reducedMotion = !!v;
    },
    // The step the camera is easing toward, and where it is now. Read by
    // tests; nothing in the game needs them.
    get cameraZoomStep() {
      return camTarget;
    },
    get cameraZoomLevel() {
      return camLevel;
    },
    // 0 in the open, 1 under a ceiling (C4); read by tests.
    get cameraCaveBlend() {
      return caveBlend;
    },
    // The eased safety pull-in, 0..1 (1 = no pull); read by tests.
    get cameraPull() {
      return camPull;
    },
    addOrbit(dx, dy) {
      yaw -= dx * 0.0045;
      pitch += (invertY ? -dy : dy) * 0.004;
      pitch = THREE.MathUtils.clamp(pitch, -0.25, PITCH_MAX);
    },
    setInvertY(v) {
      invertY = !!v;
    },
    setTouchEngaged(engaged) {
      const next = !!engaged;
      if (touchEngaged === next) return;
      touchEngaged = next;
      if (!headless) bus.emit('player:lockchange', { locked: api.engaged }); // a second cat must not speak for the first
    },
    setTouchMode(mode) {
      touchMode = !!mode;
    },
    // Metres the cat is currently rendered ABOVE api.perchY. 0 whenever the
    // paws are down. Read-only. avatar.js reads it (perchY + hopY is the base
    // y for the water look), and tests watch the arc through it.
    get hopY() {
      return hopOffset(hopTime, hopArc);
    },
    // Start drawing the cat `arc` (climbarc.js) behind where it was just put. The caller has already moved avatar.position.
    startClimb(arc) {
      climb = arc && arc.dur > 0 ? arc : null;
      climbTime = 0;
      climbOff.x = 0; climbOff.y = 0; climbOff.z = 0;
    },
    // Metres to add to where the cat is DRAWN (and the camera looks): never to avatar.position, which stays logical.
    get climbOffset() { return climbOff; },
    halt() {
      velocity.set(0, 0, 0);
      // "Stop" means stop in all three axes. This is what guarantees no
      // stuck-in-air state: every call site that yanks the cat somewhere
      // else mid-pounce already calls halt() — game/interactions.js's perch
      // branch (which teleports the cat onto a perch and sets perchY) and
      // the scuffle freeze — so neither can leave a live arc lifting the
      // cat off the perch it just landed on.
      hopArc = null;
      hopTime = 0;
    },
    // arc defaults to the no-skill hop rather than to a flat lunge: an
    // un-threaded call site should get the shipped FEEL and merely miss the
    // ability, never silently lose the feature the way CF-10a's four-argument
    // bestPerch call silently lost Spring Paws. Pass FLAT_POUNCE_ARC to opt
    // out on purpose.
    pounce(arc = BASE_POUNCE_ARC) {
      const dir = velocity.length() > 0.5 ? velocity.clone().setY(0).normalize() : viewForward(yaw);
      velocity.copy(dir.multiplyScalar(9));
      hopArc = arc && typeof arc === 'object' ? arc : BASE_POUNCE_ARC;
      hopTime = 0;
    },
    enable() {
      enabled = true;
    },
    disable() {
      enabled = false;
      keys.clear();
      floatKick = false; // a held kick does not outlive a pause (the pad or touch release may never arrive)
      touchMove = null;
      inputYaw = null;
      api.setTouchEngaged(false);
      zoom = { charging: false, zooming: false, time: 0 };
      hopArc = null;
      hopTime = 0;
      climb = null; climbOff.x = 0; climbOff.y = 0; climbOff.z = 0;
      if (!headless && document.pointerLockElement === canvas) document.exitPointerLock();
    },
    update(dt, colliders = [], bounds = /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number } | null} */ (null), waters = [], bumps = NO_BUMPS) {
      if (!enabled || !avatar) return;
      // Water rules only apply to a cat with its paws on the ground, and only
      // in an area that has water — every other area takes the `wet` read as
      // one length check and is byte-identical to before this existed.
      //
      // PERCHED CATS ARE EXEMPT, for exactly the reason they skip the collider
      // push below: a perched cat is standing ON something, snapped to that
      // object's own centre, and a push is what would shove it back off. The
      // exemption is safe because no perch in the game stands in water —
      // test/water.test.js asserts it for every area, alongside the
      // collectibles and the spawn — so this can never leave a cat marooned
      // over the drink. A cat that hops down INTO water lands with perchY back
      // at 0 and is pushed out on that same frame.
      const watered = api.perchY === 0 && (waters?.length ?? 0) > 0;
      // Two different questions, deliberately asked with two different tests.
      //
      // BLOCKED is the CAPABILITY, not the position: a cat with Sea Legs is
      // never pushed, anywhere, or the stand-off below would hold it 0.35
      // clear of the shore and it could never get IN. A cat without it is
      // pushed whether or not it is currently wet, because the push is what
      // keeps it dry, or in the shallow band.
      //
      // WADING AND SWIMMING are the position (src/waterstate.js): the pace
      // applies only while the cat is actually in the drink, read from where
      // it stands at the top of the frame so the pace and this frame's
      // movement agree.
      const blocked = watered && !swim;
      const st = stepWaterState(waterState, watered ? waters : null, avatar.position.x, avatar.position.z, dt);
      const swimming = st.mode === 'swim';
      const wading = st.mode === 'wade';
      api.water = st.mode;
      api.swimming = swimming;
      api.wading = wading;
      api.inWater = swimming || wading;
      api.shaking = st.shake > 0;
      // Ruling: zoomies stop in water. The charge is wiped on the frame the
      // cat goes in, and (below) running charges it only while dry.
      if (st.entered) zoom = { charging: false, zooming: false, time: 0 };
      if (floatCfg) {
        if (api.perchY !== 0) { floatLift = 0; floatVel = 0; } // never lifted off a perch
        else stepFloat(dt);
      }
      const turn = inputYaw ?? yaw;
      const dir = touchMove ? touchDirection(touchMove, turn) : moveDirection(keys, turn);
      // Gorge part 1 (R6): a little slower uphill. The grade is the slope of
      // the shape under the cat along the input direction (a finite
      // difference would read a cliff foot as a climb). Flat maps skip it.
      // Read before speedRatio: "full speed" uphill is the uphill pace, or
      // zoomies could never charge from a standstill on a ramp.
      let uphill = 1;
      if (!ground.flat) {
        const len = Math.sqrt(dir.x * dir.x + dir.z * dir.z);
        if (len > 0) {
          ground.gradient(avatar.position.x, avatar.position.z, slopeScratch);
          const grade = (slopeScratch.x * dir.x + slopeScratch.z * dir.z) / len;
          uphill = 1 - UPHILL_SLOW * THREE.MathUtils.clamp(grade / MAX_PATH_GRADE, 0, 1);
        }
      }
      // speedRatio must be read from velocity BEFORE the lerp below moves it
      // toward this frame's target — it reflects how close last frame's
      // actual speed already is to full pace, which is what "full-speed
      // running" (the zoomies charge condition) means.
      let targetSpeedDenom = pace * api.speedFactor;
      if (!ground.flat) targetSpeedDenom *= uphill;
      targetSpeedDenom = targetSpeedDenom || 1; // clamp away from 0 (speedFactor can be 0 while frozen)
      const speedRatio = velocity.length() / Math.max(Math.abs(targetSpeedDenom), 0.0001);
      zoom = zoomState(zoom, dt, {
        active: api.inputActive && !api.inWater,
        stalking: api.stalking,
        speedRatio,
        speedFactor: api.speedFactor,
        chargeTime: zoomTune.chargeTime,
        holdTime: zoomTune.holdTime,
      });
      // Swimming scales the TARGET speed, not speedFactor, so it composes with
      // the scare freeze (speedFactor 0) instead of fighting it. Wading and
      // the shake do the same.
      const waterPace = (swimming ? SWIM_SPEED : wading ? WADE_SPEED : 1) * (api.shaking ? SHAKE_PACE : 1);
      let zoomPace = (zoom.zooming ? pace * 1.55 : pace) * waterPace;
      if (!ground.flat) zoomPace *= uphill; // R6, read above
      const lerpFactor = zoom.zooming ? 1 - Math.pow(0.03, dt) : 1 - Math.pow(0.001, dt);
      velocity.lerp(dir.multiplyScalar(zoomPace * api.speedFactor), lerpFactor);
      // v18 CF-9a. Advance the hop BEFORE the Y write, so the offset applied
      // this frame is this frame's. hopOffset returns exactly 0 once the
      // window has passed, and clearing the arc on that same frame is what
      // makes the landing exact: the cat's rendered Y goes back to
      // api.perchY + 0, never to perchY + epsilon, and never accumulates
      // drift across repeated pounces.
      //
      // The Y write is the ONLY thing the hop touches. api.perchY is
      // untouched above and below, so the collider push, goldMice.checkFind
      // and the whole perch-chain rule all see exactly the height they saw
      // before this existed.
      let lift = 0;
      if (hopArc) {
        hopTime += Math.max(dt, 0);
        lift = hopOffset(hopTime, hopArc);
        // Clear on the WINDOW expiring — not on the offset reaching 0.
        // hopOffset is legitimately 0 at BOTH ends of the arc (it returns 0
        // for u <= 0 as well as u >= 1), so testing the offset cancels the
        // hop on any frame where hopTime is still 0 — which is exactly what
        // a dt of 0 leaves behind on the frame the hop began. dt comes from
        // THREE.Clock.getDelta(), and browsers clamp timer resolution for
        // Spectre mitigation (Firefox to 1ms by default), so two renders
        // inside one clock tick genuinely yield 0 and would have silently
        // eaten the pounce's bounce. Reading the duration through
        // tuningField keeps a garbage arc.time on the same fallback
        // hopOffset itself uses, so the two can never disagree about when
        // the window ends.
        if (hopTime >= tuningField(hopArc.time, POUNCE_HOP_TIME)) {
          hopArc = null;
          hopTime = 0;
          lift = 0;
        }
      }
      if (climb) {
        climbTime += Math.max(dt, 0);
        if (climbTime >= climb.dur) { climb = null; climbOff.x = 0; climbOff.y = 0; climbOff.z = 0; }
        else climbArcOffset(climb, climbTime, climbOff);
      }
      // Gorge part 1: where the step started, for the edge slide below.
      const px = avatar.position.x;
      const pz = avatar.position.z;
      avatar.position.addScaledVector(velocity, dt);

      // Skip collider push while perched (perchY > 0): a perched cat is
      // standing ON the object (car roof, crate, rooftop…), often snapped to
      // that very collider's own center, so this push is exactly what would
      // fight the perch and shove the cat back off it. Grounded cats
      // (perchY === 0) still get pushed out of every collider as before —
      // INCLUDING mid-hop, because the hop is a render offset and never
      // reaches perchY. A pouncing cat cannot pass through a wall.
      if (api.perchY === 0) {
        pushOutOfColliders(avatar.position, colliders);
        // The soft bumps (people): the same push, after the colliders, for
        // her middle and then her head and her body's ends (catPoints).
        if (bumps.length) {
          const bx0 = avatar.position.x;
          const bz0 = avatar.position.z;
          // her points only when a circle is near enough to reach one
          nPts = 1;
          PTS[2] = CAT_RADIUS;
          for (const c of bumps) {
            if (Math.abs(avatar.position.x - c.x) < c.r + BUMP_NEAR && Math.abs(avatar.position.z - c.z) < c.r + BUMP_NEAR) {
              catPoints(avatar, velocity.length() > 0.15 ? Math.atan2(velocity.x, velocity.z) + Math.PI : avatar.rotation.y);
              break;
            }
          }
          for (const c of bumps) {
            const dx = avatar.position.x - c.x;
            const dz = avatar.position.z - c.z;
            const d = Math.hypot(dx, dz);
            const min = c.r + CAT_RADIUS;
            if (d < min && d > 0.0001) {
              avatar.position.x = c.x + (dx / d) * min;
              avatar.position.z = c.z + (dz / d) * min;
            }
            for (let k = 1; k < nPts; k++) {
              const px = avatar.position.x + PTS[k * 3] - c.x;
              const pz = avatar.position.z + PTS[k * 3 + 1] - c.z;
              const pd = Math.hypot(px, pz);
              const reach = c.r + PTS[k * 3 + 2];
              if (pd < reach && pd > 0.0001) {
                const push = (reach - pd) / pd;
                avatar.position.x += px * push;
                avatar.position.z += pz * push;
              }
            }
          }
          // A bump that moved her may have pushed her into a collider (wedged
          // between a person and a wall): the colliders' push once more, so
          // a wall is never given up for a person. (Only then: a frame no
          // bump moved her is as it was.)
          if (avatar.position.x !== bx0 || avatar.position.z !== bz0) pushOutOfColliders(avatar.position, colliders);
        }
      }
      // The water pass. AFTER the collider push, so a cat shoved off a crate
      // into the pond by a collider is pulled straight back out on the same
      // frame rather than a frame later; BEFORE the bounds clamp, because
      // leaving the cat outside the map is worse than leaving it wet.
      //
      // Without Sea Legs, a footprint with no `shallow` is a wall
      // (pushOutOfWater) and the rest hold the cat in their shallow band
      // (pushIntoShallow). Skipped entirely for a cat that can swim. For the
      // walls, nearestDry does the work, which is what makes the stuck cases
      // fall out (nearestShallow is the same for the band): it is a fixed
      // point on dry ground, so a cat that is ALREADY in the
      // water when a walk starts, that lands there from a perch hop-down, or
      // that is pushed there by a collider, is out again on its first grounded
      // frame — no input required and no way to hold it under. A cat frozen in
      // a pond is worse than water that does not block.
      //
      // A POUNCING cat is grounded as far as this is concerned, because the
      // hop is a render offset that never touches perchY — the same rule the
      // collider push states one block up ("a pouncing cat cannot pass through
      // a wall"), and the right one here too: a lunge covers ~2.7m against a
      // 7m canal, so it could never clear water anyway. All an exemption would
      // buy is the cat landing in the middle of it.
      if (blocked) {
        pushOutOfWater(avatar.position, waterSets(waters).walls);
        pushIntoShallow(avatar.position, waters);
      }
      if (bounds) {
        avatar.position.x = THREE.MathUtils.clamp(avatar.position.x, bounds.minX, bounds.maxX);
        avatar.position.z = THREE.MathUtils.clamp(avatar.position.z, bounds.minZ, bounds.maxZ);
        // The clamp can itself put the cat back in the water where a footprint
        // overlaps the map edge — the seaside sea covers the whole eastern 11m
        // of the walkable bounds — so re-run the pass and re-clamp. Both
        // guards are cheap arithmetic and the allocating half only runs on a
        // frame that was BOTH clamped and wet, which no shipped area produces
        // (test/water.test.js sweeps every cell of all three maps). It is here
        // so a future area that puts water against its own edge cannot
        // reintroduce a trap.
        // Both pushes run (no short-circuit): either can be the one that moved it.
        const out = blocked && pushOutOfWater(avatar.position, waterSets(waters).walls);
        const into = blocked && pushIntoShallow(avatar.position, waters);
        if (out || into) {
          avatar.position.x = THREE.MathUtils.clamp(avatar.position.x, bounds.minX, bounds.maxX);
          avatar.position.z = THREE.MathUtils.clamp(avatar.position.z, bounds.minZ, bounds.maxZ);
        }
      }
      // Gorge part 1 (R3, R4). The edge slide runs LAST, after the collider
      // push, the water pass and the bounds clamp, so nothing can push the cat
      // over a rim after it. Then y: the ground under the cat, plus perchY
      // (metres above that ground), plus the hop. On flat maps this is
      // exactly the old `api.perchY + lift`, and nothing above reads y.
      if (ground.flat) {
        avatar.position.y = api.perchY + lift;
      } else {
        ground.slide(px, pz, avatar.position);
        avatar.position.y = standOn(ground, avatar.position) + api.perchY + lift; // the ground under her, noted as her floor on a stacked one (ground.js)
      }
      if (velocity.length() > 0.15) {
        avatar.rotation.y = Math.atan2(velocity.x, velocity.z) + Math.PI;
      }

      camLevel = easeZoomLevel(camLevel, camTarget, dt, reducedMotion);
      zoomView(camLevel, camView);
      if (floatCfg) camView.dist *= FLOAT_CAM.dist / ZOOM_STEPS[DEFAULT_ZOOM_STEP].dist; // under the sea the camera sits a little nearer (4.0 m at the default step)
      camLift = floatLift * FLOAT_CAM.follow; // the camera follows 60 percent of the float; the rest of a kick shows as the cat leaving the middle of the picture
      if (!ground.flat) applyCaveView(Math.max(dt, 0));
      cameraOffset(yaw, pitch, camView.dist, camView.height, camOff);
      // At or inside the default distance this is exactly 1, so the shipped
      // camera is untouched; beyond it the camera is kept out of buildings
      // and off the far side of the map edge (camzoom.js).
      const pull = cameraPullScale(avatar.position, camOff, camView.dist, colliders, bounds);
      camPull = stepPull(camPull, pull, Math.max(dt, 0), camView.dist);
      camOff.multiplyScalar(camPull);
      camOff.y += camLift; // the Reef: the camera rises with the float (0 everywhere else)
      camera.position.copy(avatar.position).add(camOff);
      camera.position.x += climbOff.x; camera.position.y += climbOff.y; camera.position.z += climbOff.z; // follow the DRAWN cat
      if (camera.position.y < MIN_CAMERA_Y) camera.position.y = MIN_CAMERA_Y;
      if (!ground.flat) placeCameraOnGround(Math.max(dt, 0));
      camera.lookAt(avatar.position.x + climbOff.x, avatar.position.y + climbOff.y + camLift + CAT_LOOK_Y, avatar.position.z + climbOff.z);
      if (!ground.flat) camera.lookAt(rockTarget);
    },
  };

  // headless (couch play's second cat): the same mover, no page listeners.
  if (headless) return api;

  canvas.addEventListener('click', () => {
    if (touchMode) return; // a touch UI handles engagement itself — don't fight it for pointer lock
    if (enabled && !api.locked) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    api.locked = document.pointerLockElement === canvas;
    if (!api.locked) keys.clear();
    // emit engaged (locked || touchEngaged), not raw locked: on desktop
    // touchEngaged is always false so this is identical, but it prevents a
    // stray pointer-lock event on a hybrid/touch device from contradicting
    // touch engagement (e.g. a lock loss while touch controls are active).
    bus.emit('player:lockchange', { locked: api.engaged });
  });
  document.addEventListener('mousemove', (e) => {
    if (!api.locked || !enabled) return;
    yaw -= e.movementX * 0.0024;
    pitch += (invertY ? -e.movementY : e.movementY) * 0.002;
    pitch = THREE.MathUtils.clamp(pitch, -0.25, PITCH_MAX);
  });
  document.addEventListener('keydown', (e) => {
    if (!enabled) return;
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    // W-A-S-D walk too, but never as part of a shortcut (Cmd-S, Ctrl-W…: the
    // browser may not send that letter's key-up, which would leave the cat
    // walking), and never while she is typing in a box.
    if (isLetterMoveKey(e.code)) {
      const tag = document.activeElement?.tagName || '';
      if (e.metaKey || e.ctrlKey || e.altKey || tag === 'INPUT' || tag === 'TEXTAREA') return;
    }
    keys.add(e.code);
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));

  return api;
}
