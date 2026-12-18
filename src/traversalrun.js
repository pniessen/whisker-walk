// =============================================================================
// TRAVERSAL IN THE WALK, the per-frame moves (split out of traversallive.js,
// pure refactor): mounting a crossing, the balance walk along it, one frame of
// a hop, and the cosmetic touches of late(). Every function takes `rt`, the
// one context object that createTraversalLive (src/traversallive.js) builds:
// the state that used to be closure variables there, the scratch objects, and
// the arguments it was given. See traversallive.js for the frame order.
// =============================================================================
import {
  ALONG_DEAD, SNAP_EASE, TURN_RATE, CAM_FOLLOW_RATE, CAM_TURN_MAX,
  crossingPoint, crossingToMount, balanceStep, spotFor, hopAt,
  stickToWorld, facingYaw, behindYaw, easeYawToward,
} from './traversal.js';
import { lookOverEdge, hopFall } from './cat/jumppose.js';
import { rnd, seedOf } from './cat/idlelife.js';
import { SALTS } from './cat/salts.js';

// The climb's pose (cat/stairclimb.js), lazy: loaded on her first stair; until then, and offline, the plain gait.
let climbMod = /** @type {null | typeof import('./cat/stairclimb.js')} */ (null), climbLoading = /** @type {Promise<unknown> | null} */ (null);
export const loadStairClimb = () => (climbLoading ??= import('./cat/stairclimb.js').then((m) => { climbMod = m; }, () => {}));

// How she looks (late()). First guesses, to tune from the recording.
export const WOBBLE = Object.freeze({ every: 3.2, len: 0.7, amp: 0.07, rate: 9, steady: 0.4 }); // s, s, rad, rad/s, x amp with Tightrope Tail
export const TAIL_OUT = Object.freeze({ rootX: -0.25, sway: 0.2, rate: 8.8 }); // rad, rad, rad/s
export const WIGGLE = Object.freeze({ from: 0.55, yaw: 0.07, rate: 22 }); // share of the crouch, rad, rad/s
export const LEAP_PITCH = 0.22; // rad, nose up at take-off, down at touchdown
export const LAND_BOUNCE = 0.05; // m
export const EARS_UP = 0.05; // rad, earL.rotation.z (earR the negative) while she looks across
export const HEAD_UP = 0.15; // rad, head.rotation.x = -HEAD_UP while she looks across
const RAIL_PITCH_MAX = 0.35; // rad

/** @typedef {{ id: string, kind: string, length: number, follow?: boolean, ends: { x: number, y: number, z: number, inX: number, inZ: number }[] }} Crossing */
/** @typedef {{ id: string, kind: string, dist: number, x0: number, z0: number, x1: number, z1: number }} Hop */
/** @typedef {{ inputActive: boolean, perchY: number, speedFactor: number, halt(): void, viewYaw(): number, setViewYaw(yaw: number): void, setInputYaw(yaw: number | null): void, stickInput(out: { x: number, z: number }): void }} TravPlayer */
/** @typedef {{ perched?: unknown, fight?: unknown, chasing?: unknown, idleTime: number }} TravSession */
/** @typedef {import('three').Object3D} TravCat */
/** @typedef {Map<object | null, Readonly<object>>} EventMap */
/** @typedef {ReturnType<typeof createTraversalState>} Rt */

// The runtime's state in one object (what were closure variables in
// createTraversalLive) so the per-frame moves below can share it: the
// arguments and the events, the scratch objects, then the state.
/**
 * @param {{ crossings: object[], hops: object[] }} trav
 * @param {{ y(x: number, z: number): number }} ground
 * @param {boolean} reducedMotion
 * @param {() => { steady?: boolean }} abilities
 * @param {(e: unknown) => void} onEvent
 * @param {{ mountEvents: EventMap, crossEvents: EventMap, springEvents: EventMap, landEvents: EventMap }} events
 */
