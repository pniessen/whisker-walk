// =============================================================================
// THE SKATEBOARD ON A WALK (design 2026-12-10). A found board stands propped at each of the area's spots (spots.js). Beside one: "Hop on the skateboard". She leaps
// on (game/rideleap.js) and the board takes over the walk: her stick drives the pure simulation (boardsim.js), she stands on the deck in the riding pose (boardpose.js), she and the
// deck lean together, and the camera is pulled a little out and up. The action button is "Hop off" the whole ride, over every other offer (game/interactprompts.js reads
// session.fair.hopOff). She steps off by herself at the edge of the hard ground and after a bump, and is set down on a free spot when anything else needs her (a fight, a
// chase, a scare, a crossing, a gate, the walk's end). The board stays where she left it for the rest of the walk. Never a fall, never a way to be stuck.
//
// THE TRICKS (boardsim.js): the walk's own three buttons. Jump (Space, the paw button, A) is the ollie, meow (V, B) the kickflip, camera (C, Y) the spin; pulling the stick
// hard back is the tail stop. fair.jump and fair.trick (game/interactactions.js asks it first) take the press while she rides.
//
// HOW IT HOOKS IN (the sled's way, world/snowvillesledlive.js): on its first update it swaps the walk's `session.fair` for a copy with its own update, jump, trick, pawKind,
// canBoard and groundSpot, which hand over to the fair that was there while she is off the board. CO-WALK: `session.fair.riding = { id: 'skate' }`. Nothing is saved or sent
// beyond that: a partner's device draws her board and pose from it (boardguests.js). Cat two (couch play) rides the other board (boardsecond.js). Draws no random number and reads no clock.
// =============================================================================
import { bus } from '../events.js';
import { coop } from '../coopseam.js';
import { phrase } from '../clanphrases.js';
import { isWalkableAt } from '../player.js';
import { groundStrips } from '../render/pawprints.js';
import { FLAT_GROUND } from '../ground.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';
import { paceFor } from '../catstats/effects.js';
import { placePace } from '../placephysics.js';
import { createBoard, stepBoard, stepOffSpot } from './boardsim.js';
import { createBoardWorld } from './boardworld.js';
import { createBoardMesh, DECK_TOP } from './boardmesh.js';
import { applyBoardPose } from './boardpose.js';
import { SKATE_SPOTS, SKATE_GROUND } from './spots.js';
import { rideFrame, layRidden, boardInput } from './boardframe.js';
import { createGuests } from './boardguests.js';
import { createSecondRider } from './boardsecond.js';
import './words.js';

export const REACH = 1.4; // m: how near a board she is offered it
export const SKATE_FRAME = Object.freeze({ camOut: 0.3, camUp: 0.35, camEase: 2.4, lead: 1.2 });
const CAT_BUMP = 0.35;
const OVERHEAD = 1; // m: a co-walker drawn higher than this over the ground (a wheel's seat, a roof) is not in the board's way
const MOVED = 0.7; // m: further than this from where the board put her, and something else has moved her

/** @typedef {import('../types/skate.js').SkatePlayer} SkatePlayer */
/** @typedef {import('./boardworld.js').SkateArea} SkateArea */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../types/skate.js').SkateFair} Fair */
/** @typedef {import('../types/skate.js').SkateSession} Session */
/** @typedef {{ scene: import('three').Scene, areaData: SkateArea, areaId: string, player: SkatePlayer, ground?: typeof FLAT_GROUND, reducedMotion?: boolean }} SkateKit */

