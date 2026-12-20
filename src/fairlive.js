// =============================================================================
// The Fairground's rides in the walk: the simulation (src/fairsim.js) drawn
// on the models world/fair.js built, and the cat's ride on them.
//
// game/walk.js builds one for a Fairground walk (session.fair; every other
// place has NO_FAIR). main.js calls update() once a frame after the player
// has moved, and late() after the cat has been posed. game/interactions.js
// asks jump() first whenever the jump button is pressed.
//
// THE CLOCK is the time of day (seconds; `now`, which a test or a picture
// replaces). The rides are a pure function of it (fairsim.js), so they run
// whether anyone is on them or not, they are where they should be after a
// pause, and two devices in the same walk see the same horse at the same
// place with nothing sent between them. Nothing here uses the network.
//
// THE RIDE. A seat is a perch record that fairsim.js moves. Getting on is
// jump() (the jump key, or the paw button on touch): it puts the session's
// `perched` on the seat, exactly as game/interactions.js does for a roof.
// From then on update() carries her. Getting off is what it is for any
// perch: jump again, or push the stick (game/avatar.js clears `perched`);
// late() sees that the same frame and brings her down to free ground beside
// the ride (fairsim.js dismountSpot) in a short hop, never a drop.
//
// THE COST. Moving a ride is setting the rotation of Groups that step 1 built
// to turn; nothing is added to the scene, no draw call, and update() and
// late() allocate nothing. The bulbs' chase and the bunting's flutter are
// five shared shader numbers (world/fairkit.js setFairClock), set here.
// =============================================================================
import { createFairSim, RIDE } from './fairsim.js';
import { createFairLeap } from './fairleap.js';
import { waterClearance } from './world/water.js';
import { FLAT_GROUND } from './ground.js';
import { setFairClock, setFairCat, FAIR_CLOCK } from './world/fairkit.js';
import { createFairAlive } from './fairalive.js';
import { createRideCamera, WHEEL_CAM } from './fairlivecam.js';
import { createFairSounds, TUNE, MIDWAY } from './fairlivesound.js';

export { TUNE, MIDWAY, WHEEL_CAM };

export { NO_FAIR } from './fairnone.js';

// The time of day in seconds, to the sub-millisecond (Date.now() alone steps
// in whole milliseconds, which shows as a shimmer on a fast ride).
export function wallClock() {
  const p = globalThis.performance;
  return p && Number.isFinite(p.timeOrigin) ? (p.timeOrigin + p.now()) / 1000 : Date.now() / 1000;
}

/** @type {(T: number, i: number, wheelAngle: number, reducedMotion: boolean, numGondolas: number) => number} */
// gondolaSwing(T, i, wheelAngle, reducedMotion) → the extra rotation (radians) for gondola i due to pendulum swing
export function gondolaSwing(T, i, wheelAngle, reducedMotion, numGondolas) {
  if (reducedMotion) return 0;
  // swing frequency: 0.5 Hz (a 2 second period), giving a smooth oscillation
  const swingFreq = 0.5;
  // each gondola has a different phase based on its index
  const phase = (i / numGondolas) * Math.PI * 2;
  // base swing: a gentle oscillation (up to 0.06 radians ≈ 3.4 degrees)
  const baseSwing = Math.sin(T * swingFreq * Math.PI * 2 + phase) * 0.06;
  // modulate by wheel speed: more swing when stationary, less when rotating fast
  const wheelSpeed = Math.abs(Math.sin(wheelAngle * 0.5));  // 0 to 1, peaks at quarter turns
  const speedFactor = 1 - wheelSpeed * 0.7;  // 0.3 to 1: more swing at low speed
  return baseSwing * speedFactor;
}

