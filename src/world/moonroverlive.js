// =============================================================================
// DOT ON A WALK (milestone 3). Made once a walk by world/moonlife.js. Dot waits at the Rover Depot; walk up and press Interact (E, the
// yellow button, X): "Hop in". She sits in the driver's seat (the walk's own sit pose: no new cat triangles) and the stick steers; Interact
// again, anywhere: "Hop out", onto free ground beside Dot. Two seats: a second cat takes the other one (the passenger's Interact honks).
//
// HOW IT HOOKS IN WITHOUT TOUCHING START-UP CODE. The walk gives an area life no player and no stick, and the Fairground's carried-seat
// model (src/fairlive.js) is the one the spec names. So on its first frame the life swaps the walk's `session.fair` (NO_FAIR everywhere but
// the Fairground) for a copy of it with four calls of its own: update (main.js calls it every frame after the player, with the player), late
// (after the cat is posed), jump (the paw button: a bounce while she rides) and pawKind (the paw badge). It puts the walk's `session.perched`
// on the seat record (pose 'requestPet': she sits; speedFactor 0: the player does not walk; `perchHold` every frame: a pushed stick does not
// take her off), reads the stick (player.inputDirection) and steers with world/moonrover.js, then carries the cat to the seat. The Moon
// restores the walk's own session.fair when the life is disposed. Nothing is added to the walk's code.
//
// THE STICK is the walk's own, turned by the camera as it is when she walks (a push up the screen drives up the screen). The camera is the
// walk's own too (zoom steps, L1/R1 and the drag still work), carried with her and eased a little further out and up while she drives,
// looking a little ahead of Dot. It never swings by itself: a camera that turns with the heading would turn the stick's meaning under her thumb.
//
// NEVER STUCK: the sim (moonrover.js) cannot leave her in a collider or out of the bounds, and "Hop out" is one press, anywhere, onto free
// ground. A rover that is parked is a small collider in the live list (a cat walks round her); while she drives, Dot is none.
//
// ROVER_FREE = false gives the Rover Tour (the same hop in, the stick does nothing, Dot drives the loop of lights by herself).
// CO-WALK: credit(ev) is how the second seat hears about the other cat ('rover-in' / 'rover-out' with a seat, 'rover-pose' with Dot's
// place while the other cat drives): validated, the wire event itself is the room milestone's (a Moon walk is solo until then).
// Draws no random number and reads no clock: every number is a constant here or a walk second.
// =============================================================================

import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import * as P from './moonplan.js';
import { ROVER, ROVER_FREE, createRover, stepRover, dismountSpot, tourPoint, tourNearest } from './moonrover.js';
import { buildDot, DOT_SEATS } from './moonroverparts.js';
import { createMoonSound } from './moonsound.js';
import { climbArc } from '../climbarc.js';
import { DUST, RING, dist, seatWorldAt, createDotRing, updateDotRing, createDust, creditRover, createHopDown, applyDriveCamera, SEAT_FRAME, removeParts, easeTilt, setLamp } from './moonroverfx.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';

export const FAR_DRAWN = 70; // m (milestone 5): parked Dot is not drawn farther than this from her
export const BOUNCE = Object.freeze({ height: 0.45, secs: 0.5 });
export const HONK = Object.freeze({ lamp: 0.7 });
export { DUST, RING, SEAT_FRAME };
/** @typedef {{ perched?: unknown, perchHold?: unknown, idleTime?: number, ground?: { y: (x: number, z: number) => number }, cat?: THREE.Object3D, fx?: { burst: (p: THREE.Vector3, c: number, n: number) => void }, reducedMotion?: boolean, climbT?: number, fair?: object | null, leaping?: boolean }} RSession */
/** @typedef {{ perchY?: number, inputActive?: boolean, inputDirection: () => { x: number, z: number }, forward?: () => unknown, startClimb?: (arc: ReturnType<typeof climbArc>) => void }} RPlayer */
/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, ground?: { y: (x: number, z: number) => number, flat?: boolean, tilt?: (x: number, z: number, yaw: number, out: { pitch: number, roll: number }) => void }, colliders?: { x: number, z: number, r: number, dot?: boolean }[], progression?: { state?: unknown, recordSighting?: (k: string) => void } | null, free?: boolean, audio?: Parameters<typeof createMoonSound>[0], tier?: { shadows?: boolean, name?: string, rung?: number } | null, perches?: typeof P.MOON_PERCHES, onDismount?: () => void, onFrame?: (dt: number, t: number, o: object) => void }} RCtx */
const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: false });

