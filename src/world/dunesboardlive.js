// =============================================================================
// THE SAND BOARD AND THE DIG ON A WALK (Dune Oasis, slice 2). A flat painted board waits at the top of the big dune beside a fork sign. Stand beside it ON THE SIDE you want (west of the sign, the
// middle, or east: the offer names the run) and press the action button: she sits on it (the walk's own sit pose: no new cat triangles) and it runs down that bank by world/pathride.js (the
// board spec on an open run: 3 to 9 m/s, 2.6 m either side of the line). The stick only nudges its speed and steers her side to side; a fan of sand sprays behind it, wider the harder she leans.
// There is no way to be stuck: every run ends at its DIG MOUND (the slowest speed still finishes in under 14 s) and sets her down on the nearest free spot, with a cheer; the board then slides
// itself back up. The action button again, anywhere on the run, is "Hop off": onto the nearest of the precomputed free spots (a test floods each). A walk that ends while she rides sets her down on
// a free spot. At a mound the button is "Dig": about two seconds of sand puffing up, then a piece of an old clay jar. A dig cannot fail, needs no tool and has no timer; walking off just stops it.
//
// HOW IT HOOKS IN (Snowville's sled, snowvillesledlive.js): on its first frame the live swaps the walk's `session.fair` for a copy with its own update, late, jump, pawKind, canBoard and groundSpot, which
// hand over to whatever fair was there while she is not on the board; puts `session.perched` on the seat record, sets the player's perchY and carries the camera (pulled a little out and up).
// CO-WALK: `session.fair.riding = { id: 'dune-board' }` (a partner sees her seated); one board, one rider. Nothing is saved: the finds are the walk's own. No random number, no clock of its own
// (a walk second). Held still in reduced motion: the spray and the puff (the board still moves).
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { createPathRide, stepPath, hopOffSpot } from './pathride.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';
import { createPromptArbiter } from './promptarbiter.js';
import { hollowMaterials } from './hollowkit.js';
import { duneY } from './dunesplan.js';
import * as B from './dunesboardplan.js';
import { buildBoard, buildGrains, buildDigPieces, spraySpot, puffSpot } from './dunesboardparts.js';
import './dunesboardwords.js';

export const SEAT_FRAME = Object.freeze({ camOut: 0.45, camUp: 0.5, camEase: 2.4, lead: 2.0 }); // a little wider than the sled's: the run is faster and the fan wants room
const PUFF = 8; // grains in the dig's puff
const dist = (/** @type {TXZ} */ a, /** @type {TXZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });

/** @typedef {{ x: number, y?: number, z: number }} TPt */
/** @typedef {{ x: number, z: number }} TXZ */
/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, rung?: number } | null }} BoardCtx */
/** @typedef {{ promptAt?: (p: TPt) => string | null, interact?: () => unknown }} PromptSource */
/** @typedef {{ perchY?: number, halt?: () => void, inputActive?: boolean, inputDirection: () => { x: number, z: number } }} BoardPlayer */
/** @typedef {{ cat?: THREE.Object3D, perched?: unknown, perchHold?: unknown, leaping?: boolean, climbT?: number, leapArc?: { dx: number, dy: number, dz: number } | null, reducedMotion?: boolean, idleTime?: number, ground?: { y: (x: number, z: number) => number }, fair?: FairHook | null }} BoardSession */
/** @typedef {{ update?: (dt: number, t: number, args: BoardArgs) => void, late?: (dt: number, t: number, args: BoardArgs) => void, jump?: (...a: unknown[]) => boolean, pawKind?: (...a: unknown[]) => string | null, canBoard?: (...a: unknown[]) => boolean, groundSpot?: (...a: unknown[]) => unknown, riding?: { id: string } | null }} FairHook */
/** @typedef {{ cat: THREE.Object3D, player: BoardPlayer, session: BoardSession }} BoardArgs */
const lowTier = (/** @type {BoardCtx['tier']} */ tier) => !!tier && (tier.name === 'low' || tier.name === 'lite' || tier.shadows === false || (tier.rung ?? 0) >= 3);