export function createTraversalState(trav, ground, reducedMotion, abilities, onEvent, events) {
  return {
    trav, ground, reducedMotion, abilities, onEvent, ...events,
    stick: { x: 0, z: 0 },
    world: { x: 0, z: 0 },
    pt: { x: 0, y: 0, z: 0, tx: 0, tz: 0, grade: 0 },
    found: { crossing: /** @type {Crossing | null} */ (null), end: 0, u: 0 },
    st: { u: 0, v: 0 },
    // The hop: the spot the jump button would use, its plan, and where hopAt puts her.
    spot: { hop: /** @type {Hop | null} */ (null), look: false },
    plan: { hop: /** @type {Hop | null} */ (null), sx: 0, sz: 0, crouch: 0, land: 0, hang: 0, air: 0, total: 0 },
    at: { x: 0, y: 0, z: 0, phase: /** @type {string | null} */ (null), s: 0, onGround: true, tau: 0 },
    crossing: /** @type {Crossing | null} */ (null),
    mountEnd: 0,
    outSign: 0, // -1 at end 0, +1 at end 1: the tangent times this points off the end she got on by
    steady: false,
    onTime: 0, // seconds on this crossing, for the wobble and the tail's sway
    controlYaw: /** @type {number | null} */ (null),
    latX: 0, // her offset from the rail, glided away at SNAP_EASE
    latZ: 0,
    // Metres she still stands short of the rail, off the end she got on by (u
    // is clamped there). Her first steps along walk it off, at the balance
    // speed like every other step on a crossing.
    over: 0,
    faceX: 0,
    faceZ: 0,
    // The held stick after a step-off: its yaw, the end it left, and the player
    // it was handed to (so dispose() can take it back).
    heldYaw: /** @type {number | null} */ (null),
    heldCrossing: /** @type {Crossing | null} */ (null),
    heldEnd: 0,
    heldPlayer: /** @type {{ setInputYaw: (yaw: number | null) => void } | null} */ (null),
    // The hop: the time into it, the way she faces for it, and whether the
    // spring and the touchdown have been told.
    hop: /** @type {Hop | null} */ (null),
    elapsed: 0,
    hopYaw: 0,
    // Her yaw at the press and the short turn from it to hopYaw: the crouch
    // eases through it on hopAt's smoothstep, so late()'s wiggle never carries.
    crouchFrom: 0,
    crouchTurn: 0,
    sprung: false,
    landed: false,
    // The look: the hop she is looking along, and for how long so far. A stick
    // already pushed at the press does not end it (she was walking up to the
    // gap); only a push after the stick has once been let go (or dropped under
    // ALONG_DEAD) does. lookArmed is that "once let go".
    looking: /** @type {Hop | null} */ (null),
    lookTime: 0,
    lookArmed: false,
    lookYaw: 0,
  };
}


/** @param {Rt} rt */
export function clearHop(rt) {
  const { plan, at } = rt;
  rt.hop = null;
  plan.hop = null;
  rt.elapsed = 0;
  at.phase = null;
  at.s = 0;
}

/** @param {Rt} rt */
export function clear(rt) {
  const { st } = rt;
  rt.crossing = null;
  rt.controlYaw = null;
  st.u = 0;
  st.v = 0;
  rt.latX = 0;
  rt.latZ = 0;
  rt.over = 0;
}

// The spot the jump button would use where she stands, into `spot`; false
// when there is none, or when the press is the game's own (on a perch or a
// ride, in a fight or a chase).
/** @param {Rt} rt @param {TravCat} cat @param {TravPlayer} player @param {TravSession} session */
export function spotHere(rt, cat, player, session) {
  const { trav, ground, abilities, spot } = rt;
  if (session.perched || player.perchY !== 0 || session.fight || session.chasing) return false;
  const p = cat.position;
  const ry = cat.rotation.y;
  return spotFor(trav, p.x, p.z, ground.y(p.x, p.z), -Math.sin(ry), -Math.cos(ry), abilities(), spot);
}

/** @param {Rt} rt */
export function letGo(rt) {
  if (rt.heldPlayer) rt.heldPlayer.setInputYaw(null);
  rt.heldYaw = null;
  rt.heldCrossing = null;
  rt.heldPlayer = null;
}

// Her x, z for the rail point in `pt`.
/** @param {Rt} rt */
function placeX(rt) {
  const { pt } = rt;
  return pt.x + rt.over * rt.outSign * pt.tx + rt.latX;
}
/** @param {Rt} rt */
function placeZ(rt) {
  const { pt } = rt;
  return pt.z + rt.over * rt.outSign * pt.tz + rt.latZ;
}