// poseRides(rides, sim, opts): the models, where the simulation says they are. Only ever sets the position or rotation of the
// Groups step 1 built to move, and the gondolas' tubs (opts.still: the seat id she rides, whose tub holds still under her).
export function poseRides(rides, sim, { now = wallClock, reducedMotion = false, still = /** @type {string | null} */ (null) } = {}) {
  const A = sim.angles;
  const m = rides.merryGoRound;
  m.turn.rotation.y = A.mgr;
  for (let i = 0; i < m.horses.length; i++) m.horses[i].position.y = sim.mgr.deckY + A.mgrBob[i];
  m.musicBoxDrum.rotation.x = A.mgrDrum;
  // the wheel turns about its hub; each gondola turns back by as much, and so hangs upright
  const w = rides.wheel;
  w.turn.rotation.z = A.wheel;
  // the swing is the tub's, about the bar it hangs from: the gondola (and its seat, where the cat sits) stays exactly upright
  const T = now();
  for (let i = 0; i < w.gondolas.length; i++) {
    w.gondolas[i].rotation.z = -A.wheel;
    const tub = w.gondolas[i].children[0];
    if (tub) tub.rotation.z = still === `wheel-gondola-${i}` ? 0 : gondolaSwing(T, i, A.wheel, reducedMotion, w.gondolas.length);
  }
  // the teacups' floor turns one way, each cup on it the other
  const c = rides.teacups;
  c.turn.rotation.y = A.cups;
  for (let i = 0; i < c.cups.length; i++) c.cups[i].rotation.y = sim.cups.list[i].spin0 + A.cupSpin;
  // the Viking boat swings about its beam
  rides.boat.swing.rotation.x = A.boat;
  // the caterpillar: each car on the rails where the train is, nose along the track
  const t = rides.coaster;
  for (let i = 0; i < t.cars.length; i++) {
    const s = sim.coaster.cars[i];
    t.cars[i].position.set(s.px, s.py, s.pz);
    t.cars[i].rotation.set(-s.pitch, Math.atan2(s.tx, s.tz), 0, 'YXZ');
  }
}

// How long the hop down from a seat `h` metres up takes: quick from a horse,
// under a second from the top of the big wheel.
export const hopDownTime = (h) => Math.min(0.9, 0.28 + 0.05 * Math.max(0, h));



// The camera while she rides, by ride: how it is placed is cameraFor below.
const EARS_BACK = 0.8; // radians: an ear laid back (the animator's upright ear is 0.22)

