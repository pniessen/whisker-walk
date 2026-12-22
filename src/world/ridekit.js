// =============================================================================
// THE RIDE KIT (docs/superpowers/specs/2026-12-09-ride-kit-design.md): the glue every path ride repeats, in one lazy place: the walk's `session.fair` takeover, the offer, the leap
// on, the seat record, the stick, the ride camera, the hop off and the clean-up. The motion is world/pathride.js's and the jump game/rideleap.js's. A ride writes its own path,
// drawing, words and hop-off spots, and hands them in as `def`; a ride that does something odd writes its own function (offer, hopWait, setOff) rather than the kit growing a switch.
// No drawing, no words, no ids of any place. No random number, no clock. The older rides still carry their own copies (they are moved one job at a time).
// =============================================================================
import { stepPath, hopOffSpot } from './pathride.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ x: number, y: number, z: number }} Pt */
/** @typedef {import('./pathride.js').PathRide} Ride */
/** @typedef {import('three').Camera} Camera */
/** @typedef {import('three').Object3D} Obj */
/** @typedef {(...a: unknown[]) => unknown} Hook */
/** @typedef {{ update?: Hook, late?: Hook, jump?: Hook, pawKind?: Hook, canBoard?: Hook, groundSpot?: Hook, setDown?: () => XZ | null, riding?: { id: string } | null }} Fair */
/** @typedef {{ perched?: unknown, perchHold?: unknown, leaping?: boolean, idleTime?: number, fair?: Fair | null }} Session */
/** @typedef {{ perchY?: number, inputActive?: boolean, inputDirection: () => XZ, halt?: () => void }} Rider */
/** The seat frame: pulled out and up from the walk's own camera (camOut, camUp, lead, lookY, floor), or, when `view` is given, a view of the ride's own (eye and target).
 * @typedef {{ camOut?: number, camUp?: number, camEase: number, lead?: number, lookY?: number, floor?: number | null, view?: ((eye: Pt, look: Pt) => void) | null }} RideFrame */

/** The ride camera. `follow` after the cat is seated; `release` on each frame while not riding hands the framing back.
 * @param {RideFrame} frame @param {(x: number, z: number) => number} ground */
export function createRideCamera(frame, ground) {
  const handback = createCameraHandback();
  const eye = { x: 0, y: 0, z: 0 }, look = { x: 0, y: 0, z: 0 };
  let w = 0;
  return {
    get w() { return w; },
    /** @param {number} dt @param {Camera} camera @param {Pt} before the cat last frame @param {Pt} cat @param {number} heading @param {number} speed 0..1 */
    follow(dt, camera, before, cat, heading, speed) {
      const p = camera.position;
      p.set(p.x + cat.x - before.x, p.y + cat.y - before.y, p.z + cat.z - before.z); // carried with her
      w += (1 - w) * Math.min(1, dt * frame.camEase);
      if (frame.view) {
        frame.view(eye, look);
        p.set(p.x + (eye.x - p.x) * w, p.y + (eye.y - p.y) * w, p.z + (eye.z - p.z) * w);
        camera.lookAt(cat.x + (look.x - cat.x) * w, cat.y + 0.5 + (look.y - cat.y - 0.5) * w, cat.z + (look.z - cat.z) * w);
      } else {
        const out = 1 + (frame.camOut ?? 0) * w;
        p.set(cat.x + (p.x - cat.x) * out, cat.y + (p.y - cat.y) * out + (frame.camUp ?? 0) * w, cat.z + (p.z - cat.z) * out);
        if (frame.floor !== null && frame.floor !== undefined) { const low = ground(p.x, p.z) + frame.floor; if (p.y < low) p.y = low; }
        const lead = (frame.lead ?? 0) * w * Math.min(1, speed);
        camera.lookAt(cat.x + Math.sin(heading) * lead, cat.y + (frame.lookY ?? 0.54), cat.z + Math.cos(heading) * lead);
      }
      handback.keep(camera, cat, w);
    },
    /** @param {number} dt @param {Camera | null} camera @param {Pt} cat */
    release(dt, camera, cat) {
      if (!(w > 0)) return;
      w = Math.max(0, w - dt * frame.camEase * (w + 0.3));
      if (w < 0.004) w = 0;
      handback.ease(camera, cat, w);
    },
  };
}