// createRoverLive(ctx) -> { update, promptAt, interact, credit, hooks..., state, dispose }
// ctx: { scene, ground, colliders, reducedMotion, tier, audio, progression, onDismount }
export function createRoverLive(/** @type {RCtx} */ ctx) {
  const { scene, reducedMotion = false } = ctx;
  const ground = ctx.ground ?? { y: P.moonY, flat: false };
  const colliders = ctx.colliders ?? /** @type {{ x: number, z: number, r: number, dot?: boolean }[]} */ (/** @type {unknown} */ (P.MOON_COLLIDERS));
  const progression = ctx.progression ?? null;
  const free = ctx.free ?? ROVER_FREE; // (a test or a picture may ask for the Rover Tour)
  const sound = createMoonSound(ctx.audio ?? null);
  const lite = ctx.tier?.shadows === false;
  const low = !!ctx.tier && (ctx.tier.name === 'low' || (ctx.tier.rung ?? 0) >= 3);
  const dustMax = reducedMotion || lite ? 0 : low ? DUST.low : DUST.max;
  const env = { colliders, bounds: P.MOON_BOUNDS, ground };
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);

  // ---- Dot herself -------------------------------------------------------------------------------------------------------
  const dot = buildDot();
  const body = new THREE.Group(); // the whole of her: the walk's tilt and bounce go on this; the model inside faces the way the cat does (-z)
  body.name = 'moon:dot';
  const model = dot.group;
  model.rotation.y = Math.PI;
  body.rotation.order = 'YXZ';
  body.add(model);
  scene.add(body);
  const sim = createRover(P.DOT_PARK.x, P.DOT_PARK.z, P.DOT_PARK.yaw);
  const parkCollider = { x: sim.x, z: sim.z, r: P.DOT_PARKED_R, dot: true };
  const tilt = { pitch: 0, roll: 0 };
  const tiltWant = { pitch: 0, roll: 0 };
  let wheelSpin = 0;
  let lampFlash = -10;
  let bounceAt = -10;
  let clock = 0;

  const ring = createDotRing(scene);
  const dust = createDust(scene, dustMax, gy);
  const { puffs, pool } = dust;
  const V = new THREE.Vector3();

  // ---- who is where ------------------------------------------------------------------------------------------------------
  let riding = /** @type {{ seat: number } | null} */ (null); // { seat } while she is on Dot
  let hookSession = /** @type {{ fair?: object | null, leaping?: boolean, perched?: unknown, perchHold?: unknown, cat?: THREE.Object3D } | null} */ (null);
  let hookOrig = /** @type {object | null | undefined} */ (null);
  let installed = false;
  let wantMount = false;
  let wantOut = false;
  let camera = /** @type {THREE.Camera | null} */ (null);
  let camW = 0;
  const handback = createCameraHandback(); // the ride's framing, given back gently once she is off
  let tourS = 0;
  let rode = false; // counted on the journal page this walk
  let told = false;
  let target = /** @type {{ kind: string, line: string } | null} */ (null);
  const occupant = /** @type {(string | null)[]} */ ([null, null]); // 'me' | 'friend' | null, by seat
  const seatRec = { x: 0, z: 0, y: DOT_SEATS[0].y, yaw: 0, pose: 'requestPet', moonRover: true, ride: false };
  const stickZero = { x: 0, z: 0 };
  const before = new THREE.Vector3();
  const off = new THREE.Vector3();
  const pos = { x: 0, z: 0 };

  function setParked(/** @type {boolean} */ on) {
    const i = colliders.indexOf(parkCollider);
    if (on) {
      parkCollider.x = sim.x;
      parkCollider.z = sim.z;
      if (i < 0 && Object.isExtensible(colliders)) colliders.push(parkCollider); // (a test's frozen list has no room for her: she is then no collider)
    } else if (i >= 0) colliders.splice(i, 1);
  }
  setParked(true);

  // the seat's place in the world (Dot's frame turned by her heading)
  const seatWorld = (/** @type {number} */ seat, /** @type {{ x: number, z: number }} */ out) => seatWorldAt(sim, seat, out);
  function placeDot() {
    const y = gy(sim.x, sim.z);
    const bounce = reducedMotion ? 0 : Math.max(0, BOUNCE.height * Math.sin(Math.PI * Math.min(1, (clock - bounceAt) / BOUNCE.secs))) * (clock - bounceAt < BOUNCE.secs ? 1 : 0);
    body.position.set(sim.x, y + bounce, sim.z);
    body.rotation.set(tilt.pitch, sim.yaw + Math.PI, tilt.roll);
    return bounce;
  }

  const leap = createRideLeap({ floor: gy, reducedMotion });
  const aim = { x: 0, y: 0, z: 0 };

  // ---- the walk's hooks (session.fair) -----------------------------------------------------------------------------------
  function seatCat(/** @type {THREE.Object3D} */ cat, /** @type {RPlayer} */ player, /** @type {RSession} */ session) {
    const seat = /** @type {{ seat: number }} */ (riding).seat;
    seatWorld(seat, pos);
    seatRec.x = pos.x;
    seatRec.z = pos.z;
    seatRec.y = DOT_SEATS[seat].y;
    seatRec.yaw = sim.yaw + Math.PI;
    session.perched = seatRec;
    session.perchHold = seatRec;
    player.perchY = seatRec.y;
    const bounce = placeDot();
    cat.position.set(pos.x, gy(sim.x, sim.z) + seatRec.y + bounce, pos.z);
    cat.rotation.y = sim.yaw + Math.PI;
    session.idleTime = 0;
  }

  function board(/** @type {THREE.Object3D} */ cat, /** @type {RPlayer} */ player, /** @type {RSession} */ session) {
    const seat = occupant[0] === 'friend' ? 1 : 0;
    occupant[seat] = 'me'; // the seat is hers from the take-off
    setParked(false);
    // she leaps in (game/rideleap.js), onto the seat wherever Dot has got to; the stick drives once she has landed
    const to = () => { seatWorld(seat, aim); aim.y = gy(sim.x, sim.z) + DOT_SEATS[seat].y; return aim; };
    leap.begin({ cat, player, session }, { to, abort: () => { occupant[seat] = null; if (!occupant.includes('friend')) setParked(true); }, land: () => {
      riding = { seat };
      if (seat === 0 && !free) tourS = tourNearest(sim.x, sim.z);
      seatCat(cat, player, session);
      sound.chirp();
      if (!rode) {
        rode = true;
        try { progression?.recordSighting?.('mnrover'); } catch { /* a stand-in save */ }
      }
      if (!told) { told = true; say('moon-rover-drive', phrase('moon.rover.drive')); }
    } });
  }

  function getOut(/** @type {THREE.Object3D} */ cat, /** @type {RPlayer} */ player, /** @type {RSession} */ session) {
    const seat = /** @type {{ seat: number }} */ (riding).seat;
    const to = dismountSpot(sim, env, null);
    occupant[seat] = null;
    riding = null;
    session.perched = null;
    session.perchHold = null;
    cat.rotation.set(0, sim.yaw + Math.PI, 0);
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    leap.begin({ cat, player, session }, { to: () => down }, true); // and a jump down, the same way
    if (seat === 0 || occupant[0] !== 'friend') { sim.speed = 0; }
    if (!occupant.includes('me') && !occupant.includes('friend')) setParked(true);
    sound.click();
    ctx.onDismount?.();
  }

  function drive(/** @type {number} */ dt, /** @type {number} */ t, /** @type {THREE.Object3D} */ cat, /** @type {RPlayer} */ player, /** @type {RSession} */ session) {
    const seat = /** @type {{ seat: number }} */ (riding).seat;
    const driver = seat === 0; // the cat in the other seat only sits (and honks)
    before.copy(cat.position);
    if (driver) {
      const active = !!player.inputActive;
      let ix = 0;
      let iz = 0;
      if (active) { const d = player.inputDirection(); ix = d.x; iz = d.z; }
      if (free) stepRover(sim, active ? { x: ix, z: iz } : stickZero, dt, env);
      else {
        tourS += ROVER.tourSpeed * dt;
        const p = tourPoint(tourS);
        sim.x = p.x; sim.z = p.z; sim.yaw = p.yaw; sim.speed = ROVER.tourSpeed; sim.touch = false;
      }
    }
    // the ground's lean: Dot tilts to the slope, eased
    easeTilt(ground, sim, tilt, tiltWant, dt);
    seatCat(cat, player, session);
    // the camera: carried by however far she has just been moved, then a little further out
    if (camera) {
      off.copy(cat.position).sub(before);
      camera.position.add(off);
      camW += (1 - camW) * Math.min(1, dt * SEAT_FRAME.camEase);
      applyDriveCamera(camera, cat.position, camW, sim, gy, V);
      handback.keep(camera, cat.position, camW);
    }
  }

  const { downSpot, hopDown } = createHopDown(ctx, progression, ground, colliders, gy);

  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: THREE.Object3D, player: RPlayer, session: RSession }} */ { cat, player, session }) {
      if (!installed) return;
      ctx.onFrame?.(dt, t, { cat, player, session }); // milestone 5: the telescope holds her still while it is open (world/moonstarlive.js)
      leap.step(dt);
      if (wantMount && !riding && !leap.on) { wantMount = false; board(cat, player, session); }
      if (wantOut && riding) { wantOut = false; getOut(cat, player, session); }
      wantMount = false;
      wantOut = false;
      if (riding) drive(dt, t, cat, player, session);
      else if (camW > 0) {
        camW = Math.max(0, camW - dt * SEAT_FRAME.camEase * (camW + 0.3));
        if (camW < 0.004) camW = 0;
        handback.ease(camera, cat.position, camW);
      }
    },
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: THREE.Object3D, session: RSession }} */ { cat, session }) {
      if (!riding) return;
      if (session.perched !== seatRec) { session.perched = seatRec; }
      session.perchHold = seatRec;
      // she leans with Dot (after game/avatar.js has posed her)
      cat.rotation.order = 'YXZ';
      cat.rotation.x = tilt.pitch;
      cat.rotation.z = tilt.roll;
    },
    jump({ cat, player, session } = /** @type {any} */ ({})) {
      if (leap.on) return true;
      if (!riding) return hopDown(cat, player, session); // (the Skip Ridge fix) on a stone with no higher one in reach the press is a hop to the dust
      bounceAt = clock; // the paw button: a small bounce, render only
      return true;
    },
    pawKind(/** @type {THREE.Object3D} */ cat, /** @type {RPlayer} */ player, /** @type {RSession} */ session) { return riding || leap.on ? 'none' : downSpot(cat, player, session) ? 'down' : null; },
    canBoard() { return false; },
    groundSpot() { if (leap.on) { const at = leap.spot; return { x: at.x, z: at.z }; } if (!riding) return null; const to = dismountSpot(sim, env, null); return { x: to.x, z: to.z }; },
    dispose() {},
  };

  function install(/** @type {RSession} */ session) {
    if (installed || !session) return;
    hookSession = session;
    hookOrig = session.fair;
    session.fair = { ...(hookOrig ?? {}), ...hooks, riding: null };
    installed = true;
  }

  const offCall = bus.on('tip:did', (/** @type {{ id?: string } | null | undefined} */ e) => {
    if (!e || e.id !== 'call' || !riding) return;
    honk();
  });
  function honk() {
    lampFlash = clock;
    sound.honk();
  }

  // ---- the prompts -------------------------------------------------------------------------------------------------------
  function decide(/** @type {{ x: number, y: number, z: number } | null | undefined} */ catPos) {
    if (!catPos) return null;
    if (riding) {
      if (riding.seat === 1 && occupant[0] === 'friend') return { kind: 'honk', line: phrase('moon.rover.honk') };
      return { kind: 'out', line: phrase('moon.rover.out') };
    }
    if (occupant.includes('me')) return null;
    if (dist(catPos, sim) < P.DOT_REACH && Math.abs(catPos.y - gy(sim.x, sim.z)) < 1.2 && !hookSession?.perched && !hookSession?.leaping) return { kind: 'in', line: phrase('moon.rover.prompt') };
    return null;
  }

  // ---- other cats (credit) -----------------------------------------------------------------------------------------------
  const credit = (/** @type {Parameters<typeof creditRover>[0]} */ ev) => creditRover(ev, { occupant, sim, setParked });

  placeDot();

  return {
    group: body,
    ring,
    dot,
    sim,
    get riding() { return !!riding; },
    get seat() { return riding ? riding.seat : -1; },
    get state() { return { riding: !!riding, seat: riding ? riding.seat : -1, x: sim.x, z: sim.z, yaw: sim.yaw, speed: sim.speed, grade: sim.grade, camW, occupant: occupant.slice(), parked: colliders.includes(parkCollider), tourS, lamp: clock - lampFlash < HONK.lamp }; },
    hooks,
    install,
    promptAt(/** @type {{ x: number, y: number, z: number } | null | undefined} */ catPos) {
      target = decide(catPos);
      return target ? target.line : null;
    },
    interact() {
      if (!target) return null;
      const t = target;
      target = null;
      if (t.kind === 'in') wantMount = true;
      else if (t.kind === 'out') wantOut = true;
      else if (t.kind === 'honk') honk();
      return t.kind;
    },
    credit,
    // the area life's own frame (before the player-aware hook runs): the walk's session, the camera, Dot's look
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y: number, z: number } | null | undefined} */ catPos, /** @type {THREE.Camera | null | undefined} */ cam, /** @type {RSession | null | undefined} */ session) {
      const step = dt > 0 ? dt : 0;
      clock += step;
      camera = cam ?? camera;
      if (session) install(session);
      // a friend driving: Dot is where they are
      if (!riding && occupant[0] === 'friend') { tilt.pitch = 0; tilt.roll = 0; }
      if (!riding) { if (sim.speed > 0 && !occupant.includes('friend')) sim.speed = 0; }
      // the wheels turn as she rolls; the lamp is dim, bright on a honk or when she is driving at dusk (it is always dusk)
      wheelSpin += (sim.speed / 0.36) * step;
      for (const a of dot.axles) a.rotation.x = wheelSpin;
      const flash = clock - lampFlash < HONK.lamp ? 1 : 0;
      setLamp(dot, flash, riding || flash || (hookSession && occupant.includes('friend')) ? 1 : 0);
      placeDot();
      // the hint ring: round her while she waits, bright and slow when a press would hop her in
      if (!riding && !occupant.includes('friend') && catPos) updateDotRing(ring, sim, catPos, t, gy(sim.x, sim.z), reducedMotion);
      else ring.visible = false;
      dust.step(step, riding !== null, sim);
      // (milestone 5) the draw budget: Dot parked far from her is a dot on the horizon (six draws with her shadow): not drawn beyond FAR_DRAWN m, and the
      // dust mesh (an always-drawn InstancedMesh) only while a puff is alive. A friend driving, or her riding, always draws her.
      body.visible = !catPos || riding !== null || occupant.includes('friend') || dist(catPos, sim) <= FAR_DRAWN;
      if (puffs) puffs.visible = riding !== null || pool.some((p) => p.age < DUST.ttl);
    },
    dispose() {
      leap.finish();
      offCall?.();
      sound.dispose();
      setParked(false);
      if (hookSession && hookSession.fair && installed) {
        if (hookSession.perched === seatRec) { hookSession.perched = null; hookSession.perchHold = null; }
        hookSession.fair = hookOrig;
      }
      if (hookSession?.cat?.rotation && riding) { hookSession.cat.rotation.x = 0; hookSession.cat.rotation.z = 0; }
      installed = false;
      removeParts(scene, [body, ring, ...(puffs ? [puffs] : [])]);
      puffs?.dispose?.();
    },
  };
}