/** @param {Rt} rt @param {TravCat} cat @param {TravPlayer} player @param {TravSession} session */
export function tryMount(rt, cat, player, session) {
  const { trav, ground, abilities, onEvent, stick, world, pt, found, st, mountEvents } = rt;
  if (session.perched || player.perchY !== 0 || session.fight || session.chasing || !player.inputActive) return false;
  const p = cat.position;
  const yaw = rt.heldYaw ?? player.viewYaw();
  player.stickInput(stick);
  stickToWorld(stick.x, stick.z, yaw, world);
  const held = rt.heldYaw !== null;
  if (!crossingToMount(trav, p.x, p.z, ground.y(p.x, p.z), world.x, world.z, found, held ? rt.heldCrossing : null, held ? rt.heldEnd : -1, !!abilities().steady)) return false;
  letGo(rt);
  rt.looking = null;
  rt.crossing = found.crossing;
  rt.mountEnd = found.end;
  rt.outSign = rt.mountEnd === 0 ? -1 : 1;
  st.u = found.u;
  st.v = 0;
  rt.controlYaw = yaw;
  rt.steady = !!abilities().steady;
  rt.onTime = 0;
  crossingPoint(rt.crossing, st.u, pt);
  const dx = p.x - pt.x;
  const dz = p.z - pt.z;
  rt.over = Math.max(0, (dx * pt.tx + dz * pt.tz) * rt.outSign);
  rt.latX = dx - rt.over * rt.outSign * pt.tx;
  rt.latZ = dz - rt.over * rt.outSign * pt.tz;
  const e = /** @type {NonNullable<typeof rt.crossing>} */ (rt.crossing).ends[rt.mountEnd];
  rt.faceX = e.inX;
  rt.faceZ = e.inZ;
  player.halt();
  onEvent(mountEvents.get(rt.crossing));
  return true;
}

/** @param {Rt} rt @param {number} dt @param {TravCat} cat @param {TravPlayer} player @param {TravSession} session */
export function walk(rt, dt, cat, player, session) {
  const { ground, reducedMotion, onEvent, stick, world, pt, st, crossEvents } = rt;
  const c = /** @type {NonNullable<typeof rt.crossing>} */ (rt.crossing);
  rt.onTime += dt > 0 ? dt : 0;
  // 1. Hold the yaw. The stick is turned by the yaw it was first pushed
  //    under, not the live one, so a held stick keeps its world direction
  //    while the camera swings round behind her.
  const active = player.inputActive;
  if (!active) rt.controlYaw = null;
  else if (rt.controlYaw === null || c.follow) rt.controlYaw = player.viewYaw(); // a stair turns with the camera: up is up
  if (active) {
    player.stickInput(stick);
    stickToWorld(stick.x, stick.z, rt.controlYaw, world);
  } else {
    world.x = 0;
    world.z = 0;
  }
  // 2. Step along: only the push along the rail counts.
  crossingPoint(c, st.u, pt);
  const along = world.x * pt.tx + world.z * pt.tz;
  const before = st.u;
  const end = balanceStep(st, c, along, dt, rt.steady);
  if (rt.over > 0) {
    const inward = (st.u - before) * -rt.outSign;
    if (inward > 0) {
      const take = Math.min(rt.over, inward);
      rt.over -= take;
      st.u += take * rt.outSign;
    }
  }
  // 3. Off at an end: on that end, on the ground, still facing the way she
  //    was, the held stick still held. The tally counts only a crossing
  //    made end to end.
  if (end !== null) {
    crossingPoint(c, st.u, pt);
    cat.position.set(placeX(rt), pt.y, placeZ(rt));
    player.perchY = 0;
    rt.heldYaw = rt.controlYaw;
    rt.heldCrossing = c;
    rt.heldEnd = end;
    rt.heldPlayer = player;
    player.setInputYaw(rt.heldYaw);
    clear(rt);
    if (end !== rt.mountEnd) onEvent(crossEvents.get(c));
    return;
  }
  // 4. Place her: on the rail, gliding in from wherever she got on.
  const k = Math.exp(-SNAP_EASE * dt);
  rt.latX *= k;
  rt.latZ *= k;
  crossingPoint(c, st.u, pt);
  const x = placeX(rt);
  const z = placeZ(rt);
  player.perchY = Math.max(0, pt.y - ground.y(x, z));
  cat.position.set(x, pt.y, z);
  // 5. Face the way she walks.
  if (Math.abs(st.v) > 0.05) {
    const s = st.v > 0 ? 1 : -1;
    rt.faceX = s * pt.tx;
    rt.faceZ = s * pt.tz;
  }
  cat.rotation.y = easeYawToward(cat.rotation.y, facingYaw(rt.faceX, rt.faceZ), dt, TURN_RATE, TURN_RATE);
  // 6. The camera eases round behind her, gently; never by itself under
  //    reduced motion.
  if (!reducedMotion && Math.abs(st.v) > 0.1) {
    // On a stair the camera looks up it whichever way she walks, so "up" on the stick never flips.
    const s = c.kind === 'stair' && c.ends[1].y < c.ends[0].y ? -1 : 1;
    player.setViewYaw(c.kind === 'stair'
      ? easeYawToward(player.viewYaw(), behindYaw(s * pt.tx, s * pt.tz), dt, CAM_FOLLOW_RATE, CAM_TURN_MAX)
      : easeYawToward(player.viewYaw(), behindYaw(rt.faceX, rt.faceZ), dt, CAM_FOLLOW_RATE, CAM_TURN_MAX));
  }
  // 7. Hold the player, so player.update keeps her still this frame.
  player.halt();
  player.speedFactor = 0;
  session.idleTime = 0;
}