// (each phrase id is spelled out where it is read: the phrase scan, test/clanphrases.test.js, wants a literal id at every call)
const runLine = (/** @type {string} */ id) => (id === 'west' ? phrase('dunes.board.west') : id === 'east' ? phrase('dunes.board.east') : phrase('dunes.board.mid'));
const findLine = (/** @type {string} */ id) => (id === 'west' ? phrase('dunes.dig.find.a') : id === 'east' ? phrase('dunes.dig.find.c') : phrase('dunes.dig.find.b'));

/** Grain `g` of a mesh of unit boxes centred on the origin (`base`, `perGrain` numbers each): moved to (cx, cy, cz) and scaled by k, by rewriting the mesh's own buffer. */
function layGrain(/** @type {ArrayLike<number> & { [i: number]: number }} */ a, /** @type {ArrayLike<number>} */ base, /** @type {number} */ perGrain, /** @type {number} */ g, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ k) {
  for (let v = 0; v < perGrain; v += 3) { const o = g * perGrain + v; a[o] = cx + base[o] * k; a[o + 1] = cy + base[o + 1] * k; a[o + 2] = cz + base[o + 2] * k; }
}
/** The mound nearest to (x, z) and how far it is. */
function nearestMound(/** @type {TXZ} */ p) { let bi = -1; let bd = Infinity; B.MOUNDS.forEach((m, i) => { const d = dist(p, m); if (d < bd) { bd = d; bi = i; } }); return { i: bi, d: bd }; }

/** The ride's framing of the camera: carried with her, pulled a little out and up (by weight `w`, 0..1), kept above the sand, looking a little ahead of the board. Gives its framing to `handback`. */
function carryCamera(/** @type {THREE.Camera} */ camera, /** @type {THREE.Object3D} */ cat, /** @type {THREE.Vector3} */ before, /** @type {number} */ w, /** @type {{ heading: number, v: number }} */ ride, /** @type {(x: number, z: number) => number} */ gy, /** @type {ReturnType<typeof createCameraHandback>} */ handback) {
  camera.position.add(before.negate().add(cat.position));
  const c = cat.position;
  const out = 1 + SEAT_FRAME.camOut * w;
  const vx = camera.position.x - c.x, vy = camera.position.y - c.y, vz = camera.position.z - c.z;
  camera.position.set(c.x + vx * out, c.y + vy * out + SEAT_FRAME.camUp * w, c.z + vz * out);
  const floor = gy(camera.position.x, camera.position.z) + 0.7;
  if (camera.position.y < floor) camera.position.y = floor;
  const lead = SEAT_FRAME.lead * w * Math.min(1, ride.v / B.BOARD_SPEC.vMax);
  camera.lookAt(c.x + Math.sin(ride.heading) * lead, c.y + 0.54, c.z + Math.cos(ride.heading) * lead);
  handback.keep(camera, c, w);
}