/**
 * @typedef {object} RideDef
 * @property {string} seatId session.fair.riding.id
 * @property {readonly XZ[]} path
 * @property {import('./pathride.js').PathSpec} spec
 * @property {Ride} start
 * @property {RideFrame} frame
 * @property {(ride: Ride) => { x: number, z: number, y: number, yaw: number, pose: string }} seat where she sits (y above the ground)
 * @property {(ride: Ride, catPos: Pt) => boolean} canBoard
 * @property {(ride: Ride, dt: number) => Ride} idle what the empty vehicle does
 * @property {(ride: Ride) => boolean} [arrived] the run ends by itself
 * @property {{ hop: readonly XZ[], end: readonly XZ[] }} spots for "Hop off", and for a walk that ends while she rides
 * @property {{ board: () => string, off: () => string }} lines
 * @property {(ride: Ride, catPos: Pt) => Ride} [setOff] the ride's state as she boards (which way it will go)
 * @property {(ride: Ride, catPos: Pt) => { line: string, act: () => void } | null} [offer] an offer of the ride's own when she cannot board
 * @property {(ride: Ride) => string | null} [hopWait] a line while she may not hop off yet (the press is kept until she may)
 * @property {(line: string) => void} [say]
 * @property {(x: number, z: number) => number} [under] the place's own ground under the seat, when the ride runs beneath it (a bridge): she is drawn at the ride's height, not on top
 * @property {number} [pushOff] seconds the ride waits after she has landed
 * @property {(finished: boolean) => void} [onOff]
 */