// One frame of a hop. Like a crossing, it runs before player.update and
// holds the player, so player.update leaves her where she is put.
/** @param {Rt} rt @param {number} dt @param {TravCat} cat @param {TravPlayer} player @param {TravSession} session */
export function hopStep(rt, dt, cat, player, session) {
  const { ground, onEvent, plan, at, springEvents, landEvents } = rt;
  const h = rt.hop;
  const d = dt > 0 ? dt : 0;
  rt.elapsed += d;
  hopAt(plan, rt.elapsed, at);
  // 1. Place her: on the ground in the crouch and from touchdown on, else
  //    on the arc, perchY the height above the ground under her.
  if (at.onGround) {
    player.perchY = 0;
  } else {
    player.perchY = Math.max(0, at.y - ground.y(at.x, at.z));
  }
  cat.position.set(at.x, at.y, at.z);
  // 2. Face the landing: turning to it in the crouch, exactly on it after.
  if (at.phase === 'crouch') {
    const tau = at.tau;
    const m = tau * tau * (3 - 2 * tau); // hopAt's smoothstep for x and z
    cat.rotation.y = rt.crouchFrom + rt.crouchTurn * m;
  } else {
    cat.rotation.y = rt.hopYaw;
  }
  // 3. Tell the spring and the touchdown, once each and in order, even if
  //    one long frame went past a whole phase.
  if (!rt.sprung && at.phase !== 'crouch') {
    rt.sprung = true;
    onEvent(springEvents.get(h));
  }
  if (!rt.landed && (at.phase === 'land' || at.phase === 'done')) {
    rt.landed = true;
    onEvent(landEvents.get(h));
  }
  // 4. Hold the player.
  player.halt();
  player.speedFactor = 0;
  session.idleTime = 0;
  // 5. Done: exactly on the landing (hopAt's 'done' is the landing spot).
  if (at.phase === 'done') clearHop(rt);
}