/** createBoardLive({ scene, reducedMotion, tier }) -> { board, grains, promptAt, interact, frame, hooks, install, riding, state, slots, dispose }. */
export function createBoardLive(/** @type {BoardCtx} */ ctx) {
  const { scene, reducedMotion = false } = ctx;
  const M = hollowMaterials();
  const board = buildBoard(M);
  const nSpray = lowTier(ctx.tier) ? B.SPRAY.low : B.SPRAY.high;
  const grains = buildGrains(nSpray + PUFF);
  const digs = buildDigPieces(M);
  scene.add(board, grains, digs.mesh);

  let ground = /** @type {{ y: (x: number, z: number) => number } | null} */ (null);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ground ? ground.y(x, z) : duneY(x, z));
  let runId = 'mid';
  let run = B.runById(runId);
  let ride = createPathRide(run.path, B.BOARD_SPEC, 0);
  let mode = 'parked'; // 'parked' (at the top), 'riding' (she is on it), 'home' (sliding back up on its own)
  let hookSession = /** @type {BoardSession | null} */ (null);
  let hookOrig = /** @type {FairHook | null | undefined} */ (null);
  let installed = false; let ticked = false;
  let want = /** @type {{ kind: string, line: string, run?: string, mound?: number } | null} */ (null);
  let wantOn = /** @type {string | null} */ (null);
  let wantOff = false; let wantDig = -1;
  let camera = /** @type {THREE.Camera | null} */ (null);
  let camW = 0;
  const handback = createCameraHandback();
  let clock = 0; let ridden = 0;
  let lastPlayer = /** @type {BoardPlayer | null} */ (null);
  let backS = 0;
  let prevLat = 0; let lean = 0;
  const seatRec = { x: 0, z: 0, y: B.BOARD.seatY + B.BOARD.lift, yaw: 0, pose: 'requestPet', ride: false };
  const before = new THREE.Vector3();
  const leap = createRideLeap({ floor: gy, reducedMotion });
  const aim = { x: 0, y: 0, z: 0 };
  const seatAt = () => { aim.x = ride.x - Math.sin(ride.heading) * 0.1; aim.y = gy(ride.x, ride.z) + B.BOARD.seatY + B.BOARD.lift; aim.z = ride.z - Math.cos(ride.heading) * 0.1; return aim; };

  // ---- the dig: each mound is 'buried' or 'dug'; one dig at a time ----------------------------------------------------------
  const moundState = B.MOUNDS.map(() => 'buried');
  const foundIds = new Set();
  let digging = /** @type {{ i: number, t: number } | null} */ (null);
  const showMound = (/** @type {number} */ i) => { digs.show(i, moundState[i] === 'buried'); digs.show(3 + i, moundState[i] === 'dug'); };
  B.MOUNDS.forEach((_, i) => showMound(i));

  // the grains: unit boxes centred on the origin, laid by position each frame (a matrix per grain would be allocations: the mesh's own buffer is rewritten)
  const base = grains.geometry.attributes.position.array.slice();
  const perGrain = base.length / (nSpray + PUFF);
  const lay = (/** @type {number} */ g, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ k) => layGrain(grains.geometry.attributes.position.array, base, perGrain, g, cx, cy, cz, k);
  function layGrains() {
    const riding = mode === 'riding';
    const puff = digging ? mound(digging.i) : null;
    grains.visible = riding || !!puff;
    if (!grains.visible) return;
    const fx = Math.sin(ride.heading); const fz = Math.cos(ride.heading);
    const rx = -Math.cos(ride.heading); const rz = Math.sin(ride.heading);
    const t = reducedMotion ? 0 : clock;
    for (let i = 0; i < nSpray; i++) {
      if (!riding) { lay(i, 0, -50, 0, 0); continue; }
      const sp = spraySpot(i, nSpray, t, ride.v, lean);
      const x = ride.x - fx * sp.back + rx * sp.side; const z = ride.z - fz * sp.back + rz * sp.side;
      lay(i, x, gy(x, z) + sp.up, z, 1.4 - 0.9 * Math.min(1, sp.back / 3.2));
    }
    for (let i = 0; i < PUFF; i++) {
      if (!puff || !digging) { lay(nSpray + i, 0, -50, 0, 0); continue; }
      const sp = puffSpot(i, PUFF, reducedMotion ? 0.3 : digging.t);
      lay(nSpray + i, puff.x + sp.x, gy(puff.x, puff.z) + 0.3 + sp.y, puff.z + sp.z, 1.2);
    }
    grains.geometry.attributes.position.needsUpdate = true;
    grains.material.opacity = riding ? 0.5 + 0.3 * Math.min(1, ride.v / B.BOARD_SPEC.vMax) : 0.8;
  }
  const mound = (/** @type {number} */ i) => B.MOUNDS[i];

  function place() {
    const y = gy(ride.x, ride.z) + B.BOARD.lift * 0.5;
    board.position.set(ride.x, y, ride.z);
    board.rotation.set(0, ride.heading, 0);
    // a gentle lean into a turn: none in reduced motion
    board.rotation.z = reducedMotion ? 0 : -0.06 * Math.sin(clock * 3.1) * Math.min(1, ride.v / 5) - (mode === 'riding' ? 0.08 * lean * Math.sign(ride.lat - prevLat) : 0);
  }
  const park = () => { run = B.runById('mid'); runId = 'mid'; ride = createPathRide(run.path, B.BOARD_SPEC, 0); mode = 'parked'; };

  // ---- the walk's hooks (session.fair) ---------------------------------------------------------------------------------------
  function seatCat(/** @type {THREE.Object3D} */ cat, /** @type {BoardPlayer} */ player, /** @type {BoardSession} */ session) {
    seatRec.x = ride.x;
    seatRec.z = ride.z;
    seatRec.y = B.BOARD.seatY + B.BOARD.lift;
    seatRec.yaw = ride.heading + Math.PI;
    session.perched = seatRec;
    session.perchHold = seatRec;
    player.perchY = seatRec.y;
    cat.position.set(ride.x - Math.sin(ride.heading) * 0.1, gy(ride.x, ride.z) + seatRec.y, ride.z - Math.cos(ride.heading) * 0.1);
    cat.rotation.y = ride.heading + Math.PI;
    session.idleTime = 0;
  }
  const blocked = (/** @type {BoardSession | null | undefined} */ session) => !!(session?.perched || session?.leaping);

  // she leaps on (game/rideleap.js); the run starts when she has landed. The side she stood on picked the run; its mound is buried again.
  function boardIt(/** @type {string} */ id, /** @type {THREE.Object3D} */ cat, /** @type {BoardPlayer} */ player, /** @type {BoardSession} */ session) {
    runId = id;
    run = B.runById(id);
    ride = createPathRide(run.path, B.BOARD_SPEC, 0);
    prevLat = 0;
    lean = 0;
    const mi = B.RUN_IDS.indexOf(id);
    moundState[mi] = 'buried';
    showMound(mi);
    if (digging?.i === mi) digging = null;
    leap.begin({ cat, player, session }, { to: seatAt, land: () => {
      mode = 'riding';
      if (session.fair) session.fair.riding = { id: 'dune-board' };
      seatCat(cat, player, session);
    } });
  }

  function getOut(/** @type {THREE.Object3D} */ cat, /** @type {BoardPlayer} */ player, /** @type {BoardSession} */ session, cheer = false) {
    const to = hopOffSpot(ride, B.HOP_SPOTS);
    backS = ride.s;
    mode = 'home';
    session.perched = null;
    session.perchHold = null;
    if (session.fair) session.fair.riding = null;
    cat.rotation.set(0, ride.heading + Math.PI, 0);
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    leap.begin({ cat, player, session }, { to: () => down }, true); // and a jump down, the same way
    if (cheer) say('dunes-board-land', phrase('dunes.board.land'));
    ridden++;
  }

  // one step: her stick while she rides; while it slides home the board goes back up the run by itself and settles at the top
  function advance(/** @type {number} */ dt, /** @type {import('./pathride.js').PathInput} */ input, /** @type {THREE.Object3D} */ cat, /** @type {BoardPlayer} */ player, /** @type {BoardSession} */ session) {
    if (mode === 'riding') {
      prevLat = ride.lat;
      ride = stepPath(ride, input, dt, B.BOARD_SPEC, run.path);
      lean = dt > 0 ? Math.min(1.5, Math.abs(ride.lat - prevLat) / dt / B.BOARD_SPEC.latSpeed * 1.5) : 0;
      if (ride.s >= run.len - B.FINISH && cat) getOut(cat, player, session, true); // the run's end: set down at the mound, with a cheer
    } else if (mode === 'home') {
      backS = Math.max(0, backS - B.RETURN_SPEED * dt);
      const p = B.runPos(runId, backS, 0);
      ride = { ...ride, s: backS, v: 0, lat: 0, x: p.x, z: p.z, heading: p.heading + Math.PI };
      lean = 0;
      if (backS <= 0) park();
    }
  }

  function step(/** @type {number} */ dt, /** @type {THREE.Object3D} */ cat, /** @type {BoardPlayer} */ player, /** @type {BoardSession} */ session) {
    let input = /** @type {{ fwd: number, side: number } | null} */ (null);
    if (mode === 'riding' && player?.inputActive) {
      const d = player.inputDirection();
      const h = ride.heading;
      input = { fwd: d.x * Math.sin(h) + d.z * Math.cos(h), side: d.x * -Math.cos(h) + d.z * Math.sin(h) };
    }
    if (mode !== 'parked') advance(dt, input, cat, player, session);
    if (mode === 'riding') {
      before.copy(cat.position);
      seatCat(cat, player, session);
      if (camera) carryCamera(camera, cat, before, camW = Math.min(1, camW + (1 - camW) * Math.min(1, dt * SEAT_FRAME.camEase)), ride, gy, handback);
    }
  }

  // the dig: begun by the button at a mound, ended by two seconds, or by walking off, or by getting on the board
  function stepDig(/** @type {number} */ dt, /** @type {TPt | null} */ catPos, /** @type {BoardSession | null | undefined} */ session) {
    if (wantDig >= 0) {
      const i = wantDig;
      wantDig = -1;
      if (!digging && mode !== 'riding' && !blocked(session) && moundState[i] === 'buried' && catPos && dist(catPos, mound(i)) <= B.DIG.reach + 0.5) digging = { i, t: 0 };
    }
    if (!digging) return;
    const m = mound(digging.i);
    if (mode === 'riding' || leap.on || !catPos || dist(catPos, m) > B.DIG.reach + B.DIG.leave) { digging = null; return; } // she walked off (or got on): the dig simply stops
    digging.t += dt;
    if (digging.t >= B.DIG.secs) {
      const i = digging.i;
      digging = null;
      moundState[i] = 'dug';
      foundIds.add(m.id);
      showMound(i);
      say(`dunes-dig-${m.id}`, findLine(m.id));
    }
  }

  const prev = () => hookOrig ?? /** @type {FairHook} */ ({});
  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {BoardArgs} */ args) {
      prev().update?.(dt, t, args);
      if (!installed) return;
      const { cat, player, session } = args;
      lastPlayer = player;
      ticked = true;
      leap.step(dt);
      if (wantOn && mode === 'parked' && !leap.on) { const id = wantOn; wantOn = null; if (!blocked(session)) boardIt(id, cat, player, session); }
      if (wantOff && mode === 'riding') { wantOff = false; getOut(cat, player, session); }
      wantOn = null;
      wantOff = false;
      step(dt, cat, player, session);
      if (mode !== 'riding' && camW > 0) { camW = Math.max(0, camW - dt * SEAT_FRAME.camEase * (camW + 0.3)); if (camW < 0.004) camW = 0; handback.ease(camera, cat.position, camW); }
    },
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {BoardArgs} */ args) {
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
      const to = hopOffSpot(ride, B.HOP_SPOTS); // a walk that ends on the board is saved on a free spot
      return { x: to.x, z: to.z };
    },
    dispose() {},
  };

  function install(/** @type {BoardSession} */ session) {
    if (installed || !session) return;
    hookSession = session;
    hookOrig = session.fair;
    session.fair = { ...(hookOrig ?? {}), ...hooks, riding: null };
    installed = true;
  }

  // what the button would do for a cat here: "Hop off" while she rides; at the top, the run for the side of the sign she stands on; at a buried mound, "Dig"
  function decide(/** @type {TPt} */ catPos) {
    if (!catPos) return null;
    if (mode === 'riding') return { kind: 'off', line: phrase('dunes.board.off') };
    if (leap.on || blocked(hookSession)) return null;
    if (mode === 'parked' && dist(catPos, B.START) <= B.REACH && Math.abs((catPos.y ?? 0) - gy(B.START.x, B.START.z)) < 1.2) {
      const id = B.pickRun(catPos.x, catPos.z);
      return { kind: 'on', line: runLine(id), run: id };
    }
    return null;
  }
  function decideDig(/** @type {TPt} */ catPos) {
    if (!catPos || mode === 'riding' || leap.on || blocked(hookSession) || digging) return null;
    const n = nearestMound(catPos);
    return n.i >= 0 && n.d <= B.DIG.reach && moundState[n.i] === 'buried' ? { kind: 'dig', line: phrase('dunes.dig'), mound: n.i } : null;
  }

  const api = {
    board,
    grains,
    get riding() { return mode === 'riding'; },
    get mode() { return mode; },
    get ride() { return ride; },
    get rides() { return ridden; },
    get found() { return [...foundIds]; },
    get digging() { return digging ? { ...digging } : null; },
    mounds() { return [...moundState]; },
    hooks,
    install,
    get state() { return { mode, riding: mode === 'riding', run: runId, camW, x: ride.x, z: ride.z, s: ride.s, v: ride.v, lat: ride.lat, lean, rides: ridden, found: foundIds.size, digging: !!digging }; },
    promptAt(/** @type {TPt} */ catPos) {
      want = decide(catPos) ?? decideDig(catPos);
      return want ? want.line : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      if (w.kind === 'on') wantOn = w.run ?? 'mid'; else if (w.kind === 'off') wantOff = true; else wantDig = w.mound ?? -1;
      return w.kind;
    },
    /** The area life's own frame: the walk's session and ground, the camera. */
    frame(/** @type {number} */ dt, /** @type {number} */ t, /** @type {TPt} */ catPos, /** @type {THREE.Camera} */ cam, /** @type {BoardSession | null | undefined} */ session) {
      const d = dt > 0 ? dt : 0;
      clock += d;
      camera = cam ?? camera;
      if (session?.ground && !ground) ground = session.ground;
      if (session) install(session);
      if (!ticked && mode !== 'parked') advance(d, null, /** @type {THREE.Object3D} */ (session?.cat ?? null), /** @type {BoardPlayer} */ (lastPlayer), /** @type {BoardSession} */ (session)); // (the walk's hook did not run this frame: the board still moves)
      ticked = false;
      stepDig(d, catPos, session);
      place();
      layGrains();
    },
    dispose() {
      // a walk that ends while she rides: set her down on a free spot, the fair she found put back (only if it is still ours)
      const s = hookSession;
      if (mode === 'riding' && s?.cat && lastPlayer) getOut(s.cat, lastPlayer, s);
      leap.finish(); // no walk is left to land her in: straight to the ground
      if (s && installed) {
        if (s.perched === seatRec) { s.perched = null; s.perchHold = null; }
        if (s.fair && s.fair.update === hooks.update) s.fair = hookOrig;
      }
      installed = false;
      scene.remove(board, grains, digs.mesh);
      for (const o of [board, grains, digs.mesh]) o.geometry.dispose();
      grains.material.dispose();
      M.paint.dispose?.();
    },
  };
  const slots = {
    riding: { promptAt: (/** @type {TPt} */ p) => (mode === 'riding' ? api.promptAt(p) : null), interact: () => api.interact() },
    board: { promptAt: (/** @type {TPt} */ p) => { if (mode === 'riding') return null; const w = decide(p); want = w; return w ? w.line : null; }, interact: () => api.interact() },
    dig: { promptAt: (/** @type {TPt} */ p) => { if (mode === 'riding') return null; const w = decideDig(p); want = w; return w ? w.line : null; }, interact: () => api.interact() },
  };
  place();
  return Object.assign(api, { slots });
}

/** The action button's one arbiter for the place, in the design's order (section 3): the board's "Hop off" first (a rider always gets it), then boarding, then whatever a later slice adds
 * (Sahar, the gate steps, the camel: each a slot that answers null until it is filled), then the dig mounds. */
export function createDunesPrompts(/** @type {{ slots: { riding: PromptSource, board: PromptSource, dig: PromptSource } } | null} */ live, /** @type {readonly PromptSource[]} */ later = []) {
  const slot = (/** @type {() => PromptSource | null | undefined} */ get) => ({ promptAt: (/** @type {TPt} */ p) => get()?.promptAt?.(p) ?? null, interact: () => get()?.interact?.() ?? null });
  return createPromptArbiter([slot(() => live?.slots.riding), slot(() => live?.slots.board), ...later, slot(() => live?.slots.dig)]);
}