// createFairLive(scene, area, opts) → the Fairground's rides for one walk.
//   area               world/fair.js's record (rides, anchors, colliders, bounds, waters)
//   opts.camera        the game's camera (the rides place it while she is on one)
//   opts.reducedMotion no wobble after the teacups
//   opts.ground        the walk's ground (src/ground.js); the Fairground's is flat
//   opts.weather       the walk's weather ({ condition, isRaining(), rainbowVisible }): rain, clearing and golden hour change the fair's lights and air (fairwx.js)
//   opts.now()         the clock, in seconds
//   opts.onEvent(e)    { type: 'ride', ride } the first frame on a ride's seat, { type: 'hop' },
//                      { type: 'dismount' } when she is down, { type: 'note', freq, volume } the tune,
//                      { type: 'lookout' } onto the lookout at the top of the big wheel,
//                      { type: 'slide' } off down the helter-skelter, { type: 'slide-end' } onto its mat,
//                      { type: 'boat-lap' } a whole swing of the boat ridden to the end (it pays: game/fairplay.js),
//                      { type: 'calliope', freq, chord: [f, f], volume } the bass and chord of each bar, { type: 'murmur' | 'bell', volume } the crowd, the merry-go-round's bell (MIDWAY),
//                      { type: 'boat-whoosh' | 'boat-creak', volume } the swing of the Viking boat, heard from near it
/** @typedef {Parameters<ReturnType<typeof createFairLeap>['begin']>} Begin */
/** @typedef {{ halt?: () => void, perchY?: number, inputActive?: boolean, inputDirection?: () => { x: number, z: number } | null }} Rider */
export function createFairLive(scene, area, { camera = null, reducedMotion = false, scale = 1, now = wallClock, onEvent = () => {}, ground = FLAT_GROUND, weather = null, fest = {} } = /** @type {any} */ ({})) {
  const sim = createFairSim(area, { reducedMotion });
  const rides = area.rides;
  const musicBox = rides.merryGoRound.musicBoxDrum.parent.position; // the music box stands behind the merry-go-round
  const env = {
    colliders: area.colliders,
    bounds: area.bounds,
    wet: (x, z, margin) => waterClearance(area.waters, x, z) < margin,
  };

  let riding = /** @type {import('./coop/rides.js').RideSpot | null} */ (null);   // the seat she is on
  let lastSeat = /** @type {import('./coop/rides.js').RideSpot | null} */ (null); // the seat she last hopped from
  let rodeRide = /** @type {string | null} */ (null); // the ride whose 'ride' event has been raised for this go
  // the hop down: from (x0, z0) at height h0 to (x1, z1) on the ground
  const hop = { on: false, u: 0, dur: 0.3, x0: 0, z0: 0, x1: 0, z1: 0, h0: 0 };
  let wobble = 0;
  let prevXZ = /** @type {{ x: number, z: number } | null} */ (null);
  // beauty pass 3: kicked confetti, steam and a firework (fairalive.js), drawn only when the scene can take them
  const alive = scene?.add ? createFairAlive({ scene, reducedMotion, scale, area, onEvent, weather, ground, fest }) : null;
  let boatSwung = false; // on the boat, and it has swung since she got on: the lap is hers once it is calm again

  // the ride's camera: w is how much of it is in the picture (0: the game's own)
  const push = { x: 0, z: 0 };
  const rideCam = createRideCamera({ sim, musicBox, camera });
  const { noteBoardSide } = rideCam;
  const sounds = createFairSounds({ sim, area, onEvent });
  const paws = { x: 0, y: 0, z: 0 };

  // A seat's height, and the hop's, are metres above the ground under them.
  const gy = (x, z) => (ground.flat ? 0 : ground.y(x, z));
  const leap = createFairLeap({ gy, reducedMotion });
  const catAt = (cat, player) => { paws.x = cat.position.x; paws.z = cat.position.z; paws.y = player.perchY ?? 0; return paws; };

  function seatCat(seat, cat, player, session) {
    session.perched = seat;
    // jumped on with the stick still held: it holds her until it is let go (climbing.js stickTakesOff)
    session.perchHold = player.inputActive ? seat : null;
    player.perchY = seat.y;
    cat.position.set(seat.x, gy(seat.x, seat.z) + seat.y, seat.z);
    cat.rotation.y = seat.yaw;
    player.halt?.();
  }

  // Leaps in (fairleap.js): from where she stands to a seat, the chute or a perch, in the air on nothing until landLeap.
  const beginLeap = (/** @type {Begin[0]} */ kind, /** @type {{ x: number, y: number, z: number } | null} */ rec, /** @type {Begin[2]} */ cat, /** @type {Rider} */ player, /** @type {Begin[4]} */ session) => { riding = null; leap.begin(kind, /** @type {Begin[1]} */ (rec), cat, player, session); };
  function landLeap(/** @type {NonNullable<ReturnType<typeof leap.step>>} */ e, /** @type {Begin[2]} */ cat, /** @type {Rider} */ player, /** @type {Begin[4]} */ session) {
    const rec = e.rec;
    session.leapArc = null;
    if (e.kind === 'perch') { // the deck's perch: an ordinary one
      session.perched = rec;
      session.perchHold = player.inputActive ? rec : null;
      player.perchY = rec.y;
      cat.position.set(rec.x, gy(rec.x, rec.z) + rec.y, rec.z);
      player.halt?.();
      return;
    }
    if (e.kind === 'slide') sim.startSlide(); else if (rec.seatKind === 'car') sim.departNow(); // the train leaves a beat after she sits down
    riding = rec;
    seatCat(rec, cat, player, session);
    if (e.kind === 'slide') onEvent({ type: 'slide' }); else if (rec.seatKind === 'lookout') onEvent({ type: 'lookout' }); // (the lookout at the top of the big wheel is discovery F)
  }
  function startHopDown(/** @type {Begin[1]} */ seat, /** @type {Begin[2]} */ cat, /** @type {Rider} */ player, /** @type {Begin[4]} */ session) {
    // the way she pushed the stick (a one-off question, as she gets off), or
    // straight off the seat when she pressed jump
    const d = player.inputActive ? player.inputDirection?.() ?? null : null;
    push.x = d ? d.x : 0; push.z = d ? d.z : 0;
    const to = sim.dismountSpot(seat, push, env);
    hop.on = true; hop.u = 0;
    hop.x0 = seat.x; hop.z0 = seat.z; hop.h0 = seat.y;
    hop.x1 = to.x; hop.z1 = to.z;
    hop.dur = hopDownTime(seat.y);
    player.perchY = seat.y;
    cat.position.set(seat.x, gy(seat.x, seat.z) + seat.y, seat.z);
    if (seat.seatKind === 'cup') wobble = RIDE.WOBBLE_TIME; // out of a teacup: a few wobbly steps
    if (!reducedMotion) { session.climbT = hop.dur; session.leapArc = { dx: seat.x - to.x, dy: seat.y, dz: seat.z - to.z }; } // drawn as a jump down (the 'drop' poses)
    riding = null; lastSeat = null; rodeRide = null;
  }

  // Step 3: the games, the finds and the visitors (src/fairshow.js), attached
  // by the walk once it has made them. Run here, after the rides have moved her.
  let show = /** @type {{ games: unknown, actionFor: () => unknown, act: (a: unknown) => unknown, meow: (p: unknown) => number, update: (dt: number, t: number, c: unknown) => void, dispose: () => void } | null} */ (null);
  let friend = () => null; // couch play: the seat the other cat is on, which a jump does not take (src/coop/rides.js)

  // A co-walker's seat by its id (src/remotecats.js, partner-height): every
  // seat but the helter-skelter's, which each device slides on its own clock.
  const seatIds = new Map(sim.seats.filter((s) => s.rideId !== 'slide').map((s) => [s.id, s]));

  const api = {
    sim,
    env,
    seatById(id) { return seatIds.get(id) ?? null; },
    get show() { return show; },
    get games() { return show ? show.games : null; },
    friendSeat(f) { friend = f ?? (() => null); },
    attach(s) { show = s ?? null; return api; },
    actionFor() { return show && !riding && !hop.on && !leap.on ? show.actionFor() : null; },
    act(action) { return show ? show.act(action) : false; },
    meow(pos) { return show ? show.meow(pos) : 0; },
    get riding() { return riding; },
    get wobble() { return wobble; },
    get hopping() { return hop.on || leap.on; },
    get leaping() { return leap.on; }, // in the air on the way onto a seat or a perch (game/leap.js)
    get cameraWeight() { return rideCam.weight(); },

    // groundSpot() → { x, z } where she would be put down right now, or null
    // when she is on the ground already. (For the mid-walk note: game/walkresume.js.)
    groundSpot() {
      if (hop.on) return { x: hop.x1, z: hop.z1 };
      if (!riding) return null;
      const to = sim.dismountSpot(riding, null, env);
      return { x: to.x, z: to.z };
    },

    // canBoard(cat, player, session): would the jump button put her on a ride
    // now? (For the jump hint: game/tips.js.)
    canBoard(cat, player, session) {
      if (hop.on || leap.on || riding) return false;
      return sim.jumpTarget(catAt(cat, player), session.perched ?? null, null, 0, friend())?.type === 'board';
    },

    // pawKind(cat, player, session) → what the jump button would do on a ride
    // now, for the paw's badge (game/tips.js): 'up' onto a seat (from the
    // ground, a perch or another seat), 'down' off one (or down the slide),
    // 'none' when it would do nothing (waiting on the boarding deck or the
    // coaster's platform for the next one), null when it is not the rides'
    // business. Asked with no slack: the jump reaches a little further
    // (RIDE.JUMP_SLACK), so a press always finds the seat the paw promised.
    pawKind(cat, player, session) {
      if (hop.on || leap.on) return 'none';
      const t = sim.jumpTarget(catAt(cat, player), session.perched ?? null, lastSeat, 0, friend());
      if (!t) return null;
      if (t.type === 'board' || t.type === 'hop') return 'up';
      if (t.type === 'stay') return 'none';
      return 'down';
    },

    // jump({ cat, player, session }) → true when a ride took the jump.
    jump({ cat, player, session }) {
      if (hop.on || leap.on) return true; // in the air: nothing to do
      const from = session.perched ?? null;
      const t = sim.jumpTarget(catAt(cat, player), from, lastSeat, RIDE.JUMP_SLACK, friend());
      if (!t) return false;
      if (t.type === 'board' || t.type === 'hop') {
        lastSeat = t.type === 'hop' ? riding : null;
        if (/** @type {NonNullable<typeof t.seat>} */ (t.seat).rideId === 'cups') noteBoardSide(sim.cups.cx, sim.cups.cz);
        if (/** @type {NonNullable<typeof t.seat>} */ (t.seat).rideId === 'boat') noteBoardSide(sim.boat.cx, sim.boat.cz);
        beginLeap('seat', /** @type {Parameters<typeof leap.begin>[1]} */ (t.seat), cat, player, session); // she leaps in; landLeap seats her and, in a coaster car, sends the train off
        onEvent({ type: 'hop', ride: /** @type {NonNullable<typeof t.seat>} */ (t.seat).rideId });
        return true;
      }
      if (t.type === 'stay') return true; // waiting where she is for the next seat to come by
      if (t.type === 'slide') {
        // off the gallery and down the helter-skelter: she leaps onto the chute, and landLeap starts the slide
        lastSeat = null;
        noteBoardSide(sim.slide.cx, sim.slide.cz); sim.slide.claimed = true; // the chute is hers from take-off (cat two checks it: coop/rides.js)
        beginLeap('slide', /** @type {Parameters<typeof leap.begin>[1]} */ (t.seat), cat, player, session);
        return true;
      }
      if (t.type === 'static' && riding) {
        // off a seat onto one of the area's own perches (the boarding deck)
        lastSeat = null; rodeRide = null;
        beginLeap('perch', /** @type {Parameters<typeof leap.begin>[1]} */ (t.perch), cat, player, session);
        onEvent({ type: 'hop', ride: null });
        return true;
      }
      if (t.type === 'off' && riding) {
        const seat = riding;
        session.perched = null;
        startHopDown(seat, cat, player, session);
        return true;
      }
      return false;
    },

    // update(dt, t, { cat, player, session }): once a frame, after player.update.
    update(dt, t, { cat, player, session }) {
      const T = now();
      sim.setTime(T);
      poseRides(rides, sim, { now, reducedMotion, still: riding?.id ?? null });
      // the bulbs' chase and the bunting's flutter run on the same clock (none with reduced motion)
      setFairClock(T, reducedMotion);
      setFairCat(cat.position.x, cat.position.z, T, TUNE.NOTE, reducedMotion);
      {
        const sp = prevXZ && dt > 0 ? Math.hypot(cat.position.x - prevXZ.x, cat.position.z - prevXZ.z) / dt : 0;
        const onFoot = !session?.perched && !hop.on;
        if (alive) alive.update(dt, T, onFoot ? cat.position : null, FAIR_CLOCK.lit.value, sp, cat.rotation.y);
        prevXZ ??= { x: 0, z: 0 };
        prevXZ.x = cat.position.x; prevXZ.z = cat.position.z;
      }

      // the music box, the calliope, the crowd, the bells, the boat (fairlivesound.js)
      sounds.tick(T, cat, !session?.perched && !hop.on);

      rideCam.mark(cat);
      // The slide does not fade from under her while she is on it (src/treefade.js).
      {
        const hold = riding === sim.slide.chute;
        const coils = rides.helterSkelter.slideMeshes;
        if (coils) for (let i = 0; i < coils.length; i++) coils[i].userData.fadeHold = hold;
      }
      // The slide: she is on it until it ends (a pushed stick does not take
      // her off half way down), and it leaves her sitting on the mat.
      if (riding === sim.slide.chute) {
        if (sim.slide.done) {
          sim.endSlide();
          riding = sim.slide.mat;
          session.perched = riding;
          onEvent({ type: 'slide-end' });
        } else if (session.perched !== riding) {
          session.perched = riding;
        }
      }
      const perch = session.perched ?? null;
      const seat = perch && perch.fair ? perch : null;
      if (!(seat && seat.rideId === 'boat')) boatSwung = false;
      if (seat) {
        // carried: on the seat, at its height, facing the way it faces
        riding = seat;
        if (rodeRide !== seat.rideId) { rodeRide = seat.rideId; onEvent({ type: 'ride', ride: seat.rideId }); }
        if (seat.rideId === 'boat') {
          if (!sim.boat.calm) boatSwung = true;
          else if (boatSwung) { boatSwung = false; onEvent({ type: 'boat-lap' }); } // a whole swing with her aboard
        }
        player.perchY = seat.y;
        cat.position.set(seat.x, gy(seat.x, seat.z) + seat.y, seat.z);
        cat.rotation.y = seat.yaw;
      } else if (leap.on) {
        // the leap in: toward where the seat is NOW, along the arc (game/leap.js)
        const landed = leap.step(dt, cat, player);
        if (landed) landLeap(landed, cat, player, session);
      } else if (hop.on) {
        // the hop down: across in a straight line, down in an arc
        hop.u = Math.min(1, hop.u + dt / hop.dur);
        const k = hop.u * hop.u * (3 - 2 * hop.u);
        const y = hop.h0 * (1 - hop.u * hop.u);
        const hx = hop.x0 + (hop.x1 - hop.x0) * k;
        const hz = hop.z0 + (hop.z1 - hop.z0) * k;
        cat.position.set(hx, gy(hx, hz) + y, hz);
        player.perchY = y;
        if (hop.u >= 1) {
          hop.on = false;
          session.leapArc = null;
          player.perchY = 0;
          player.halt?.();
          onEvent({ type: 'dismount' });
        }
      }
      if (wobble > 0) wobble = Math.max(0, wobble - dt);
      // A ride is not a rest: she does not get off one and curl straight up
      // for a nap (game/avatar.js counts how long she has been still).
      if (seat || hop.on || leap.on) session.idleTime = 0;

      // The camera (fairlivecam.js)
      rideCam.carry(cat, player, seat, hop.on || leap.on, dt);
      if (show) show.update(dt, t, { cat, player, session });
    },

    // late(dt, t, { cat, player, session }): once a frame, after the cat is
    // posed (game/avatar.js), which is where a pushed stick takes her off a
    // perch. If she has just left a seat, the hop down starts here, in the
    // same frame, so she is never drawn on the ground under the ride.
    late(dt, t, { cat, player, session }) {
      if (riding === sim.slide.chute && sim.slide.sliding && session.perched !== riding) {
        // still sliding: the stick does not take her off the chute
        session.perched = riding;
        player.perchY = /** @type {NonNullable<typeof riding>} */ (riding).y;
        cat.position.y = gy(/** @type {NonNullable<typeof riding>} */ (riding).x, /** @type {NonNullable<typeof riding>} */ (riding).z) + /** @type {NonNullable<typeof riding>} */ (riding).y;
      } else if (riding && session.perched !== riding) {
        if (!session.perched) startHopDown(riding, cat, player, session);
        else { riding = null; lastSeat = null; rodeRide = null; } // onto an ordinary perch: it has placed her
      }
      // going fast: ears back, and nose down the slope she is on (a cat enjoying it)
      const on = session.perched === riding ? riding : null;
      if (on && on.ears && !reducedMotion) {
        const parts = cat.userData?.parts;
        if (parts?.earL && parts?.earR && cat.userData.breed !== 'hagrid') { parts.earL.rotation.z = EARS_BACK; parts.earR.rotation.z = -EARS_BACK; }
      }
      if (on && on.pitch) { cat.rotation.order = 'YXZ'; cat.rotation.x = on.pitch * 0.7; }
      // after the teacups: a sway in her walk for a few steps, and nothing else
      if (wobble > 0 && !reducedMotion && !session.perched && !hop.on) {
        const k = wobble / RIDE.WOBBLE_TIME;
        cat.rotation.z += Math.sin(t * 7.5) * 0.2 * k;
      }
    },

    dispose() {
      alive?.dispose();
      if (show) { show.dispose(); show = null; }
      sim.endSlide();
      sim.resetChase();
      riding = null;
      lastSeat = null;
      hop.on = false;
      leap.cancel();
      rideCam.reset();
      wobble = 0;
    },
  };
  return api;
}