// How she looks doing it (see late() in traversallive.js).
/** @param {Rt} rt @param {number} dt @param {number} t @param {{ cat?: TravCat } | undefined} ctx */
export function lateTouches(rt, dt, t, ctx) {
  const { reducedMotion, pt, st, plan, at } = rt;
  const cat = ctx?.cat;
  if (!cat || (!rt.crossing && !rt.hop && !rt.looking)) return;
  const parts = cat.userData?.parts;
  const own = parts && cat.userData.breed !== 'hagrid' ? parts : null;
  if (rt.crossing) {
    const stair = rt.crossing.kind === 'stair'; // a walk: her own gait, tail and balance; only the pitch to the rail
    // The tail held out, swaying.
    if (!stair && own?.tail) own.tail.rotation.x = TAIL_OUT.rootX;
    const pivots = own?.tailPivots;
    if (!stair && pivots) {
      for (let i = 0; i < pivots.length; i++) {
        pivots[i].rotation.y = reducedMotion ? 0 : TAIL_OUT.sway * Math.sin(TAIL_OUT.rate * rt.onTime + i * 0.6);
      }
    }
    // Pitched to the rail: the grade along her nose (local -z).
    crossingPoint(rt.crossing, st.u, pt);
    const ry = cat.rotation.y, along = -Math.sin(ry) * pt.tx - Math.cos(ry) * pt.tz;
    const pitch = Math.atan(pt.grade * along);
    cat.rotation.order = 'YXZ';
    cat.rotation.x = pitch > RAIL_PITCH_MAX ? RAIL_PITCH_MAX : pitch < -RAIL_PITCH_MAX ? -RAIL_PITCH_MAX : pitch;
    if (stair && own) { loadStairClimb(); climbMod?.stairClimb(cat, dt, t, reducedMotion, pitch, Math.abs(st.v)); } // a rising flight is climbed (cat/stairclimb.js)
    // Now and then, a careful wobble.
    if (!reducedMotion && !stair) {
      const p = rt.onTime % WOBBLE.every;
      if (p < WOBBLE.len) {
        const k = rt.steady ? WOBBLE.steady : 1;
        cat.rotation.z += WOBBLE.amp * k * Math.sin((Math.PI * p) / WOBBLE.len) * Math.sin(WOBBLE.rate * rt.onTime);
      }
    }
    return;
  }
  if (rt.hop) {
    if (at.phase === 'crouch') {
      const tau = rt.elapsed / plan.crouch;
      const hop = rt.hop;
      const ud = cat.userData;
      // On the first frame of a new crouch, decide if this drop shows a look
      if (tau * plan.crouch < dt + 1e-6) {
        ud.lookOverEdgeShow = false;
        if (!reducedMotion && hop.kind === 'drop' && ud.walkOf && ud.breed !== 'hagrid') {
          const fall = hopFall(/** @type {{ dy: number, apex?: number }} */ (/** @type {unknown} */ (hop)));
          if (fall >= 0.6) {
            const seed = (ud.idleSeed ??= seedOf(cat));
            const dropCount = (ud.lookOverEdgeDropCount ?? 0) + 1;
            ud.lookOverEdgeDropCount = dropCount;
            if (rnd(seed, SALTS.lookOverEdge, (dropCount - 1) * 2) < 0.5) {
              const now = t;
              const lastTime = ud.lookOverEdgeLastTime ?? -Infinity;
              if (now - lastTime >= 150) {
                ud.lookOverEdgeShow = true;
                ud.lookOverEdgeLastTime = now;
              }
            }
          }
        }
      }
      // The look over the edge (option A: within the crouch phase)
      if (!reducedMotion) lookOverEdge(cat, tau, reducedMotion);
      // The rump wiggle, late in the crouch (elapsed is the time into
      // it), under an envelope that starts and ends it at nothing.
      if (!reducedMotion && tau >= WIGGLE.from) {
        const env = Math.sin((Math.PI * (tau - WIGGLE.from)) / (1 - WIGGLE.from));
        cat.rotation.y += WIGGLE.yaw * env * Math.sin(WIGGLE.rate * rt.elapsed);
      }
    } else if (at.phase === 'air') {
      if (rt.hop.kind === 'leap') {
        cat.rotation.order = 'YXZ';
        cat.rotation.x = reducedMotion ? 0 : LEAP_PITCH * (1 - 2 * at.s);
      }
    } else if (at.phase === 'land') {
      if (!reducedMotion) cat.position.y += LAND_BOUNCE * Math.sin(Math.PI * at.tau);
    }
    return;
  }
  // Looking across: ears pricked, head up. A pose, so under reduced
  // motion too.
  if (own?.earL) own.earL.rotation.z = EARS_UP;
  if (own?.earR) own.earR.rotation.z = -EARS_UP;
  if (own?.head) own.head.rotation.x = -HEAD_UP;
}
