// =============================================================================
// THE CRYSTAL CAVE, WING C: SITTING IN A RIDE, shared by the river boat (crystalriverlive.js) and Lumi's cart (crystalcartlive.js): the walk's hooks (session.fair), the leap on and
// off, the seat, the camera and the action button. The two wings are separate downloads, so one copy here keeps the place under its ceiling (scripts/buildjson.mjs). The ride
// itself moves by world/pathride.js. Draws no random number and reads no clock.
// =============================================================================

import { phrase } from '../clanphrases.js';
import { stepPath, hopOffSpot } from './pathride.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';

export const SEAT_FRAME = Object.freeze({ camOut: 0.12, camUp: 0.2, camEase: 2.4 });
const BOARD_DWELL = 1.5; // a rider's wait at the stop after she sits down

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {(...a: unknown[]) => unknown} Hook */
/** @typedef {{ update?: Hook, late?: Hook, jump?: Hook, pawKind?: Hook, canBoard?: Hook, groundSpot?: Hook, riding?: unknown }} Fair */
/** @typedef {{ cat?: import('three').Object3D, perched?: unknown, perchHold?: unknown, leaping?: unknown, idleTime?: number, fair?: Fair | null }} Session */
/** @typedef {{ perchY?: number, inputActive?: boolean, inputDirection(): XZ }} Rider */
/** @typedef {import('three').Object3D} Obj */
/** @typedef {ReturnType<typeof import('./pathride.js').createPathRide>} Ride */

