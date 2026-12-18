// =============================================================================
// TRAVERSAL IN THE WALK (Rooftops step 1, part 2). The runtime for an area
// that returns `traversal` (src/traversal.js): the balance walk along its
// crossings, the camera that eases round behind her on one, and the hops at
// the placed spots (a leap across a gap, a climb-up, a drop), with the look
// across a gap she cannot leap yet.
//
// THE FRAME ORDER. main.js calls update() right BEFORE player.update. While
// she is on a crossing, update() places her itself (on the rail, with
// player.perchY = rail height minus the ground under her), then holds the
// player: halt() and speedFactor = 0. So player.update, which runs next,
// leaves her where she was put (velocity 0: no slide, no zoomies charge, no
// turn from velocity) and places the camera for this frame's spot with this
// frame's yaw. game/avatar.js writes speedFactor after player.update, and
// update() overrides it again before the next one. late() runs after the cat
// has been posed (see HOW SHE LOOKS below).
//
// A HELD STICK keeps its world direction from the moment it is pushed until
// it is let go: on the crossing (step 1 below) and after she steps off it, so
// the camera having swung round behind her can never turn her back. Off the
// crossing the hold is the player's input yaw (player.setInputYaw), and while
// it lasts she cannot get straight back on the end she stepped off; a fresh
// push after letting go can. The camera's turn stops at the step-off.
//
// NO_TRAVERSAL is what every walk in an area without traversal has, so main.js,
// game/avatar.js and the rest can call it without asking first (the NO_FAIR
// pattern of src/fairlive.js).
//
// THE JUMP BUTTON at a spot (jump()) starts a hop: a crouch that glides her to
// the take-off, the arc, the landing. Every frame of it is hopAt(plan, time):
// where she is follows from the plan and the time alone, never from where she
// was, so whatever else moves her mid-air she is back on the arc next frame,
// and whatever the frame times she ends exactly on the landing. "It always
// lands." A spot she cannot use yet (a gap needing Long Leap, a climb above
// her budget) is a look: she stops and faces the far side for LOOK_TIME, until
// a fresh push of the stick (a stick still held at the press does not count).
//
// HOW SHE LOOKS DOING IT: late() runs after game/avatar.js has posed her
// (animateCat and applyWaterLook set rotation.x and rotation.z outright every
// frame), so it may write rotation.x, add to rotation.z and add to rotation.y.
// On a crossing her tail is held out and swaying, she pitches to the rail and
// now and then wobbles (less with Tightrope Tail); in a crouch her rump
// wiggles; through a leap she leans nose-up then nose-down; at a landing she
// bounces; looking across, her ears prick and her head lifts. No new pose: the
// stalk, pounce and land poses carry the moves. Under reduced motion there is
// no wobble, sway, wiggle, leap pitch or bounce (the tail held out, the pitch
// to the rail and the look's ears are poses, and stay). Hagrid's parts and
// any missing part are left alone. Gameplay never reads what late() writes:
// a hop's crouch turn is a function of the time into it (crouchFrom plus a
// share of crouchTurn), and every other move sets her position and yaw
// outright before the next late().
//
// DETERMINISTIC: every motion is a function of the data, the stick and dt.
// ALLOCATION: update(), jump() and late() allocate nothing; the scratch
// objects and the events (one frozen pair per crossing, one frozen set per
// hop) are made here, once.
// =============================================================================
import {
  BASE_ABILITIES, ALONG_DEAD, LOOK_TIME, countsAsCrossing, planHop, facingYaw, wrapPi,
} from './traversal.js';
import { createTraversalState, tryMount, walk, hopStep, lateTouches, spotHere, letGo, clear, clearHop } from './traversalrun.js';

// The climb's pose and how she looks live in traversalrun.js; these names stay importable from here.
export { loadStairClimb, WOBBLE, TAIL_OUT, WIGGLE, LEAP_PITCH, LAND_BOUNCE, EARS_UP, HEAD_UP } from './traversalrun.js';

