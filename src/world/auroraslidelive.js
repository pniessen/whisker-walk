// =============================================================================
// AURORA ICE BAY'S SLIDE ON A WALK (slice 2). Stand at the start mark, under the red banner: "Slide down the ice". She dives onto her belly (the 'belly' pose, cat/bellypose.js: flat,
// forelegs ahead, tail streaming) and glides down the packed groove by world/pathride.js (the spec slide: 4 to 9 m/s, 1.3 m either side of the line, an open run). The stick only nudges
// her speed and leans her side to side between the banks; there is no way off the groove and no way to be stuck. Six gold gates: each answers with a chime and a gold puff of snow, no
// timer and no score. The run always ends at the finish flag with a cheer ("Wheee!"), and she hops off there. The action button anywhere on the run is "Hop off" onto the nearest of the
// precomputed free spots (a test floods each). A walk that ends while she slides sets her down on a free spot. Nothing is saved: no key, no journal page, no count past this walk.
//
// HOW IT HOOKS IN (the Moon sled's way, moonsledlive.js): on its first frame the live swaps the walk's `session.fair` for a copy with its own update, late, jump, pawKind and groundSpot
// (they hand over to whatever fair was there while she is not sliding), puts `session.perched` on the seat record (pose 'belly'), sets the player's perchY and carries the camera.
// CO-WALK: `session.fair.riding = { id: 'aurora-slide' }`; one rider at a time. Draws no random number and reads no clock of its own (a walk second). Reduced motion: she still slides;
// no puffs, no lean roll, the pose holds still (the pose reads the walk's reducedMotion).
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { createPathRide, stepPath, hopOffSpot } from './pathride.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';
import { LATE_POSES } from '../cat/posestates.js';
import { poseBelly } from '../cat/bellypose.js';
import * as S from './auroraslideplan.js';
import './auroraslidewords.js';

export const SEAT = Object.freeze({ y: 0.03, camOut: 0.3, camUp: 1.1, camEase: 2.4, lead: 2.2 });
const GOLD = 0xffcc4a;
const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @typedef {{ cat?: THREE.Object3D, perched?: unknown, perchHold?: unknown, idleTime?: number, leaping?: boolean, reducedMotion?: boolean, ground?: { y: (x: number, z: number) => number }, fx?: { burst?: (at: THREE.Vector3, color: number, n: number) => void }, fair?: { update?: unknown, riding?: unknown } | null }} SSession @typedef {{ perchY?: number, inputActive?: boolean, inputDirection: () => { x: number, z: number }, halt?: () => void }} SPlayer @typedef {{ x: number, y?: number, z: number }} CatPos @typedef {{ cat: THREE.Object3D, player: SPlayer, session: SSession }} HookArgs */

