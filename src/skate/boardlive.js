// =============================================================================
// THE SKATEBOARD ON A WALK (?skate=1, design 2026-12-10). A found board stands propped at each of the area's spots (spots.js). Beside one: "Hop on the skateboard". She leaps
// on (game/rideleap.js) and the board takes over the walk: her stick drives the pure simulation (boardsim.js), she stands on the deck in the riding pose (boardpose.js), she and the
// deck lean together, and the camera is pulled a little out and up. The action button is "Hop off" the whole ride, over every other offer (game/interactprompts.js reads
// session.fair.hopOff). She steps off by herself at the edge of the hard ground and after a bump, and is set down on a free spot when anything else needs her (a fight, a
// chase, a scare, a crossing, a gate, the walk's end). The board stays where she left it for the rest of the walk. Never a fall, never a way to be stuck.
//
// HOW IT HOOKS IN (the sled's way, world/snowvillesledlive.js): on its first update it swaps the walk's `session.fair` for a copy with its own update, jump, pawKind,
// canBoard and groundSpot, which hand over to the fair that was there while she is off the board. CO-WALK: `session.fair.riding = { id: 'skate' }`. Nothing is saved or sent
// beyond that. Draws no random number and reads no clock.
// =============================================================================
import { bus } from '../events.js';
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
import { SKATE_SPOTS } from './spots.js';
import './words.js';