const EPS = 1e-9;
const LAND_DUST = 0xcbb8a0;
const LAND_EVENT = Object.freeze({ water: false }); // one shared frozen payload for every 'pounce:land' listener

// What a traversal event does in the game: the whoosh as she springs, and at
// touchdown the dust, the thump and the 'pounce:land' that src/haptics.js taps
// for. fx and audio may be missing (a stand-in, a headless walk).
export function traversalEventEffects(e, { audio, fx, cat, bus, tally } = /** @type {any} */ ({})) {
  switch (e?.type) {
    case 'leap':
    case 'climb':
    case 'drop':
      audio?.pounceWhoosh?.();
      break;
    case 'land':
      fx?.burst?.(cat.position, LAND_DUST, 8);
      audio?.landThump?.();
      bus?.emit('pounce:land', LAND_EVENT);
      if (e.kind === 'leap') tally?.('leap');
      break;
    case 'cross':
      tally?.('cross');
      break;
    default:
      break;
  }
}

// The lifetime counts behind Tightrope Tail and Long Leap: record the feat,
// then check the skills so the card shows on the crossing or leap that earns it.
export function traversalTally(progression, celebrate) {
  return (type) => {
    progression.recordFeat(type);
    celebrate();
  };
}

export const NO_TRAVERSAL = Object.freeze({
  busy: false,
  crossing: null,
  hop: null,
  looking: null,
  phase: null,
  progress: 0,
  pose: null,
  speed: null,
  groundSpot() { return null; },
  update() {},
  jump() { return false; },
  pressKind() { return null; },
  late() {},
  dispose() {},
});