// createCrystalRide(ctx, o) -> { riding, ride, hooks, install, state, promptAt, interact, credit, update, dispose }
// o: { gy, objs (the drawn pieces, removed on dispose), start (the ride's first state), spec, path, hop (where she may get down), rest (where a walk that ends is saved),
//      seatY, back (the seat's metres behind the ride's middle), reach, rideId, journal, boardLine, offLine, chain (hand the hooks on to the fair found), after(clock, ride, catPos) }
export function createCrystalRide(/** @type {{ scene: Obj, reducedMotion?: boolean, player?: Rider | null, progression?: { recordSighting?: (id: string) => unknown } | null }} */ ctx,
  /** @type {{ gy: (x: number, z: number) => number, objs: Obj[], start: Ride, spec: Parameters<typeof stepPath>[3], path: Parameters<typeof stepPath>[4], hop: Parameters<typeof hopOffSpot>[1], rest: Parameters<typeof hopOffSpot>[1], seatY: number, back: number, reach: number, rideId: string, journal: string, boardLine: string, offLine: string, chain: boolean, after: (clock: number, ride: Ride, catPos: XZ | null) => void }} */ o) {
  const { scene, reducedMotion = false, player: ctxPlayer = null } = ctx;
  const { gy, objs, spec, path, hop, rest, seatY, back, reach, rideId, journal, boardLine, offLine, chain, after } = o;
  let ride = o.start;
  let riding = false;
  let hookSession = /** @type {Session | null} */ (null);
  let hookOrig = /** @type {Fair | null | undefined} */ (null);
  let installed = false;
  let ticked = false;
  let want = /** @type {{ kind: string, line: string } | null} */ (null);
  let wantOn = false;
  let wantOff = false;
  let camera = /** @type {import('three').Camera | null} */ (null);
  let camW = 0;
  const handback = createCameraHandback(); // the ride's framing, given back gently once she is off
  let clock = 0;
  let rode = false;
  const seatRec = { x: 0, z: 0, y: seatY, yaw: 0, pose: 'requestPet', ride: false };
  const before = { x: 0, y: 0, z: 0 };
  const pos = { x: 0, z: 0 };
  const dist = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
  const seatWorld = (/** @type {XZ} */ out) => { // `back` metres behind the ride's middle
    out.x = ride.x - Math.sin(ride.heading) * back;
    out.z = ride.z - Math.cos(ride.heading) * back;
    return out;
  };
  const leap = createRideLeap({ floor: (x, z) => gy(x, z), reducedMotion });
  const aim = { x: 0, y: 0, z: 0 };
  const seatAt = () => { seatWorld(aim); aim.y = gy(aim.x, aim.z) + seatY; return aim; };

  // ---- the walk's hooks (session.fair) ---------------------------------------------------------------------------------------
  function seatCat(/** @type {import('three').Object3D} */ cat, /** @type {Rider} */ player, /** @type {Session} */ session) {
    seatWorld(pos);
    seatRec.x = pos.x;
    seatRec.z = pos.z;
    seatRec.y = seatY;
    seatRec.yaw = ride.heading + Math.PI;
    session.perched = seatRec;
    session.perchHold = seatRec;
    player.perchY = seatRec.y;
    cat.position.set(pos.x, gy(pos.x, pos.z) + seatRec.y, pos.z);
    cat.rotation.y = ride.heading + Math.PI;
    session.idleTime = 0;
  }

  const blocked = (/** @type {Session | null} */ session) => !!(session?.perched || session?.leaping);

  // she leaps in (game/rideleap.js); the ride waits for her (step() holds it) and goes on once she has landed
  function board(/** @type {import('three').Object3D} */ cat, /** @type {Rider} */ player, /** @type {Session} */ session) {
    leap.begin({ cat, player, session: /** @type {import('../game/rideleap.js').LeapSession} */ (session) }, { to: seatAt, land: () => {
      riding = true;
      if (session.fair) session.fair.riding = { id: rideId };
      if (ride.dwell > BOARD_DWELL) ride = { ...ride, dwell: BOARD_DWELL };
      seatCat(cat, player, session);
      if (!rode) { rode = true; try { ctx.progression?.recordSighting?.(journal); } catch { /* a stand-in save */ } }
    } });
  }

  function getOut(/** @type {import('three').Object3D} */ cat, /** @type {Rider} */ player, /** @type {Session} */ session, spots = hop) {
    const to = hopOffSpot(ride, spots);
    riding = false;
    session.perched = null;
    session.perchHold = null;
    if (session.fair) session.fair.riding = null;
    cat.rotation.set(0, ride.heading + Math.PI, 0);
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    leap.begin({ cat, player, session: /** @type {import('../game/rideleap.js').LeapSession} */ (session) }, { to: () => down }, true); // and a jump down, the same way
  }

  function step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Object3D} */ cat, /** @type {Rider} */ player, /** @type {Session} */ session) {
    let input = /** @type {{ fwd: number, side: number } | null} */ (null);
    if (riding && player?.inputActive) {
      const d = player.inputDirection();
      input = { fwd: d.x * Math.sin(ride.heading) + d.z * Math.cos(ride.heading), side: 0 };
    }
    if (!leap.boarding) ride = stepPath(ride, input, dt, spec, path);
    if (riding) {
      before.x = cat.position.x; before.y = cat.position.y; before.z = cat.position.z;
      seatCat(cat, player, session);
      if (camera) {
        camera.position.set(camera.position.x + cat.position.x - before.x, camera.position.y + cat.position.y - before.y, camera.position.z + cat.position.z - before.z);
        camW += (1 - camW) * Math.min(1, dt * SEAT_FRAME.camEase);
        const c = cat.position;
        const out = 1 + SEAT_FRAME.camOut * camW;
        const vx = camera.position.x - c.x, vy = camera.position.y - c.y, vz = camera.position.z - c.z;
        camera.position.set(c.x + vx * out, c.y + vy * out + SEAT_FRAME.camUp * camW, c.z + vz * out);
        camera.lookAt(c.x, c.y + 0.54, c.z);
        handback.keep(camera, c, camW);
      }
    }
  }

  const prev = () => (chain ? hookOrig ?? {} : {}); // the cart hands on to the fair it found (the boat's); the boat, the first in, does not
  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: Obj, player: Rider, session: Session }} */ args) {
      prev().update?.(dt, t, args);
      if (!installed) return;
      const { cat, player, session } = args;
      ticked = true;
      leap.step(dt);
      if (wantOn && !riding && !leap.on) { wantOn = false; if (!blocked(session)) board(cat, player, session); }
      if (wantOff && riding) { wantOff = false; getOut(cat, player, session); }
      wantOn = false;
      wantOff = false;
      step(dt, t, cat, player, session);
      if (!riding && camW > 0) { camW = Math.max(0, camW - dt * SEAT_FRAME.camEase * (camW + 0.3)); if (camW < 0.004) camW = 0; handback.ease(camera, cat.position, camW); }
    },
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: Obj, player: Rider, session: Session }} */ args) {
      if (!riding) return prev().late?.(dt, t, args);
      const { session } = args;
      if (session.perched !== seatRec) session.perched = seatRec;
      session.perchHold = seatRec;
      return undefined;
    },
    jump(/** @type {unknown[]} */ ...a) { return leap.on ? true : riding ? false : (prev().jump?.(...a) ?? false); },
    pawKind(/** @type {unknown[]} */ ...a) { return riding || leap.on ? 'none' : (prev().pawKind?.(...a) ?? null); },
    canBoard(/** @type {unknown[]} */ ...a) { return riding || leap.on ? false : (prev().canBoard?.(...a) ?? false); },
    groundSpot(/** @type {unknown[]} */ ...a) {
      if (leap.on) { const at = leap.spot; return { x: at.x, z: at.z }; }
      if (!riding) return prev().groundSpot?.(...a) ?? null;
      const to = hopOffSpot(ride, rest); // a walk that ends on the ride is saved on a platform or a dock
      return { x: to.x, z: to.z };
    },
    dispose() {},
  };

  function install(/** @type {Session | null | undefined} */ session) {
    if (installed || !session) return;
    hookSession = session;
    hookOrig = session.fair;
    session.fair = /** @type {Fair} */ (/** @type {unknown} */ ({ ...(hookOrig ?? {}), ...hooks, riding: null }));
    installed = true;
  }

  function decide(/** @type {XZ | null} */ catPos) {
    if (!catPos) return null;
    if (riding) return { kind: 'off', line: phrase(offLine) };
    if (leap.on || blocked(hookSession) || ride.dwell <= 0.05) return null; // only while it waits at a stop
    return dist(catPos, ride) <= reach ? { kind: 'on', line: phrase(boardLine) } : null;
  }

  const api = {
    get riding() { return riding; },
    get ride() { return ride; },
    hooks,
    install,
    get state() { return { riding, camW, x: ride.x, z: ride.z, s: ride.s, v: ride.v, stop: ride.stop, dwell: ride.dwell }; },
    promptAt(/** @type {XZ | null} */ catPos) {
      want = decide(catPos);
      return want ? want.line : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      if (w.kind === 'on') wantOn = true; else wantOff = true;
      return w.kind;
    },
    credit() { return null; },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {XZ | null} */ catPos, /** @type {import('three').Camera | null} */ cam, /** @type {Session | null} */ session) {
      const d = dt > 0 ? dt : 0;
      clock += d;
      camera = cam ?? camera;
      if (session) install(session);
      if (!ticked && !leap.boarding) ride = stepPath(ride, null, d, spec, path); // (the walk's hook did not run this frame: the ride still moves)
      ticked = false;
      after(clock, ride, catPos);
    },
    dispose() {
      // a walk that ends while she rides: set her down at a stop, the fair she found put back
      const s = hookSession;
      if (riding && s?.cat && ctxPlayer) getOut(s.cat, ctxPlayer, s, rest);
      leap.finish(); // no walk is left to land her in: straight to the ground
      if (s && installed) {
        if (s.perched === seatRec) { s.perched = null; s.perchHold = null; }
        if (s.fair && s.fair !== hookOrig) s.fair = hookOrig;
      }
      installed = false;
      for (const o of objs) {
        scene.remove(o);
        o.traverse?.((/** @type {Obj & { geometry?: { dispose?: () => void }, material?: { dispose?: () => void } }} */ n) => { n.geometry?.dispose?.(); n.material?.dispose?.(); }); // (a shared dot texture stays)
      }
    },
  };
  return api;
}