export const REACH = 1.4; // m: how near a board she is offered it
export const SKATE_FRAME = Object.freeze({ camOut: 0.3, camUp: 0.35, camEase: 2.4, lead: 1.2 });
const CAT_BUMP = 0.35;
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
  const movers = () => [...people(), ...[...(session.strayCats?.strays ?? []), ...(session.clanCats?.list ?? [])].filter((c) => c.group.visible !== false).map((c) => ({ x: c.group.position.x, z: c.group.position.z, r: CAT_BUMP }))];
  const world = createBoardWorld({ area: areaData, strips, circles: movers, ground });
  const boards = spots.map((spot) => {
    const mesh = createBoardMesh();
    scene.add(mesh.group);
    mesh.prop(spot.x, gy(spot.x, spot.z), spot.z, spot.lean);
    return { spot, mesh, x: spot.x, z: spot.z, heading: spot.heading, found: true };
  });
  const leap = createRideLeap({ floor: gy, reducedMotion });
  const handback = createCameraHandback();
  const seat = { x: 0, z: 0, y: DECK_TOP, yaw: 0, pose: 'follow', ride: false }; // 'follow' standing: the riding pose is drawn over it
  const tilt = { pitch: 0, roll: 0 }; // session.rideTilt: game/avatar.js (avatarSlopeTilt) leans her whole cat by it, with the deck
  const poseOpts = { reducedMotion, pushing: false };
  const rideDo = (/** @type {import('three').Object3D} */ cat, /** @type {number} */ t) => { if (state) applyBoardPose(cat, state, t, poseOpts); };
  const placed = { x: 0, z: 0 };
  let state = /** @type {ReturnType<typeof createBoard> | null} */ (null); // set while she rides
  let on = /** @type {typeof boards[number] | null} */ (null); // the board under her, or leapt onto
  let camera = /** @type {import('three').PerspectiveCamera | null} */ (null);
  let camW = 0;
  let told = false;
  let installed = false;
  let orig = /** @type {Fair | null | undefined} */ (null);

  const free = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(areaData, x, z) && !movers().some((c) => Math.hypot(c.x - x, c.z - z) < c.r + CAT_BUMP);
  const offSpot = (/** @type {{ x: number, z: number, heading: number }} */ at) => stepOffSpot(at, free, world.rideable);

  const hopOff = { get line() { return phrase('skate.off'); }, interact: () => { if (state) getOff(); return 'off'; } };

  function seatCat() {
    const cat = session.cat;
    const s = /** @type {NonNullable<typeof state>} */ (state);
    seat.x = s.x;
    seat.z = s.z;
    seat.yaw = s.heading + Math.PI;
    session.perched = seat;
    session.perchHold = seat; // her stick drives the board: it never takes her off it (climbing.js stickTakesOff)
    session.idleTime = 0;
    player.perchY = DECK_TOP;
    player.halt?.();
    // the deck rolls about the ground under its middle, so a leaning cat stands that far to the side of it
    const aside = -DECK_TOP * Math.sin(tilt.roll);
    placed.x = s.x - Math.cos(s.heading) * aside;
    placed.z = s.z + Math.sin(s.heading) * aside;
    cat.position.set(placed.x, gy(s.x, s.z) + DECK_TOP, placed.z);
    cat.rotation.set(0, seat.yaw, tilt.roll);
    cat.userData.rideDo = rideDo;
    session.rideTilt = tilt;
  }

  /** The way she rolls off: the way she faces if the board can go that way, else the spot's way or back along it. */
  function startHeading(/** @type {typeof boards[number]} */ b, /** @type {number} */ facing) {
    const ways = [facing, b.heading, b.heading + Math.PI];
    return ways.find((h) => world.rideable(b.x + Math.sin(h) * 1.5, b.z + Math.cos(h) * 1.5)) ?? b.heading;
  }

  function hopOn(/** @type {typeof boards[number]} */ b) {
    const facing = session.cat.rotation.y - Math.PI;
    on = b;
    leap.begin({ cat: session.cat, player, session }, {
      to: () => ({ x: b.x, y: gy(b.x, b.z) + DECK_TOP, z: b.z }),
      land: () => {
        state = createBoard({ x: b.x, z: b.z, heading: startHeading(b, facing), run: placePace(paceFor(session.cat.userData.breed, session.cat.userData.stars), areaId) });
        b.found = false;
        tilt.roll = 0;
        if (session.fair) { session.fair.riding = { id: 'skate' }; session.fair.hopOff = hopOff; }
        seatCat();
        b.mesh.lay(b.x, gy(b.x, b.z), b.z, state.heading);
      },
      abort: () => { on = null; },
    });
  }

  /** Off the board. The board stays where it is. `now`: set down at once (something else needs her). `moved`: something else has already put her somewhere. */
  function getOff({ now = false, moved = false } = {}) {
    const s = state;
    const b = on;
    if (!s || !b) return;
    state = null;
    on = null;
    session.cat.userData.rideDo = undefined;
    session.rideTilt = null;
    session.cat.rotation.z = 0;
    b.x = s.x;
    b.z = s.z;
    b.heading = s.heading;
    b.mesh.lay(s.x, gy(s.x, s.z), s.z, s.heading);
    const mine = session.perched === seat || !session.perched;
    if (session.perched === seat) session.perched = null;
    if (session.perchHold === seat) session.perchHold = null;
    if (session.fair) { session.fair.riding = null; session.fair.hopOff = null; }
    if (mine) player.perchY = 0;
    if (s.why === 'edge' && !told) {
      told = true;
      bus.emit('discovery', { type: 'greenhousenote', key: 'skate-edge', label: phrase('skate.edge'), points: 0, repeat: true });
    }
    if (moved) return;
    const to = offSpot(s);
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
    let input = {};
    if (player.inputActive) {
      const d = player.inputDirection();
      const h = state.heading;
      input = { fwd: d.x * Math.sin(h) + d.z * Math.cos(h), side: d.x * -Math.cos(h) + d.z * Math.sin(h) };
    }
    const bx = session.cat.position.x;
    const by = session.cat.position.y;
    const bz = session.cat.position.z;
    state = stepBoard(state, input, dt, world);
    const wobble = state.mode === 'wobble' && !reducedMotion ? 0.22 * Math.sin(state.t * 28) : 0;
    const deck = wobble || (reducedMotion ? 0 : -0.14 * state.lean);
    on.mesh.lay(state.x, gy(state.x, state.z), state.z, state.heading, deck);
    tilt.roll = -deck; // her frame faces the other way round from the board's
    poseOpts.pushing = (/** @type {{ fwd?: number, side?: number }} */ (input).fwd ?? 0) > 0.2;
    seatCat();
    if (camera) follow(camera, dt, bx, by, bz);
    if (state.mode === 'off') getOff();
  }

  // the walk's camera has just been placed round her old spot: carry it, and pull it a little out and up (the sled's framing)
  function follow(/** @type {import('three').PerspectiveCamera} */ cam, /** @type {number} */ dt, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz) {
    const s = /** @type {NonNullable<typeof state>} */ (state);
    const c = session.cat.position;
    camW += (1 - camW) * Math.min(1, dt * SKATE_FRAME.camEase);
    const out = 1 + SKATE_FRAME.camOut * camW;
    const vx = cam.position.x + c.x - bx - c.x;
    const vy = cam.position.y + c.y - by - c.y;
    const vz = cam.position.z + c.z - bz - c.z;
    cam.position.set(c.x + vx * out, c.y + vy * out + SKATE_FRAME.camUp * camW, c.z + vz * out);
    cam.position.y = Math.max(cam.position.y, gy(cam.position.x, cam.position.z) + 0.7);
    const lead = SKATE_FRAME.lead * camW * Math.min(1, s.v / (s.run * 1.6));
    cam.lookAt(c.x + Math.sin(s.heading) * lead, c.y + 0.45, c.z + Math.cos(s.heading) * lead);
    handback.keep(cam, c, camW);
  }

  function update(/** @type {number} */ dt) {
    leap.step(dt);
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
    jump(/** @type {unknown[]} */ ...a) { return state || leap.on ? true : (prev().jump?.(...a) ?? false); }, // (the tricks take this button in a later build)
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
    session.fair = { ...(orig ?? {}), ...hooks, riding: null, hopOff: null };
    installed = true;
  }

  const near = (/** @type {Pt & { y?: number }} */ p) => boards.find((b) => Math.hypot(p.x - b.x, p.z - b.z) <= REACH && Math.abs((p.y ?? 0) - gy(b.x, b.z)) < 1) ?? null;
  const offer = (/** @type {Pt & { y?: number }} */ p) => (state || leap.on || session.perched || session.leaping || session.fair?.riding ? null : near(p));
  let want = /** @type {typeof boards[number] | 'off' | null} */ (null);

  return {
    update,
    install,
    boards,
    world,
    offSpot,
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
      if (installed && session.fair?.update === hooks.update) session.fair = orig;
      installed = false;
      for (const b of boards) b.mesh.dispose();
    },
  };
}