export function createTraversalLive(trav, { ground, reducedMotion = false, abilities = () => BASE_ABILITIES, onEvent = () => {} } = /** @type {any} */ ({})) {
  const mountEvents = new Map();
  const crossEvents = new Map();
  for (const c of trav.crossings) {
    mountEvents.set(c, Object.freeze({ type: 'mount', id: c.id }));
    crossEvents.set(c, Object.freeze({ type: countsAsCrossing(c) ? 'cross' : 'stairs', id: c.id }));
  }
  const springEvents = new Map();
  const landEvents = new Map();
  const lookEvents = new Map();
  for (const h of trav.hops) {
    springEvents.set(h, Object.freeze({ type: h.kind, id: h.id }));
    landEvents.set(h, Object.freeze({ type: 'land', kind: h.kind, id: h.id }));
    lookEvents.set(h, Object.freeze({ type: 'look', id: h.id }));
  }

  const rt = createTraversalState(trav, ground, reducedMotion, abilities, onEvent, { mountEvents, crossEvents, springEvents, landEvents });
  const { stick, st, at, spot, plan } = rt;

  return {
    get busy() { return rt.crossing !== null || rt.hop !== null; },
    get crossing() { return rt.crossing; },
    get hop() { return rt.hop; },
    get looking() { return rt.looking; },
    get phase() {
      if (rt.crossing) return 'crossing';
      if (rt.hop) return at.phase;
      return rt.looking ? 'look' : null;
    },
    get progress() {
      if (rt.crossing) return st.u / rt.crossing.length;
      return rt.hop ? at.s : 0;
    },
    get pose() {
      if (rt.crossing) return rt.crossing.kind === 'stair' ? null : 'stalk';
      if (rt.hop) return at.phase === 'crouch' ? 'stalk' : at.phase === 'air' ? 'pounce' : 'land';
      return rt.looking ? 'follow' : null;
    },
    get speed() {
      if (rt.crossing) return Math.abs(st.v);
      return rt.hop || rt.looking ? 0 : null;
    },
    update(dt, t, { cat, player, session }) {
      if (!rt.crossing && rt.heldYaw !== null) {
        player.stickInput(stick);
        if (!player.inputActive || Math.hypot(stick.x, stick.z) < ALONG_DEAD) letGo(rt);
      }
      if (rt.hop) {
        hopStep(rt, dt, cat, player, session);
        return;
      }
      // A fresh push ends a look at once; so does the timer.
      if (rt.looking) {
        rt.lookTime += dt > 0 ? dt : 0;
        let pushed = false;
        if (player.inputActive) {
          player.stickInput(stick);
          pushed = Math.hypot(stick.x, stick.z) >= ALONG_DEAD;
        }
        if (!pushed) rt.lookArmed = true;
        if ((pushed && rt.lookArmed) || rt.lookTime >= LOOK_TIME - EPS) {
          // Over: fall through, and this frame's player.update walks her
          // (speedFactor is what game/avatar.js last wrote, not ours).
          rt.looking = null;
        } else {
          // Still looking: held exactly as in a hop, facing the far side.
          // Not busy, so jump() still answers a press.
          cat.rotation.y = rt.lookYaw;
          player.halt();
          player.speedFactor = 0;
          session.idleTime = 0;
          return;
        }
      }
      if (!rt.crossing && !tryMount(rt, cat, player, session)) return;
      walk(rt, dt, cat, player, session);
    },
    // The jump button. True when it was this runtime's press (a hop, a look,
    // or anything while busy, so the button does nothing else then); false
    // when it is not its business and the game's own pounce should have it.
    jump({ cat, player, session }) {
      if (rt.crossing || rt.hop) return true;
      if (!spotHere(rt, cat, player, session)) return false;
      const p = cat.position;
      const ry = cat.rotation.y;
      const h = /** @type {NonNullable<typeof spot.hop>} */ (spot.hop);
      const yaw = h.dist > 0 ? facingYaw(h.x1 - h.x0, h.z1 - h.z0) : ry;
      player.halt();
      if (spot.look) {
        rt.looking = h;
        rt.lookTime = 0;
        rt.lookArmed = false;
        rt.lookYaw = yaw;
        cat.rotation.y = yaw;
        onEvent(lookEvents.get(h));
        return true;
      }
      rt.looking = null;
      rt.hop = h;
      rt.hopYaw = yaw;
      rt.crouchFrom = ry;
      rt.crouchTurn = wrapPi(yaw - ry);
      planHop(h, p.x, p.z, reducedMotion, plan, rt.crouchTurn);
      rt.elapsed = 0;
      rt.sprung = false;
      rt.landed = false;
      at.phase = 'crouch';
      at.s = 0;
      return true;
    },
    // What the jump button would do here, without doing it: 'busy' on a
    // crossing or in a hop (the press is taken and does nothing), a hop's
    // kind ('leap', 'climb', 'drop'), 'look' at one she cannot take yet, or
    // null when the press is not this runtime's. Reads only (it writes the
    // spot scratch, which jump() fills afresh). For the paw's climb badge
    // (game/tips.js), so it never claims a climb the moves take instead.
    pressKind({ cat, player, session }) {
      if (rt.crossing || rt.hop) return 'busy';
      if (!spotHere(rt, cat, player, session)) return null;
      return spot.look ? 'look' : /** @type {NonNullable<typeof spot.hop>} */ (spot.hop).kind;
    },
    // How she looks doing it: cosmetic touches on the pose game/avatar.js has
    // just set (lateTouches, traversalrun.js). Writes nothing when she is not on a move.
    late(dt, t, ctx) {
      lateTouches(rt, dt, t, ctx);
    },
    // Free ground to put her on if the walk stops here: the nearer end of a
    // crossing, the landing of a hop.
    groundSpot() {
      if (rt.hop) return { x: rt.hop.x1, z: rt.hop.z1 };
      if (!rt.crossing) return null;
      const e = rt.crossing.ends[st.u < rt.crossing.length / 2 ? 0 : 1];
      return { x: e.x, z: e.z };
    },
    dispose() {
      clear(rt);
      clearHop(rt);
      rt.looking = null;
      letGo(rt);
    },
  };
}