/** One path ride on a walk. @param {{ ground: (x: number, z: number) => number, player?: Rider | null, reducedMotion?: boolean }} ctx @param {RideDef} def */
export function createPathRider(ctx, def) {
  const { ground, reducedMotion = false } = ctx;
  let ride = def.start;
  let riding = false, wantOn = false, wantOff = false, installed = false, ticked = false, wait = 0;
  let session = /** @type {Session | null} */ (null);
  let orig = /** @type {Fair | null | undefined} */ (null);
  let camera = /** @type {Camera | null} */ (null);
  let want = /** @type {{ kind: 'on' | 'off' | 'offer', act?: () => void } | null} */ (null);
  let lastPlayer = ctx.player ?? null;
  let lastCat = /** @type {Obj | null} */ (null);
  let setDownAt = /** @type {XZ | null} */ (null);
  const cam = createRideCamera(def.frame, ground);
  const leap = createRideLeap({ floor: ground, reducedMotion });
  const seatRec = { x: 0, z: 0, y: 0, yaw: 0, pose: 'requestPet', ride: false };
  const before = { x: 0, y: 0, z: 0 }, aim = { x: 0, y: 0, z: 0 };
  const seatAt = () => { const s = def.seat(ride); aim.x = s.x; aim.y = ground(s.x, s.z) + s.y; aim.z = s.z; return aim; };

  function seatCat(/** @type {Obj} */ cat, /** @type {Rider} */ player, /** @type {Session} */ s) {
    Object.assign(seatRec, def.seat(ride));
    s.perched = seatRec;
    s.perchHold = seatRec;
    const y = ground(seatRec.x, seatRec.z) + seatRec.y;
    player.perchY = def.under ? y - def.under(seatRec.x, seatRec.z) || 1e-6 : seatRec.y; // never 0: that is a cat on her own feet (player.js would push her out of water)
    cat.position.set(seatRec.x, y, seatRec.z);
    cat.rotation.y = seatRec.yaw;
    s.idleTime = 0;
  }

  const jumpWho = (/** @type {Obj} */ cat, /** @type {Rider} */ player, /** @type {Session} */ s) => ({ cat, player, session: /** @type {import('../game/rideleap.js').LeapSession} */ (s) });

  function board(/** @type {Obj} */ cat, /** @type {Rider} */ player, /** @type {Session} */ s) {
    ride = def.setOff?.(ride, cat.position) ?? ride;
    setDownAt = null;
    leap.begin(jumpWho(cat, player, s), { to: seatAt, land: () => {
      riding = true;
      wait = def.pushOff ?? 0;
      if (s.fair) s.fair.riding = { id: def.seatId };
      seatCat(cat, player, s);
    } });
  }

  function getOut(/** @type {Obj} */ cat, /** @type {Rider} */ player, /** @type {Session} */ s, /** @type {readonly XZ[]} */ spots, finished = false) {
    const seat = def.seat(ride);
    const to = hopOffSpot(seat, spots);
    riding = false;
    wantOff = false;
    setDownAt = to;
    s.perched = null;
    s.perchHold = null;
    if (s.fair) s.fair.riding = null;
    cat.rotation.set(0, seat.yaw, 0);
    const down = { x: to.x, y: ground(to.x, to.z), z: to.z };
    leap.begin(jumpWho(cat, player, s), { to: () => down }, true);
    def.onOff?.(finished);
  }

  function step(/** @type {number} */ dt, /** @type {Obj} */ cat, /** @type {Rider} */ player, /** @type {Session} */ s) {
    if (!riding) { if (!leap.boarding) ride = def.idle(ride, dt); return; }
    let input = /** @type {{ fwd: number, side: number } | null} */ (null);
    if (player.inputActive) {
      const d = player.inputDirection(), h = def.seat(ride).yaw - Math.PI;
      input = { fwd: d.x * Math.sin(h) + d.z * Math.cos(h), side: 0 };
    }
    before.x = cat.position.x; before.y = cat.position.y; before.z = cat.position.z;
    if (wait > 0) wait -= dt; else ride = stepPath(ride, input, dt, def.spec, def.path);
    seatCat(cat, player, s);
    if (camera) cam.follow(dt, camera, before, cat.position, seatRec.yaw - Math.PI, ride.v / def.spec.vMax);
    if (def.arrived?.(ride)) getOut(cat, player, s, def.spots.end, true);
  }

  const prev = () => orig ?? /** @type {Fair} */ ({});
  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: Obj, player: Rider, session: Session }} */ args) {
      prev().update?.(dt, t, args);
      if (!installed) return;
      const { cat, player } = args;
      lastPlayer = player;
      lastCat = cat;
      ticked = true;
      leap.step(dt);
      if (wantOn && !riding && !leap.on && !args.session.perched && !args.session.leaping) board(cat, player, args.session);
      wantOn = false;
      if (wantOff && riding && !def.hopWait?.(ride)) getOut(cat, player, args.session, def.spots.hop);
      step(dt, cat, player, args.session);
      if (!riding) cam.release(dt, camera, cat.position);
    },
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ session: Session }} */ args) {
      if (!riding) return prev().late?.(dt, t, args);
      args.session.perched = seatRec;
      args.session.perchHold = seatRec;
      return undefined;
    },
    jump(/** @type {unknown[]} */ ...a) { return leap.on ? true : riding ? false : (prev().jump?.(...a) ?? false); },
    pawKind(/** @type {unknown[]} */ ...a) { return riding || leap.on ? 'none' : (prev().pawKind?.(...a) ?? null); },
    canBoard(/** @type {unknown[]} */ ...a) { return riding || leap.on ? false : (prev().canBoard?.(...a) ?? false); },
    groundSpot(/** @type {unknown[]} */ ...a) {
      if (leap.on) { const at = leap.spot; return { x: at.x, z: at.z }; }
      if (!riding) return prev().groundSpot?.(...a) ?? null;
      const to = hopOffSpot(def.seat(ride), def.spots.end); // a walk that ends on the ride is saved at a landing
      return { x: to.x, z: to.z };
    },
    /** Where she was last set down (a second cat riding along is set down beside it: coop/seatpillion.js). */
    setDown() { return setDownAt; },
    dispose() {},
  };

  function install(/** @type {Session | null | undefined} */ s) {
    if (installed || !s) return;
    session = s;
    orig = s.fair;
    s.fair = /** @type {Fair} */ ({ ...(orig ?? {}), ...hooks, riding: null });
    installed = true;
  }

  function decide(/** @type {Pt} */ catPos) {
    if (!catPos || leap.on) return null;
    if (riding) return { kind: /** @type {const} */ ('off'), line: def.hopWait?.(ride) ?? def.lines.off() };
    if (session?.perched || session?.leaping) return null;
    if (def.canBoard(ride, catPos)) return { kind: /** @type {const} */ ('on'), line: def.lines.board() };
    const own = def.offer?.(ride, catPos);
    return own ? { kind: /** @type {const} */ ('offer'), line: own.line, act: own.act } : null;
  }

  return {
    hooks,
    install,
    get riding() { return riding; },
    get ride() { return ride; },
    set ride(next) { ride = next; },
    promptAt(/** @type {Pt} */ catPos) {
      const o = decide(catPos);
      want = o;
      return o ? o.line : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      if (w.kind === 'on') wantOn = true;
      else if (w.kind === 'offer') w.act?.();
      else { wantOff = true; const line = def.hopWait?.(ride); if (line) def.say?.(line); } // never a press met with nothing
      return w.kind;
    },
    /** Set her down on `spot` at once, with no jump (a ride that hides it behind its own fade: "Back to the lodge"). false when she was not riding. */
    setHome(/** @type {XZ} */ spot) {
      if (!riding || !session || !lastCat || !lastPlayer) return false;
      riding = false;
      wantOff = false;
      setDownAt = spot;
      session.perched = null;
      session.perchHold = null;
      if (session.fair) session.fair.riding = null;
      lastCat.position.set(spot.x, ground(spot.x, spot.z), spot.z);
      lastPlayer.perchY = 0;
      lastPlayer.halt?.();
      def.onOff?.(false);
      return true;
    },
    /** The area life's own frame; installs the hooks the first time. */
    frame(/** @type {number} */ dt, /** @type {Camera | null | undefined} */ view, /** @type {Session | null | undefined} */ s) {
      camera = view ?? camera;
      install(s);
      if (!ticked && !riding && !leap.boarding) ride = def.idle(ride, dt > 0 ? dt : 0); // (the walk's hook did not run this frame: the empty vehicle still moves)
      ticked = false;
    },
    /** A walk that ends while she rides: set her down at a landing and put the fair back. The caller removes its own meshes. */
    dispose() {
      if (riding && session && lastCat && lastPlayer) getOut(lastCat, lastPlayer, session, def.spots.end);
      leap.finish();
      if (session && installed) {
        if (session.perched === seatRec) { session.perched = null; session.perchHold = null; }
        if (session.fair && session.fair !== orig) session.fair = orig;
      }
      installed = false;
    },
  };
}