/** @typedef {{ reducedMotion?: boolean, audio?: { chime?: () => void, fanfare?: () => void } | null, tier?: { bare?: boolean, rung?: number, name?: string } | null }} SlideCtx */
/** createSlideLive({ reducedMotion, audio }) -> { promptAt, interact, frame, hooks, install, riding, state, dispose }. */
export function createSlideLive(/** @type {SlideCtx} */ ctx) {
  const { reducedMotion = false, audio = null } = ctx;
  LATE_POSES.belly = poseBelly; // the pose is in with the stage
  const start = S.SLIDE_PATH[0];
  const gates = S.gateDistances();
  let ground = /** @type {{ y: (x: number, z: number) => number } | null} */ (null);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ground ? ground.y(x, z) : 0);
  let ride = createPathRide(S.SLIDE_PATH, S.SLIDE_SPEC, 0);
  let mode = 'waiting'; // 'waiting' (at the start), 'riding' (she is sliding), 'off' (hopping down)
  let hookSession = /** @type {SSession | null} */ (null);
  let hookOrig = /** @type {{ update?: (...a: unknown[]) => void, late?: (...a: unknown[]) => unknown, jump?: (...a: unknown[]) => boolean, pawKind?: (...a: unknown[]) => string | null, canBoard?: (...a: unknown[]) => boolean, groundSpot?: (...a: unknown[]) => unknown } | null} */ (null);
  let installed = false;
  let ticked = false;
  let want = /** @type {{ kind: string, line: string } | null} */ (null);
  let wantOn = false;
  let wantOff = false;
  let camera = /** @type {THREE.Camera | null} */ (null);
  let camW = 0;
  const handback = createCameraHandback();
  let dive = 0; // s since she dived
  let hold = 0; // s at the finish
  let nextGate = 0;
  let passed = 0;
  let runs = 0;
  let lastPlayer = /** @type {SPlayer | null} */ (null);
  const seatRec = { x: 0, z: 0, y: SEAT.y, yaw: 0, pose: 'belly', ride: false };
  const before = new THREE.Vector3();
  const leap = createRideLeap({ floor: (x, z) => gy(x, z), reducedMotion });
  const puff = new THREE.Vector3();

  function seatCat(/** @type {THREE.Object3D} */ cat, /** @type {SPlayer} */ player, /** @type {SSession} */ session) {
    seatRec.x = ride.x;
    seatRec.z = ride.z;
    seatRec.y = SEAT.y;
    seatRec.yaw = ride.heading + Math.PI;
    session.perched = seatRec;
    session.perchHold = seatRec;
    player.perchY = SEAT.y;
    cat.position.set(ride.x, gy(ride.x, ride.z) + SEAT.y, ride.z);
    cat.rotation.y = ride.heading + Math.PI;
    cat.userData.bellyU = Math.min(1, dive / S.DIVE_TIME);
    cat.userData.bellyLean = S.SLIDE_SPEC.laneHalf > 0 ? ride.lat / S.SLIDE_SPEC.laneHalf : 0;
    session.idleTime = 0;
  }

  const blocked = (/** @type {SSession | null | undefined} */ session) => !!(session?.perched || session?.leaping);

  function board(/** @type {THREE.Object3D} */ cat, /** @type {SPlayer} */ player, /** @type {SSession} */ session) {
    ride = createPathRide(S.SLIDE_PATH, S.SLIDE_SPEC, 0);
    mode = 'riding';
    dive = 0; hold = 0; nextGate = 0; passed = 0;
    if (session.fair) session.fair.riding = { id: 'aurora-slide' };
    seatCat(cat, player, session);
    camW = 0;
  }

  function getOut(/** @type {THREE.Object3D} */ cat, /** @type {SPlayer} */ player, /** @type {SSession} */ session) {
    const to = hopOffSpot(ride, S.HOP_SPOTS);
    mode = 'off';
    session.perched = null;
    session.perchHold = null;
    if (session.fair) session.fair.riding = null;
    cat.rotation.set(0, ride.heading + Math.PI, 0);
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    leap.begin({ cat, player, session }, { to: () => down, land: () => { mode = 'waiting'; ride = createPathRide(S.SLIDE_PATH, S.SLIDE_SPEC, 0); } }, true);
  }

  function gatePuff(/** @type {SSession | null | undefined} */ session) {
    audio?.chime?.();
    if (!reducedMotion) session?.fx?.burst?.(puff.set(ride.x, gy(ride.x, ride.z) + 0.45, ride.z), GOLD, 14);
  }

  function step(/** @type {number} */ dt, /** @type {THREE.Object3D} */ cat, /** @type {SPlayer} */ player, /** @type {SSession} */ session) {
    if (mode !== 'riding') return;
    let input = /** @type {{ fwd: number, side: number } | null} */ (null);
    if (player?.inputActive) {
      const d = player.inputDirection(), h = ride.heading;
      input = { fwd: d.x * Math.sin(h) + d.z * Math.cos(h), side: d.x * -Math.cos(h) + d.z * Math.sin(h) };
    }
    dive += dt;
    const prevS = ride.s;
    ride = stepPath(ride, input, dt, S.SLIDE_SPEC, S.SLIDE_PATH);
    while (nextGate < gates.length && prevS < gates[nextGate] && ride.s >= gates[nextGate]) { passed++; nextGate++; gatePuff(session); }
    while (nextGate < gates.length && ride.s >= gates[nextGate]) nextGate++; // (a long step never skips a gate's count twice)
    before.copy(cat.position);
    seatCat(cat, player, session);
    if (camera) {
      camera.position.add(before.negate().add(cat.position));
      camW += (1 - camW) * Math.min(1, dt * SEAT.camEase);
      const c = cat.position, out = 1 + SEAT.camOut * camW;
      const vx = camera.position.x - c.x, vy = camera.position.y - c.y, vz = camera.position.z - c.z;
      camera.position.set(c.x + vx * out, c.y + vy * out + SEAT.camUp * camW, c.z + vz * out);
      const floor = gy(camera.position.x, camera.position.z) + 0.7;
      if (camera.position.y < floor) camera.position.y = floor;
      const lead = SEAT.lead * camW * Math.min(1, ride.v / S.SLIDE_SPEC.vMax);
      camera.lookAt(c.x + Math.sin(ride.heading) * lead, c.y + 0.1, c.z + Math.cos(ride.heading) * lead);
      handback.keep(camera, c, camW);
    }
    if (ride.s >= S.SLIDE_LEN - 0.05) { // the finish: the cheer, a beat lying there, then the hop off
      if (hold === 0) { audio?.fanfare?.(); say(passed >= gates.length ? 'aurora-slide-all' : 'aurora-slide-done', phrase(passed >= gates.length ? 'aurora.slide.all' : 'aurora.slide.cheer')); runs++; }
      hold += dt;
      if (hold >= S.FINISH_HOLD) { wantOff = false; getOut(cat, player, session); }
    }
  }

  const prev = () => hookOrig ?? /** @type {NonNullable<typeof hookOrig>} */ ({});
  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {HookArgs} */ args) {
      prev().update?.(dt, t, args);
      if (!installed) return;
      const { cat, player, session } = args;
      lastPlayer = player;
      ticked = true;
      leap.step(dt);
      if (wantOn && mode === 'waiting' && !leap.on) { wantOn = false; if (!blocked(session)) board(cat, player, session); }
      if (wantOff && mode === 'riding') { wantOff = false; getOut(cat, player, session); }
      wantOn = false;
      wantOff = false;
      step(dt, cat, player, session);
      if (mode !== 'riding' && camW > 0) { camW = Math.max(0, camW - dt * SEAT.camEase * (camW + 0.3)); if (camW < 0.004) camW = 0; handback.ease(camera, cat.position, camW); }
    },
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {HookArgs} */ args) {
      if (mode !== 'riding') return prev().late?.(dt, t, args);
      const { session } = args;
      if (session.perched !== seatRec) session.perched = seatRec;
      session.perchHold = seatRec;
      return undefined;
    },
    jump(/** @type {unknown[]} */ ...a) { return leap.on ? true : mode === 'riding' ? false : (prev().jump?.(...a) ?? false); },
    pawKind(/** @type {unknown[]} */ ...a) { return mode === 'riding' || leap.on ? 'none' : (prev().pawKind?.(...a) ?? null); },
    canBoard(/** @type {unknown[]} */ ...a) { return mode === 'riding' || leap.on ? false : (prev().canBoard?.(...a) ?? false); },
    groundSpot(/** @type {unknown[]} */ ...a) {
      if (leap.on) { const at = leap.spot; return { x: at.x, z: at.z }; }
      if (mode !== 'riding') return prev().groundSpot?.(...a) ?? null;
      const to = hopOffSpot(ride, S.HOP_SPOTS); // a walk that ends on the slide is saved on a free spot
      return { x: to.x, z: to.z };
    },
    dispose() {},
  };

  function install(/** @type {SSession | null | undefined} */ session) {
    if (installed || !session) return;
    hookSession = session;
    hookOrig = /** @type {typeof hookOrig} */ (session.fair);
    session.fair = { ...(hookOrig ?? {}), ...hooks, riding: null };
    installed = true;
  }

  function decide(/** @type {CatPos | null | undefined} */ catPos) {
    if (!catPos) return null;
    if (mode === 'riding') return { kind: 'off', line: phrase('aurora.slide.off') };
    if (mode !== 'waiting' || leap.on || blocked(hookSession)) return null;
    return dist(catPos, start) <= S.START_MARK.reach ? { kind: 'on', line: phrase('aurora.slide.board') } : null;
  }

  const api = {
    get riding() { return mode === 'riding'; },
    get mode() { return mode; },
    get ride() { return ride; },
    get runs() { return runs; },
    get gatesPassed() { return passed; },
    hooks,
    install,
    get state() { return { mode, riding: mode === 'riding', camW, x: ride.x, z: ride.z, s: ride.s, v: ride.v, lat: ride.lat, passed, runs, dive }; },
    promptAt(/** @type {CatPos | null | undefined} */ catPos) {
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
    /** The area life's own frame: the walk's session and ground, the camera. */
    frame(/** @type {number} */ dt, /** @type {number} */ t, /** @type {CatPos | null | undefined} */ catPos, /** @type {THREE.Camera | null | undefined} */ cam, /** @type {SSession | null | undefined} */ session) {
      void t; void catPos;
      camera = cam ?? camera;
      if (session?.ground && !ground) ground = session.ground;
      if (session) install(session);
      if (!ticked && mode === 'riding' && hookSession?.cat && lastPlayer) step(dt > 0 ? dt : 0, hookSession.cat, lastPlayer, hookSession); // (the walk's hook did not run this frame: she still slides)
      ticked = false;
    },
    dispose() {
      // a walk that ends while she slides: set her down on a free spot, the fair she found put back (only if it is still ours)
      const s = hookSession;
      if (mode === 'riding' && s?.cat && lastPlayer) getOut(s.cat, lastPlayer, s);
      leap.finish();
      if (s && installed) {
        if (s.perched === seatRec) { s.perched = null; s.perchHold = null; }
        if (s.fair && s.fair.update === hooks.update) s.fair = hookOrig;
      }
      installed = false;
    },
  };
  return api;
}
