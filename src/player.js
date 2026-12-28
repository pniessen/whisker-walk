import * as THREE from 'three';
import { bus } from './events.js';
import { moveDirection, moveVector, viewForward, moveKeyHeld, isLetterMoveKey } from './catcam.js';
import { isStalkMag } from './touchinput.js';
import { hasSkill } from './skills.js';
import { waterClearance, shallowExcess, deckRise } from './world/water.js';
import { createWaterState, stepWaterState, WADE_SPEED, SHAKE_PACE } from './waterstate.js';
import { FLAT_GROUND, MAX_PATH_GRADE, walkOn } from './ground.js';
import { createCameraRig } from './playercamera.js';
import { CAT_RADIUS, WATER_MARGIN, waterSets, collidePass, stepFloat, stepClimb, floatApi } from './playermove.js';

// You ARE the cat: arrows move the cat avatar at its breed's pace, the camera
// follows behind/above with mouse-orbit, and the cat stays centered on screen.

export { CAT_RADIUS };
// No soft bumps (people): the default, one frozen list shared.
const NO_BUMPS = /** @type {{ x: number, z: number, r: number }[]} */ (/** @type {unknown} */ (Object.freeze([])));

// The camera's pitch at the start of a walk (radians).
export const DEFAULT_PITCH = 0.18;
// The highest the camera may be pitched up over the cat (radians).
export const PITCH_MAX = 0.85;
const UP = new THREE.Vector3(0, 1, 0);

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