export function createBoardLive(/** @type {Session} */ session, /** @type {SkateKit} */ kit) {
  const { scene, areaData, areaId, player, reducedMotion = false } = kit;
  const ground = kit.ground ?? FLAT_GROUND;
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);
  const spots = /** @type {readonly import('./spots.js').SkateSpot[]} */ (/** @type {Record<string, readonly unknown[]>} */ (SKATE_SPOTS)[areaId] ?? []);
  const strips = groundStrips(scene, ground);
  const people = () => session.critters?.bumps ?? [];
  const circle = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z, r: CAT_BUMP });
  /** Who is in the way of cat one's board, or of couch play's cat two's (`two`): never the rider's own cat. */
  const movers = (two = false) => {
    const list = [...people(), ...(session.fair?.show?.bumps ?? []), ...[...(session.strayCats?.strays ?? []), ...(session.clanCats?.list ?? [])].filter((c) => c.group.visible !== false).map((c) => circle(c.group.position))];
    // co-walk partners and cat two (`local`), where they are drawn
    for (const e of session.remotes?.placed ?? []) if (e.group.visible && !(two && e.local) && (e.h ?? 0) < OVERHEAD) list.push(circle(e.group.position));
    if (two) list.push(circle(session.cat.position)); // cat one is not among the co-walkers
    return list;
  };
  const world = createBoardWorld({ area: areaData, strips, kind: SKATE_GROUND[areaId], circles: movers, ground });
  const worldTwo = createBoardWorld({ area: areaData, strips, kind: SKATE_GROUND[areaId], circles: () => movers(true), ground });
  const boards = spots.map((spot) => {
    const mesh = createBoardMesh();
    scene.add(mesh.group);
    mesh.prop(spot.x + Math.sin(spot.lean) * (spot.back ?? 0), gy(spot.x, spot.z), spot.z + Math.cos(spot.lean) * (spot.back ?? 0), spot.lean);
    return { spot, mesh, x: spot.x, z: spot.z, heading: spot.heading, by: /** @type {string | null} */ (null) }; // `by`: who is on it
  });
  const leap = createRideLeap({ floor: gy, reducedMotion });
  const handback = createCameraHandback();
  const seat = { x: 0, z: 0, y: DECK_TOP, yaw: 0, pose: 'follow', ride: false }; // 'follow' standing: the riding pose is drawn over it
  const tilt = { pitch: 0, roll: 0 }; // session.rideTilt: game/avatar.js (avatarSlopeTilt) leans her whole cat by it, with the deck
  const poseOpts = { reducedMotion, pushing: false, hold: false };
  const camLead = { x: 0, z: 0 }; // eased, so a spin swings the camera's gaze rather than jumping it
  let pressed = /** @type {'jump' | 'flip' | 'spin' | null} */ (null); // a trick button, until the next step takes it
  let tricksTold = false;
  const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });
  // The three touch buttons' words while she rides (touchui.js takes them off the bus; null puts the walk's back).
  const rideButtons = () => ({ pounce: { label: phrase('skate.btn.jump'), name: phrase('skate.name.jump') }, meow: { label: phrase('skate.btn.kickflip'), name: phrase('skate.name.kickflip') }, camera: { label: phrase('skate.btn.spin'), name: phrase('skate.name.spin') } });
  const onPhone = () => globalThis.document?.body?.classList?.contains('touch-mode') === true; // body.touch-mode (src/profile.js): the line names the buttons on screen
  const rideDo = (/** @type {import('three').Object3D} */ cat, /** @type {number} */ t) => { if (state) applyBoardPose(cat, state, t, poseOpts); };
  const placed = { x: 0, z: 0 };
  let state = /** @type {ReturnType<typeof createBoard> | null} */ (null); // set while she rides
  let on = /** @type {typeof boards[number] | null} */ (null); // the board under her, or leapt onto
  let camera = /** @type {import('three').PerspectiveCamera | null} */ (null);
  let camW = 0;
  let told = false;
  let installed = false;
  let orig = /** @type {Fair | null | undefined} */ (null);

  const free = (/** @type {number} */ x, /** @type {number} */ z, two = false) => isWalkableAt(areaData, x, z) && !movers(two).some((c) => Math.hypot(c.x - x, c.z - z) < c.r + CAT_BUMP);
  const offSpot = (/** @type {{ x: number, z: number, heading: number }} */ at) => stepOffSpot(at, (x, z) => free(x, z), world.rideable);
  const offSpotTwo = (/** @type {{ x: number, z: number, heading: number }} */ at) => stepOffSpot(at, (x, z) => free(x, z, true), world.rideable);
  /** The nearest board nobody is on, within `reach` of her (on her own level). */
  const near = (/** @type {Pt & { y?: number }} */ p, reach = REACH) => boards.filter((b) => !b.by && Math.hypot(p.x - b.x, p.z - b.z) <= reach && Math.abs((p.y ?? 0) - gy(b.x, b.z)) < 1)
    .sort((a, b) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(p.x - b.x, p.z - b.z))[0] ?? null;
  const edgeLine = () => (SKATE_GROUND[areaId] === 'open' ? phrase('skate.water') : phrase('skate.edge')); // (the Docks' only edges are water)
  const guests = createGuests({ scene, gy, near, rideable: world.rideable, reducedMotion });
  /** @type {ReturnType<typeof createSecondRider> | null} */ let second = null;

  const hopOff = { get line() { return phrase('skate.off'); }, interact: () => { if (state) getOff(); return 'off'; } };

  function seatCat() {
    const cat = session.cat;
    const s = /** @type {NonNullable<typeof state>} */ (state);
    const { lift, heading } = rideFrame(s, reducedMotion);
    seat.x = s.x;
    seat.z = s.z;
    seat.y = DECK_TOP + lift;
    seat.yaw = heading + Math.PI;
    session.perched = seat;
    session.perchHold = seat; // her stick drives the board: it never takes her off it (climbing.js stickTakesOff)
    session.idleTime = 0;
    player.perchY = DECK_TOP + lift;
    player.halt?.();
    // the deck rolls about the ground under its middle, so a leaning cat stands that far to the side of it
    const aside = -DECK_TOP * Math.sin(tilt.roll);
    placed.x = s.x - Math.cos(heading) * aside;
    placed.z = s.z + Math.sin(heading) * aside;
    cat.position.set(placed.x, gy(s.x, s.z) + DECK_TOP + lift, placed.z);
    cat.rotation.set(0, seat.yaw, tilt.roll);
    cat.userData.rideDo = rideDo;
    session.rideTilt = tilt;
  }

  /** A trick button: taken (true) the whole time she is on the board, so it never meows or opens the camera mid-ride. */
  function press(/** @type {'jump' | 'flip' | 'spin'} */ name) {
    if (!state) return false;
    if (state.mode === 'ride') pressed = name;
    return true;
  }

  /** The way she rolls off: the way she faces if the board can go that way, else the spot's way or back along it. */
  function startHeading(/** @type {typeof boards[number]} */ b, /** @type {number} */ facing) {
    const ways = [facing, b.heading, b.heading + Math.PI];
    return ways.find((h) => world.rideable(b.x + Math.sin(h) * 1.5, b.z + Math.cos(h) * 1.5)) ?? b.heading;
  }

  function hopOn(/** @type {typeof boards[number]} */ b) {
    const facing = session.cat.rotation.y - Math.PI;
    on = b;
    b.by = 'one';
    leap.begin({ cat: session.cat, player, session }, {
      to: () => ({ x: b.x, y: gy(b.x, b.z) + DECK_TOP, z: b.z }),
      land: () => {
        state = createBoard({ x: b.x, z: b.z, heading: startHeading(b, facing), run: placePace(paceFor(session.cat.userData.breed, session.cat.userData.stars), areaId) });
        tilt.roll = 0;
        tilt.pitch = 0;
        pressed = null;
        camLead.x = 0;
        camLead.z = 0;
        if (session.fair) { session.fair.riding = { id: 'skate' }; session.fair.hopOff = hopOff; }
        seatCat();
        b.mesh.lay(b.x, gy(b.x, b.z), b.z, state.heading);
        bus.emit('skate:buttons', rideButtons());
        if (!tricksTold) { tricksTold = true; say('skate-tricks', phrase(onPhone() ? 'skate.tricks' : 'skate.tricks.keys')); }
      },
      abort: () => { on = null; b.by = null; },
    });
  }

  /** Off the board. The board stays where it is. `now`: set down at once (something else needs her). `moved`: something else has already put her somewhere. */
  function getOff({ now = false, moved = false } = {}) {
    const s = state;
    const b = on;
    if (!s || !b) return;
    state = null;
    on = null;
    bus.emit('skate:buttons', null); // the walk's words back on the touch buttons (touchui.js), whatever took her off
    session.cat.userData.rideDo = undefined;
    session.rideTilt = null;
    session.cat.rotation.x = 0; // a tail stop's lift
    session.cat.rotation.z = 0;
    const at = s.from && !world.rideable(s.x, s.z) ? s.from : s; // set down in mid-air over a gap: the board goes back where the trick began
    b.x = at.x;
    b.z = at.z;
    b.heading = s.heading;
    b.by = null;
    b.mesh.lay(b.x, gy(b.x, b.z), b.z, b.heading);
    const mine = session.perched === seat || !session.perched;
    if (session.perched === seat) session.perched = null;
    if (session.perchHold === seat) session.perchHold = null;
    if (session.fair) { session.fair.riding = null; session.fair.hopOff = null; }
    if (mine) player.perchY = 0;
    if (s.why === 'edge' && !told) {
      told = true;
      say('skate-edge', edgeLine());
    }
    if (moved) return;
    const to = offSpot({ x: b.x, z: b.z, heading: b.heading });
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    player.halt?.();
    if (now) { session.cat.position.set(down.x, down.y, down.z); return; }
    leap.begin({ cat: session.cat, player, session }, { to: () => down }, true);
  }

  /** Anything else that wants her: she is set down first. */
  function interrupted() {
    const cat = session.cat;
    if (session.perched !== seat || Math.hypot(cat.position.x - placed.x, cat.position.z - placed.z) > MOVED) { getOff({ moved: true }); return true; }
    if (session.fight || session.chasing || (session.freezeTime ?? 0) > 0 || session.traversal?.busy || session.walkingOn) { getOff({ now: true }); return true; }
    return false;
  }

  function ride(/** @type {number} */ dt) {
    if (!state || !on || interrupted()) return;
    let input = boardInput(player, state.heading);
    if (pressed) { input = { ...input, [pressed]: true }; pressed = null; }
    const was = state;
    const bx = session.cat.position.x;
    const by = session.cat.position.y;
    const bz = session.cat.position.z;
    state = stepBoard(state, input, dt, world);
    if (was.mode === 'air' && state.mode !== 'air' && state.mode !== 'wobble') { // touchdown: the dust and the landing's tap
      session.fx?.burst(session.cat.position, 0xcbb8a0, 6);
      bus.emit('pounce:land', { water: false });
    }
    if (state.trick === 'tailstop' && was.trick !== 'tailstop') { // the scrape, off the tail
      session.fx?.burst({ x: state.x - Math.sin(state.heading) * 0.45, y: gy(state.x, state.z) + 0.05, z: state.z - Math.cos(state.heading) * 0.45 }, 0xcbb8a0, 5);
    }
    layRidden(on.mesh, state, gy(state.x, state.z), reducedMotion);
    const frame = rideFrame(state, reducedMotion);
    tilt.roll = -frame.deck; // her frame faces the other way round from the board's
    tilt.pitch = frame.pitch;
    poseOpts.pushing = (input.fwd ?? 0) > 0.2;
    poseOpts.hold = !!state.trick;
    seatCat();
    if (camera && !coop.shared) follow(camera, dt, bx, by, bz); // two cats on one screen: couch play has framed both
    if (state.mode === 'off') getOff();
  }

  // the walk's camera has just been placed round her old spot: carry it, and pull it a little out and up (the sled's framing)
  function follow(/** @type {import('three').PerspectiveCamera} */ cam, /** @type {number} */ dt, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz) {
    const s = /** @type {NonNullable<typeof state>} */ (state);
    const c = session.cat.position;
    const floor = c.y - (player.perchY ?? DECK_TOP) + DECK_TOP; // the gaze stays level through a hop
    camW += (1 - camW) * Math.min(1, dt * SKATE_FRAME.camEase);
    const out = 1 + SKATE_FRAME.camOut * camW;
    const vx = cam.position.x + c.x - bx - c.x;
    const vy = cam.position.y + c.y - by - c.y;
    const vz = cam.position.z + c.z - bz - c.z;
    cam.position.set(c.x + vx * out, c.y + vy * out + SKATE_FRAME.camUp * camW, c.z + vz * out);
    cam.position.y = Math.max(cam.position.y, gy(cam.position.x, cam.position.z) + 0.7);
    const lead = SKATE_FRAME.lead * camW * Math.min(1, s.v / (s.run * 1.6));
    const ease = Math.min(1, dt * SKATE_FRAME.camEase * 2);
    camLead.x += (Math.sin(s.heading) * lead - camLead.x) * ease;
    camLead.z += (Math.cos(s.heading) * lead - camLead.z) * ease;
    cam.lookAt(c.x + camLead.x, floor + 0.45, c.z + camLead.z);
    handback.keep(cam, c, camW);
  }

  function update(/** @type {number} */ dt) {
    leap.step(dt);
    if (coop.shared) camW = 0; // (nothing of the ride's framing to hand back)
    ride(dt);
    if (!state && camW > 0) {
      camW = Math.max(0, camW - dt * SKATE_FRAME.camEase * (camW + 0.3));
      if (camW < 0.004) camW = 0;
      handback.ease(camera, session.cat.position, camW);
    }
  }

  const prev = () => /** @type {Fair} */ (orig ?? {});
  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ args) { prev().update?.(dt, t, args); update(dt); },
    // after the co-walkers are placed (boot/walkframe.js): their boards, and cat two's
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ args) { prev().late?.(dt, t, args); guests.step(dt, t, session.remotes?.list); second?.late(); },
    jump(/** @type {unknown[]} */ ...a) { return press('jump') || leap.on ? true : (prev().jump?.(...a) ?? false); },
    trick(/** @type {'flip' | 'spin'} */ name) { return press(name) || (prev().trick?.(name) ?? false); },
    pawKind(/** @type {unknown[]} */ ...a) { return state || leap.on ? 'none' : (prev().pawKind?.(...a) ?? null); },
    canBoard(/** @type {unknown[]} */ ...a) { return state || leap.on ? false : (prev().canBoard?.(...a) ?? false); },
    groundSpot(/** @type {unknown[]} */ ...a) {
      if (leap.on) return { x: leap.spot.x, z: leap.spot.z };
      if (state) { const p = offSpot(state); return { x: p.x, z: p.z }; } // a walk saved while she rides names a free spot
      return prev().groundSpot?.(...a) ?? null;
    },
  };

  function install() {
    if (installed) return;
    orig = session.fair;
    // over the fair that was there, not a copy of it: the Fairground's rides answer through getters (fairlive.js), which a spread would freeze
    let riding = /** @type {{ id: string } | null} */ (null);
    const own = Object.entries({ ...hooks, hopOff: null }).map(([key, value]) => [key, { value, writable: true, enumerable: true, configurable: true }]);
    session.fair = /** @type {Fair} */ (Object.create(orig ?? null, { ...Object.fromEntries(own), riding: { get: () => riding ?? orig?.riding ?? null, set: (v) => { riding = v; }, enumerable: true, configurable: true } }));
    installed = true;
  }

  const offer = (/** @type {Pt & { y?: number }} */ p) => (state || leap.on || session.perched || session.leaping || session.fair?.riding ? null : near(p));
  let want = /** @type {typeof boards[number] | 'off' | null} */ (null);

  return {
    update,
    install,
    boards,
    world,
    offSpot,
    /** Cat two's own ride (couch play, src/coop/seatskate.js): made the first time it is asked for. */
    second(/** @type {import('./boardsecond.js').SecondHost} */ host) { second ??= createSecondRider(host, { boards, world: worldTwo, gy, near, offSpot: offSpotTwo,areaId, edgeLine, reducedMotion }); return second; },
    setCamera(/** @type {import('three').PerspectiveCamera} */ c) { camera = c; },
    get riding() { return !!state; },
    get state() { return state; },
    promptAt(/** @type {Pt} */ p) {
      want = state ? 'off' : offer(p);
      return want ? phrase(want === 'off' ? 'skate.off' : 'skate.on') : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      if (w === 'off') return hopOff.interact();
      if (offer(session.cat.position) !== w) return null;
      hopOn(w);
      return 'on';
    },
    dispose() {
      // a walk that ends while she rides or leaps: she is put on the ground, and the fair that was there is put back (only if it is still ours)
      leap.finish();
      getOff({ now: true });
      leap.finish();
      second?.release();
      guests.dispose();
      if (installed && session.fair?.update === hooks.update) session.fair = orig;
      installed = false;
      for (const b of boards) b.mesh.dispose();
    },
  };
}