function touchDirection(/** @type {import('./types/playerstep.js').TouchVec} */ vec, /** @type {number} */ yaw) {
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
export function zoomTuning(/** @type {unknown} */ state) {
  return hasSkill(state, 'long-zoomies') ? LONG_ZOOM_TUNING : BASE_ZOOM_TUNING;
}

// Per-field coercion with a baseline fallback, so a partially-built tuning
// object (or a NaN out of some future UI slider) degrades to today's number
// instead of poisoning every comparison — `time >= NaN` is false forever,
// which would silently delete the zoomies.
function tuningField(/** @type {unknown} */ v, /** @type {number} */ fallback) {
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
export function zoomState(/** @type {import('./types/playerstep.js').ZoomFlags} */ prev, /** @type {number} */ dt, { active, stalking, speedRatio, speedFactor = 1, chargeTime, holdTime } = /** @type {any} */ ({})) {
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
export function pounceArc(/** @type {unknown} */ state, /** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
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
export function hopOffset(/** @type {number} */ elapsed, /** @type {import('./types/playerstep.js').HopArc | null | undefined} */ arc) {
  const height = tuningField(arc?.height, 0);
  const time = tuningField(arc?.time, POUNCE_HOP_TIME);
  if (height <= 0 || time <= 0) return 0;
  const u = elapsed / time;
  if (u <= 0 || u >= 1) return 0;
  return height * 4 * u * (1 - u);
}

// The hop of the frame (see the pounce arc): advances `hop` ({ arc, time }) by dt and returns its offset (0 once it is over).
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
function stepHop(/** @type {{ arc: import('./types/playerstep.js').HopArc | null, time: number }} */ hop, /** @type {number} */ dt) {
  let lift = 0;
  if (hop.arc) {
    hop.time += Math.max(dt, 0);
    lift = hopOffset(hop.time, hop.arc);
    // Clear on the WINDOW expiring — not on the offset reaching 0.
    // hopOffset is legitimately 0 at BOTH ends of the arc (it returns 0
    // for u <= 0 as well as u >= 1), so testing the offset cancels the
    // hop on any frame where hop.time is still 0 — which is exactly what
    // a dt of 0 leaves behind on the frame the hop began. dt comes from
    // THREE.Clock.getDelta(), and browsers clamp timer resolution for
    // Spectre mitigation (Firefox to 1ms by default), so two renders
    // inside one clock tick genuinely yield 0 and would have silently
    // eaten the pounce's bounce. Reading the duration through
    // tuningField keeps a garbage arc.time on the same fallback
    // hopOffset itself uses, so the two can never disagree about when
    // the window ends.
    if (hop.time >= tuningField(hop.arc.time, POUNCE_HOP_TIME)) {
      hop.arc = null;
      hop.time = 0;
      lift = 0;
    }
  }
  return lift;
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
export function canSwim(/** @type {unknown} */ state) {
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
export function isWalkableAt(/** @type {import('./types/playerstep.js').WalkArea | null | undefined} */ area, /** @type {number} */ x, /** @type {number} */ z) {
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const b = /** @type {import('./types/playerstep.js').Bounds | null | undefined} */ (area?.bounds);
  if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return false;
  for (const c of /** @type {import('./types/playerstep.js').Collider[]} */ (area?.colliders ?? [])) {
    if (Math.abs(x - c.x) < c.r + CAT_RADIUS && Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS) return false; // wide on x: no square root
  }
  return waterClearance(area?.waters, x, z) >= WATER_MARGIN;
}

export { waterSets };

// Inside the bounds, clear of every collider, WATER_MARGIN clear of every
// footprint with no shallow width, and in the shallow band of the rest.
// A point pushed exactly onto the band's line is in the band: float rounding
// there (3.5 - 1.2 is not exactly 2.3) must not count as deep.
const WADE_EPS = 1e-9;
export function isWadeableAt(/** @type {import('./types/playerstep.js').WalkArea | null | undefined} */ area, /** @type {number} */ x, /** @type {number} */ z) {
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const b = /** @type {import('./types/playerstep.js').Bounds | null | undefined} */ (area?.bounds);
  if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return false;
  for (const c of /** @type {import('./types/playerstep.js').Collider[]} */ (area?.colliders ?? [])) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS) return false;
  }
  const waters = area?.waters;
  if (!waters || waters.length === 0) return true;
  if (waterClearance(waterSets(/** @type {readonly import('./types/water.js').WaterShape[]} */ (waters)).walls, x, z) < WATER_MARGIN) return false;
  return shallowExcess(waters, x, z) <= WADE_EPS;
}

// One frame of the player (api.update): water, zoomies, speed, hop, climb, the collision pass, the ground's y, the camera. `s` is the
// closure's state as createPlayer hands it over (getters over its lets, plus the shared objects).
function stepPlayer(/** @type {import('./types/playerstep.js').PlayerStepApi} */ api, /** @type {import('./types/playerstep.js').PlayerStepState} */ s, /** @type {number} */ dt, /** @type {unknown[]} */ colliders, /** @type {import('./types/playerstep.js').Bounds | null} */ bounds, /** @type {unknown[]} */ waters, /** @type {unknown[]} */ bumps) {
  const avatar = s.avatar;
  if (!s.enabled || !avatar) return;
  const { swim, pace, ground, touchMove, inputYaw, yaw, pitch, zoomTune, keys, velocity, waterState, fl, hop, climbS, climbOff, rig } = s;
  let zoom = s.zoom;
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
  if (fl.cfg) {
    if (api.perchY !== 0) { fl.lift = 0; fl.vel = 0; } // never lifted off a perch
    else stepFloat(fl, dt, api.kickHeld);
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
  s.zoom = zoom;
  // Swimming scales the TARGET speed, not speedFactor, so it composes with
  // the scare freeze (speedFactor 0) instead of fighting it. Wading and
  // the shake do the same.
  const waterPace = (swimming ? SWIM_SPEED : wading ? WADE_SPEED : 1) * (api.shaking ? SHAKE_PACE : 1);
  let zoomPace = (zoom.zooming ? pace * 1.55 : pace) * waterPace;
  if (!ground.flat) zoomPace *= uphill; // R6, read above
  const lerpFactor = zoom.zooming ? 1 - Math.pow(0.03, dt) : 1 - Math.pow(0.001, dt);
  velocity.lerp(dir.multiplyScalar(zoomPace * api.speedFactor), lerpFactor);
  const lift = stepHop(hop, dt);
  stepClimb(climbS, dt, climbOff);
  // Gorge part 1: where the step started, for the edge slide below.
  const px = avatar.position.x;
  const pz = avatar.position.z;
  avatar.position.addScaledVector(velocity, dt);

  collidePass(avatar, velocity, api.perchY, /** @type {import('./types/render.js').Disc[]} */ (api.carried ? [] : colliders), bounds, /** @type {readonly import('./types/water.js').WaterShape[]} */ (waters), /** @type {import('./types/render.js').Disc[]} */ (bumps), blocked);
  // Gorge part 1 (R3, R4). The edge slide runs LAST, after the collider
  // push, the water pass and the bounds clamp, so nothing can push the cat
  // over a rim after it. Then y: the ground under the cat, plus perchY
  // (metres above that ground), plus the hop. On flat maps this is
  // exactly the old `api.perchY + lift`; on a bridge, stone or jetty, up on its drawn top (deckRise).
  if (ground.flat) {
    avatar.position.y = Math.max(api.perchY + (watered ? deckRise(waters, avatar.position.x, avatar.position.z, st.mode !== 'dry') : 0), ground.lift?.(avatar.position.x, avatar.position.z) ?? 0) + lift; // (src/floors.js; deckRise: a water deck's top)
  } else {
    avatar.position.y = walkOn(ground, s, px, pz, avatar.position) + Math.max(api.perchY + (watered ? deckRise(waters, avatar.position.x, avatar.position.z, st.mode !== 'dry') : 0), ground.lift?.(avatar.position.x, avatar.position.z) ?? 0) + lift; // the edge slide, then the ground under her, noted as her floor on a stacked one (ground.js); a drawn floor under her paws (src/floors.js); a water deck's top (deckRise). The higher of the two, never both.
  }
  if (velocity.length() > 0.15) {
    avatar.rotation.y = Math.atan2(velocity.x, velocity.z) + Math.PI;
  }

  rig.update(avatar, ground, dt, yaw, pitch, fl.cfg, fl.lift, climbOff, /** @type {import('./types/render.js').Disc[]} */ (colliders), bounds);
}

// The page listeners of a player that is not headless: pointer lock, the mouse look and the held keys. `ctl` reads what they gate on.
function attachListeners(/** @type {import('./types/playerstep.js').PlayerStepApi} */ api, /** @type {HTMLCanvasElement} */ canvas, /** @type {Set<string>} */ keys, /** @type {import('./types/playerstep.js').PlayerCtl} */ ctl) {
  canvas.addEventListener('click', () => {
    if (ctl.touchMode()) return; // a touch UI handles engagement itself — don't fight it for pointer lock
    if (ctl.enabled() && !api.locked) canvas.requestPointerLock();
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
    if (!api.locked || !ctl.enabled()) return;
    ctl.look(e.movementX, e.movementY);
  });
  document.addEventListener('keydown', (e) => {
    if (!ctl.enabled()) return;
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
}

export function createPlayer(/** @type {THREE.Camera} */ camera, /** @type {HTMLCanvasElement | null} */ canvas, /** @type {{ headless?: boolean }} */ { headless = false } = {}) {
  let yaw = 0;
  let pitch = DEFAULT_PITCH;
  let enabled = false;
  let avatar = /** @type {THREE.Object3D | null} */ (null);
  let pace = 3.5;
  // The walk's ground (src/ground.js). walk.js sets it once per walk, after
  // setAvatar, which resets it to FLAT_GROUND. The camera keeps out of it too (the
  // rig's camGround, src/playercamera.js) unless the area hands the camera its own
  // (the Old House: its floors without the furniture tops she stands on, so a
  // bookcase's end never snaps the view in; its walls sink).
  let ground = FLAT_GROUND;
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
  let zoomTune = /** @type {import('./types/playerstep.js').ZoomTuning} */ (BASE_ZOOM_TUNING);
  // v18 CF-9a hop state. `hop.arc` non-null means "airborne"; `hop.time` is
  // seconds into that arc (stepHop). Deliberately NOT folded into api.perchY — see the
  // pounceArc header. Unlike zoomTune (a permanent ability's tuning) this is
  // per-press STATE, so it resets everywhere the other per-walk state does:
  // setAvatar, disable and halt.
  const hop = { arc: /** @type {{ height: number, time: number } | null} */ (null), time: 0 };
  // A perch climb drawn as a jump (climbarc.js): render offset on top of the logical position, never in perchY.
  const climbS = { arc: /** @type {{ dx: number, dy: number, dz: number, dur: number, apex: number } | null} */ (null), time: 0 };
  const climbOff = { x: 0, y: 0, z: 0 };
  // Sea Legs. Like zoomTune this is a PERMANENT ability's capability, not
  // per-walk state, so setAvatar and disable deliberately leave it alone —
  // walk.js sets it once per walk from the save.
  let swim = false;
  // The chase camera (src/playercamera.js): zoom step, pull-in, rock pull and cave view.
  const rig = createCameraRig(camera);
  // The water state (src/waterstate.js): one object for the player's whole
  // life, reset in place by setAvatar, exposed as api.waterState.
  const waterState = createWaterState();
  // The Reef's float (milestone R1; stepFloat in src/playermove.js). lift is the height above the seabed (api.floatY); cfg is the place's row ({ max, rise, sink } from
  // placephysics.placeFloat, null everywhere else, so every other place never moves a byte); kick is the held kick button (pad A, touch).
  // row is the row setFloat was given (the Sealab puts the Reef's own back when she climbs out).
  const fl = {
    lift: 0,
    vel: 0,
    kick: false,
    cfg: /** @type {{ max: number, rise: number, sink: number } | null} */ (null),
    row: /** @type {{ floatMax: number, rise: number, sink: number } | null} */ (null),
  };

  // What stepPlayer reads and writes: getters over the lets above, plus the shared objects.
  const s = {
    get enabled() { return enabled; },
    get avatar() { return avatar; },
    get swim() { return swim; },
    get pace() { return pace; },
    get ground() { return ground; },
    get touchMove() { return touchMove; },
    get inputYaw() { return inputYaw; },
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get zoomTune() { return zoomTune; },
    get zoom() { return zoom; },
    set zoom(v) { zoom = v; },
    keys, velocity, waterState, fl, hop, climbS, climbOff, rig,
  };

  const core = {
    locked: false, pitchMax: PITCH_MAX, carried: false, // carried: a place's glide holds her, so no collider pushes her (Skyreach). pitchMax:the camera's highest pitch: a place may lower it (Skyreach, world/skyglidelive.js); the two clamps below read it
    speedFactor: 1, // 0 while frozen by a scare; 1 normally
    perchY: 0,
    // The Reef's float height above the seabed (milestone R0: the placeholder, always 0; R1 implements the float). Read-only, never saved,
    // never written to perchY, cleared on perch, nap and walk end (setAvatar). Only the readers in test/reefseams.test.js's allow-list may read it.
    get floatY() {
      return fl.lift;
    },
    // The kick button held now (pad A, touch, Space): a Reef mount rises while it is (world/reefridelive.js).
    get kickHeld() {
      return fl.kick || keys.has('Space');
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
    setAvatar(/** @type {THREE.Object3D} */ cat, /** @type {number} */ catPace) {
      avatar = cat;
      pace = catPace;
      ground = FLAT_GROUND;
      rig.resetForAvatar();
      yaw = 0;
      pitch = DEFAULT_PITCH;
      velocity.set(0, 0, 0);
      api.perchY = 0;
      fl.lift = 0; fl.vel = 0; fl.kick = false; fl.cfg = null;
      touchMove = null;
      touchEngaged = false;
      inputYaw = null;
      zoom = { charging: false, zooming: false, time: 0 };
      hop.arc = null;
      hop.time = 0;
      climbS.arc = null; climbOff.x = 0; climbOff.y = 0; climbOff.z = 0;
      Object.assign(waterState, createWaterState());
    },
    // Mid-walk resume: the heading the camera looks along, read for the note
    // and put back when the walk is picked up again (after setAvatar).
    viewYaw() {
      return yaw;
    }, get stickYaw() { return inputYaw ?? yaw; }, // (stickYaw: what the stick is turned by, for the Board's tap to walk)
    setViewYaw(/** @type {number} */ v) {
      if (Number.isFinite(v)) yaw = v;
    },
    // Turn the stick by `v` instead of the camera's yaw; null (or anything
    // not finite) gives it back to the camera. setAvatar and disable reset it.
    setInputYaw(/** @type {number | null} */ v) {
      inputYaw = Number.isFinite(v) ? v : null;
    },
    // Gorge part 1: the walk's ground. Call once per walk, after setAvatar.
    // The camera keeps out of it too, until setCameraGround says otherwise.
    setGround(/** @type {typeof FLAT_GROUND | null | undefined} */ g) {
      ground = g || FLAT_GROUND;
      rig.setGround(ground);
    },
    // The ground the camera keeps out of (placeCameraOnGround): its rock pull,
    // its floor under the camera and its ceiling. Call after setGround; none:
    // the walk's own. It holds only until the next setGround or setAvatar,
    // which both put the camera back on the walk's ground (so a walk in an
    // area that names none never keeps an earlier walk's).
    setCameraGround(/** @type {typeof FLAT_GROUND | null | undefined} */ g) {
      rig.setCameraGround(g, ground);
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
    stickInput(/** @type {{ x: number, z: number }} */ out) {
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
    setTouchMove(/** @type {import('./types/playerstep.js').TouchVec | null | undefined} */ vec) {
      touchMove = vec || null;
    },
    // v18 Long Zoomies. Call with the raw save state at walk start:
    //   player.setZoomTuning(zoomTuning(progression.state))
    // Passing nothing (or anything unusable) restores the baseline tuning, so
    // a caller that has not been threaded yet — and a save without the skill
    // — both get exactly today's 1.5s-charge / instant-reset zoomies.
    setZoomTuning(/** @type {import('./types/playerstep.js').ZoomTuning | null | undefined} */ tuning) {
      zoomTune = tuning && typeof tuning === 'object' ? tuning : BASE_ZOOM_TUNING;
    },
    // v20 Sea Legs. Call with the raw save state at walk start:
    //   player.setSwim(canSwim(progression.state))
    // Passing nothing leaves the cat unable to swim, which is the shipped
    // behaviour for every save today — an un-threaded call site gets solid
    // water, never accidental swimming.
    setSwim(/** @type {unknown} */ v) {
      swim = !!v;
    }, get canSwim() { return swim; }, // (the water hint, game/tips.js, goes by it)
    addOrbit(/** @type {number} */ dx, /** @type {number} */ dy) {
      yaw -= dx * 0.0045;
      pitch += (invertY ? -dy : dy) * 0.004;
      pitch = THREE.MathUtils.clamp(pitch, -0.25, api.pitchMax);
    },
    setInvertY(/** @type {unknown} */ v) {
      invertY = !!v;
    },
    setTouchEngaged(/** @type {unknown} */ engaged) {
      const next = !!engaged;
      if (touchEngaged === next) return;
      touchEngaged = next;
      if (!headless) bus.emit('player:lockchange', { locked: api.engaged }); // a second cat must not speak for the first
    },
    setTouchMode(/** @type {unknown} */ mode) {
      touchMode = !!mode;
    },
    // Metres the cat is currently rendered ABOVE api.perchY. 0 whenever the
    // paws are down. Read-only. avatar.js reads it (perchY + hopY is the base
    // y for the water look), and tests watch the arc through it.
    get hopY() {
      return hopOffset(hop.time, hop.arc);
    },
    // Start drawing the cat `arc` (climbarc.js) behind where it was just put. The caller has already moved avatar.position.
    startClimb(/** @type {import('./types/playerstep.js').ClimbArc | null | undefined} */ arc) {
      climbS.arc = arc && arc.dur > 0 ? arc : null;
      climbS.time = 0;
      climbOff.x = 0; climbOff.y = 0; climbOff.z = 0;
    },
    // Metres to add to where the cat is DRAWN (and the camera looks): never to avatar.position, which stays logical.
    get climbOffset() { return climbOff; }, get climbArc() { return climbS.arc; }, // (and the arc itself: the jump's poses read its rise, game/jumpclock.js)
    halt() {
      velocity.set(0, 0, 0);
      // "Stop" means stop in all three axes. This is what guarantees no
      // stuck-in-air state: every call site that yanks the cat somewhere
      // else mid-pounce already calls halt() — game/interactions.js's perch
      // branch (which teleports the cat onto a perch and sets perchY) and
      // the scuffle freeze — so neither can leave a live arc lifting the
      // cat off the perch it just landed on.
      hop.arc = null;
      hop.time = 0;
    },
    // arc defaults to the no-skill hop rather than to a flat lunge: an
    // un-threaded call site should get the shipped FEEL and merely miss the
    // ability, never silently lose the feature the way CF-10a's four-argument
    // bestPerch call silently lost Spring Paws. Pass FLAT_POUNCE_ARC to opt
    // out on purpose.
    pounce(arc = BASE_POUNCE_ARC) {
      const dir = velocity.length() > 0.5 ? velocity.clone().setY(0).normalize() : viewForward(yaw);
      velocity.copy(dir.multiplyScalar(9));
      hop.arc = arc && typeof arc === 'object' ? arc : BASE_POUNCE_ARC;
      hop.time = 0;
    },
    enable() {
      enabled = true;
    },
    disable() {
      enabled = false;
      keys.clear();
      fl.kick = false; // a held kick does not outlive a pause (the pad or touch release may never arrive)
      touchMove = null;
      inputYaw = null;
      api.setTouchEngaged(false);
      zoom = { charging: false, zooming: false, time: 0 };
      hop.arc = null;
      hop.time = 0;
      climbS.arc = null; climbOff.x = 0; climbOff.y = 0; climbOff.z = 0;
      if (!headless && document.pointerLockElement === canvas) document.exitPointerLock();
    },
    update(/** @type {number} */ dt, colliders = /** @type {unknown[]} */ ([]), bounds = /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number } | null} */ (null), waters = /** @type {unknown[]} */ ([]), bumps = NO_BUMPS) {
      stepPlayer(api, s, dt, colliders, bounds, waters, bumps);
    },
  };

  // The float and the camera's own members (floatApi, rig.api) join the rest, getters and all.
  const api = /** @type {typeof core & ReturnType<typeof floatApi> & typeof rig.api} */ (
    Object.defineProperties(core, { ...Object.getOwnPropertyDescriptors(floatApi(fl)), ...Object.getOwnPropertyDescriptors(rig.api) })
  );

  // headless (couch play's second cat): the same mover, no page listeners.
  if (headless) return api;

  attachListeners(api, /** @type {HTMLCanvasElement} */ (canvas), keys, {
    enabled: () => enabled,
    touchMode: () => touchMode,
    look(/** @type {number} */ dx, /** @type {number} */ dy) {
      yaw -= dx * 0.0024;
      pitch += (invertY ? -dy : dy) * 0.002;
      pitch = THREE.MathUtils.clamp(pitch, -0.25, api.pitchMax);
    },
  });

  return api;
}
