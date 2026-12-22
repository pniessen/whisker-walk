// =============================================================================
// THE SKI SLOPE ON A WALK (Snowville, round three). Skis and poles stand in a rack at the top of the hill's west flank. Stand by the rack or the start: "Put on the skis". The cat's feet get two thin
// skis and she glides down the marked line by world/pathride.js (the sled spec on an open run: 2.0 to 5.0 m/s, 2 m either side of the line), her own standing pose (no new cat triangles). The stick swings
// her left and right through six gates of flags laid in a gentle slalom (the stick up and down only nudges the speed); each gate she glides through is a soft chime and a puff of snow, praise only: no
// timer, no score, no fail. The run always ends at the foot (the slowest speed still finishes it in under twelve seconds) with a cheer and the skis come off; the action button again, anywhere on the
// run, is "Take the skis off" onto the nearest of the precomputed free spots (a test floods each). A walk that ends while she skis sets her down on a free spot. Reduced motion: no lean, no puffs.
//
// HOW IT HOOKS IN (the sled's way, snowvillesledlive.js, which it sits beside): on its first frame the live swaps the walk's `session.fair` for a copy with its own update, late, jump, pawKind, canBoard and
// groundSpot, which hand over to whatever fair was there (the sled's, if it came first) while she is not skiing; it sets `session.perched` on a standing record (pose 'follow'), the player's perchY and
// carries the camera. CO-WALK: `session.fair.riding = { id: 'snow-skis' }` (a partner sees her gliding, her height from the record); one skier at a time; nothing is saved. Draws no random number and reads
// no clock of its own (a walk second).
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { createPathRide, stepPath, hopOffSpot } from './pathride.js';
import { createRideLeap, createCameraHandback } from '../game/rideleap.js';
import * as P from './snowvilleplan.js';
import * as K from './snowvilleskisplan.js';
import { buildSkis } from './snowvilleskisparts.js';
import { snowvilleMaterials } from './snowvilleparts.js';
import './snowvilleskiswords.js';
/** @typedef {import('../types/skislive').SkiSession} SkiSession */
/** @typedef {import('../types/skislive').SkiPlayer} SkiPlayer */
/** @typedef {import('../types/skislive').SkiPoint} SkiPoint */
/** @typedef {import('../types/skislive').SkiHookArgs} SkiHookArgs */

export const SKI_FRAME = Object.freeze({ camOut: 0.35, camUp: 0.4, camEase: 2.4, lead: 1.6 });
/** One run's course: what a run needs of its trail. The Bunny Run's is below, from its plan; the three new trails' (snowvilletrailslive.js, slices 3 and 4) come from the trail table. `lift(ride)` is extra height under her feet (bumps, the hop); `rough(prevS, ride)` is true when she took a bump wide (a soft tumble); `soft` is its line. */
/** @typedef {{ id: string, path: readonly { x: number, z: number }[], spec: import('./pathride.js').PathSpec, len: number, hops: () => readonly { x: number, z: number }[], gateCount: number, gates: (prevS: number, ride: import('./pathride.js').PathRide) => number[], finish: number, land: () => string, all: () => string, lift?: ((ride: import('./pathride.js').PathRide) => number) | null, rough?: ((prevS: number, ride: import('./pathride.js').PathRide) => boolean) | null, soft?: (() => string) | null, line?: () => string }} SkiCourse */
const TUMBLE_SECONDS = 0.9; // one roll
export const BUNNY_COURSE = /** @type {SkiCourse} */ (Object.freeze({ id: 'bunny', path: K.SKI_PATH, spec: /** @type {import('./pathride.js').PathSpec} */ (/** @type {unknown} */ (K.SKI_SPEC)), len: K.SKI_LEN, hops: () => K.SKI_HOPS, gateCount: K.GATE_COUNT, gates: K.gatesCleared, finish: K.FINISH, land: () => phrase('snowville.skis.land'), all: () => phrase('snowville.skis.all'), lift: null, rough: null, soft: null }));
/** The ride's framing: the camera pulled out a little and up behind her, never under the snow, looking a little ahead down the run. @param {THREE.Camera} camera @param {THREE.Vector3} c @param {number} camW @param {{ v: number, heading: number }} ride @param {number} vMax @param {(x: number, z: number) => number} gy */
function followCamera(camera, c, camW, ride, vMax, gy) {
  const out = 1 + SKI_FRAME.camOut * camW;
  const vx = camera.position.x - c.x, vy = camera.position.y - c.y, vz = camera.position.z - c.z;
  camera.position.set(c.x + vx * out, c.y + vy * out + SKI_FRAME.camUp * camW, c.z + vz * out);
  const floor = gy(camera.position.x, camera.position.z) + 0.7;
  if (camera.position.y < floor) camera.position.y = floor;
  const lead = SKI_FRAME.lead * camW * Math.min(1, ride.v / vMax);
  camera.lookAt(c.x + Math.sin(ride.heading) * lead, c.y + 0.5, c.z + Math.cos(ride.heading) * lead);
}
/** @param {{ x: number, z: number }} a @param {{ x: number, z: number }} b */
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @param {string} key @param {string} label */
const say = (key, label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });

/** @typedef {{ scene: THREE.Object3D, reducedMotion?: boolean, course?: SkiCourse, entry?: ((p: SkiPoint) => SkiCourse | null) | null, audio?: import('../types/skislive').SkiAudio | null, progression?: import('../types/skislive').SkiProgression | null }} SkisCtx */
/** createSkisLive({ scene, reducedMotion, tier, audio, progression }) -> { skis, promptAt, interact, frame, hooks, install, riding, state, slots, dispose }. */
/** @param {SkisCtx} ctx */
export function createSkisLive(ctx) {
  const { scene, reducedMotion = false, audio = null, progression = null } = ctx;
  const M = snowvilleMaterials();
  const skis = new THREE.Mesh(buildSkis(), M.paint);
  skis.name = 'snowville:skis';
  skis.castShadow = false;
  skis.visible = false;
  Object.assign(skis.userData, { noContactShadow: true, noMerge: true, noCast: true });
  // A partner who skis on her own device is a cat with seat 'snow-skis' in the walk's remote list: the same skis (one more small mesh, sharing the geometry) are put under her.
  const partnerSkis = new THREE.Mesh(skis.geometry, M.paint);
  partnerSkis.name = 'snowville:skis-partner';
  partnerSkis.castShadow = false;
  partnerSkis.visible = false;
  Object.assign(partnerSkis.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(skis, partnerSkis);

  let ground = /** @type {{ y: (x: number, z: number) => number } | null} */ (null);
  /** @param {number} x @param {number} z */
  const gy = (x, z) => (ground ? ground.y(x, z) : P.snowY(x, z));
  let course = ctx.course ?? BUNNY_COURSE; // the run she is on (the Bunny Run, or the trail she chose at a sign)
  const fresh = () => createPathRide(course.path, course.spec, 0);
  let ride = fresh();
  let tumbles = 0, rolling = 0, mode = 'parked'; // 'parked' (the skis hang in the rack) or 'riding' (she is gliding)
  let hookSession = /** @type {SkiSession | null} */ (null);
  let hookOrig = /** @type {import('../types/skislive').SkiHooks | null | undefined} */ (null);
  let installed = false;
  let ticked = false;
  let want = /** @type {{ kind: string, line: string, course?: SkiCourse } | null} */ (null);
  let wantOn = false, wantOff = false;
  let wantCourse = /** @type {SkiCourse | null} */ (null);
  let camera = /** @type {THREE.Camera | null} */ (null);
  let camW = 0;
  const handback = createCameraHandback(); // the ride's framing, given back gently once she is off
  let clock = 0;
  let runs = 0;
  let lastPlayer = /** @type {SkiPlayer | null} */ (null);
  let lastSession = /** @type {SkiSession | null | undefined} */ (null);
  let cleared = new Set();
  let paid = false;
  const seatRec = { x: 0, z: 0, y: /** @type {number} */ (K.SKIS.lift), yaw: 0, pose: 'follow', ride: false };
  const before = new THREE.Vector3();
  const leap = createRideLeap({ floor: gy, reducedMotion });
  const aim = { x: 0, y: 0, z: 0 };
  const standAt = () => { aim.x = ride.x; aim.y = gy(ride.x, ride.z) + K.SKIS.lift; aim.z = ride.z; return aim; };

  function place() {
    skis.visible = mode === 'riding' || leap.boarding; // the skis wait at the start while she jumps onto them
    if (!skis.visible) return;
    skis.position.set(ride.x, gy(ride.x, ride.z) + 0.01 + (mode === 'riding' && course.lift ? course.lift(ride) : 0), ride.z);
    skis.rotation.set(0, ride.heading, 0);
    // a gentle lean into a turn: none in reduced motion
    skis.rotation.z = reducedMotion ? 0 : -0.07 * Math.sin(clock * 2.7) * Math.min(1, ride.v / 3);
  }

  // The Ski Goggles (a found outfit, src/foundwear/face.js): owned for good through the save's own found-outfit path. true when she did not have them yet.
  const GOGGLES = 'skigoggles';
  const hasGoggles = () => !!progression?.state?.unlocked?.accessories?.includes(GOGGLES);
  const giveGoggles = () => !!progression?.recordFoundWear?.(GOGGLES);

  // ---- the walk's hooks (session.fair) ---------------------------------------------------------------------------------------
  /** @param {THREE.Object3D} cat @param {SkiPlayer} player @param {SkiSession} session */
  function standCat(cat, player, session) {
    seatRec.x = ride.x;
    seatRec.z = ride.z;
    const roll = rolling > 0 && !reducedMotion ? 1 - rolling / TUMBLE_SECONDS : 0; // a soft tumble: one turn over
    seatRec.y = K.SKIS.lift + (course.lift ? course.lift(ride) : 0) + (roll > 0 ? 0.3 * Math.sin(Math.PI * roll) : 0);
    seatRec.yaw = ride.heading + Math.PI;
    session.perched = seatRec;
    session.perchHold = seatRec;
    player.perchY = seatRec.y;
    cat.position.set(ride.x, gy(ride.x, ride.z) + seatRec.y, ride.z);
    cat.rotation.set(0, ride.heading + Math.PI, roll * Math.PI * 2);
    session.idleTime = 0;
  }

  /** @param {SkiSession | null | undefined} session */
  function placePartner(session) {
    let on = /** @type {THREE.Object3D | null} */ (null);
    const list = session?.remotes?.list;
    if (list) for (let i = 0; i < list.length; i++) { const r = list[i]; if (r?.seatId === 'snow-skis' && r.group && r.group.visible !== false) { on = r.group; break; } }
    partnerSkis.visible = !!on;
    if (!on) return;
    partnerSkis.position.set(on.position.x, gy(on.position.x, on.position.z) + 0.01, on.position.z);
    partnerSkis.rotation.set(0, on.rotation.y - Math.PI, 0);
  }

  /** @param {SkiSession | null | undefined} session */
  const blocked = (session) => !!(session?.perched || session?.leaping);

  /** @param {THREE.Object3D} cat @param {SkiPlayer} player @param {SkiSession} session */
  function board(cat, player, session, c = course) {
    course = c;
    cleared = new Set();
    rolling = 0;
    ride = fresh();
    // she leaps onto them (game/rideleap.js); she glides when she has landed
    leap.begin({ cat, player, session }, { to: standAt, land: () => {
      mode = 'riding';
      if (session.fair) session.fair.riding = { id: 'snow-skis' };
      standCat(cat, player, session);
    } });
  }

  /** @param {THREE.Object3D} cat @param {SkiPlayer} player @param {SkiSession} session @param {boolean} [cheer] */
  function getOut(cat, player, session, cheer = false) {
    const to = hopOffSpot(ride, course.hops());
    mode = 'parked';
    rolling = 0;
    session.perched = null;
    session.perchHold = null;
    if (session.fair) session.fair.riding = null;
    cat.rotation.set(0, ride.heading + Math.PI, 0);
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    leap.begin({ cat, player, session }, { to: () => down }, true); // and a jump down, the same way
    runs++;
    const all = cleared.size >= course.gateCount;
    if (cheer) {
      say('snowville-skis-land', all ? course.all() : course.land());
      if (!paid && progression?.addPoints) { paid = true; progression.addPoints(3); say('snowville-skis-paws', phrase('snowville.skis.paws')); }
      if (all && giveGoggles()) { audio?.fanfare?.(); say('snowville-skis-goggles', phrase('snowville.skis.goggles')); } // every gate on one run: the Ski Goggles, once ever
      api.onRunEnd?.({ cleared: cleared.size, all, runs });
    }
    ride = fresh();
  }

  /** The soft tumble (only a course that has `rough`): one roll in a puff of snow, down to the slowest speed, and on. Reduced motion: no roll, no puff, only the slow-down and the line. @param {SkiSession | null | undefined} session */
  function tumble(session) {
    tumbles++;
    ride = { ...ride, v: course.spec.vMin };
    say('snowville-skis-soft', course.soft ? course.soft() : '');
    if (!reducedMotion) { rolling = TUMBLE_SECONDS; (session ?? lastSession)?.fx?.burst?.(new THREE.Vector3(ride.x, gy(ride.x, ride.z) + 0.3, ride.z), 0xffffff, 12); }
  }

  // one step while she glides: her stick, then the gates she passed (a chime and a puff each)
  /** @param {number} dt @param {{ fwd: number, side: number } | null} input @param {THREE.Object3D | null} cat @param {SkiPlayer | null} player @param {SkiSession | null | undefined} session */
  function advance(dt, input, cat, player, session) {
    if (mode !== 'riding') return;
    const prev = ride.s;
    ride = stepPath(ride, input, dt, course.spec, course.path);
    if (rolling > 0) rolling = Math.max(0, rolling - dt);
    for (const i of course.gates(prev, ride)) {
      if (cleared.has(i)) continue;
      cleared.add(i);
      audio?.chime?.();
      if (!reducedMotion) (session ?? lastSession)?.fx?.burst?.(new THREE.Vector3(ride.x, gy(ride.x, ride.z) + 0.3, ride.z), 0xffffff, 8);
    }
    if (course.rough?.(prev, ride)) tumble(session);
    if (ride.s >= course.len - course.finish && cat) getOut(cat, /** @type {SkiPlayer} */ (player), /** @type {SkiSession} */ (session), true); // the run's end: set down at the foot, with a cheer
  }

  /** @param {number} dt @param {THREE.Object3D} cat @param {SkiPlayer} player @param {SkiSession} session */
  function step(dt, cat, player, session) {
    let input = /** @type {{ fwd: number, side: number } | null} */ (null);
    if (mode === 'riding' && player?.inputActive) {
      const d = player.inputDirection(), h = ride.heading;
      input = { fwd: d.x * Math.sin(h) + d.z * Math.cos(h), side: d.x * -Math.cos(h) + d.z * Math.sin(h) };
    }
    advance(dt, input, cat, player, session);
    if (mode === 'riding') {
      before.copy(cat.position);
      standCat(cat, player, session);
      if (camera) {
        camera.position.add(before.negate().add(cat.position));
        camW += (1 - camW) * Math.min(1, dt * SKI_FRAME.camEase);
        followCamera(camera, cat.position, camW, ride, course.spec.vMax, gy);
        handback.keep(camera, cat.position, camW);
      }
    }
  }

  const prev = () => hookOrig ?? {};
  const hooks = {
    /** @param {number} dt @param {number} t @param {SkiHookArgs} args */
    update(dt, t, args) {
      prev().update?.(dt, t, args);
      if (!installed) return;
      const { cat, player, session } = args;
      lastPlayer = player;
      lastSession = session;
      ticked = true;
      leap.step(dt);
      if (wantOn && mode === 'parked' && !leap.on) { wantOn = false; if (!blocked(session)) board(cat, player, session, wantCourse ?? undefined); }
      if (wantOff && mode === 'riding') { wantOff = false; getOut(cat, player, session); }
      wantOn = false;
      wantOff = false;
      step(dt, cat, player, session);
      place();
      if (mode !== 'riding' && camW > 0) { camW = Math.max(0, camW - dt * SKI_FRAME.camEase * (camW + 0.3)); if (camW < 0.004) camW = 0; handback.ease(camera, cat.position, camW); }
    },
    /** @param {number} dt @param {number} t @param {SkiHookArgs} args */
    late(dt, t, args) {
      if (mode !== 'riding') return prev().late?.(dt, t, args);
      const { session } = args;
      if (session.perched !== seatRec) session.perched = seatRec;
      session.perchHold = seatRec;
      return undefined;
    },
    /** @param {unknown[]} a */
    jump(...a) { return leap.on ? true : mode === 'riding' ? false : (prev().jump?.(...a) ?? false); },
    /** @param {unknown[]} a */
    pawKind(...a) { return mode === 'riding' || leap.on ? 'none' : (prev().pawKind?.(...a) ?? null); },
    /** @param {unknown[]} a */
    canBoard(...a) { return mode === 'riding' || leap.on ? false : (prev().canBoard?.(...a) ?? false); },
    /** @param {unknown[]} a */
    groundSpot(...a) {
      if (leap.on) { const at = leap.spot; return { x: at.x, z: at.z }; }
      if (mode !== 'riding') return prev().groundSpot?.(...a) ?? null;
      const to = hopOffSpot(ride, course.hops()); // a walk that ends on the slope is saved on a free spot
      return { x: to.x, z: to.z };
    },
    dispose() {},
  };

  /** @param {SkiSession} session */
  function install(session) {
    if (installed || !session) return;
    hookSession = session;
    hookOrig = session.fair;
    session.fair = /** @type {SkiSession['fair']} */ (/** @type {unknown} */ ({ ...(hookOrig ?? {}), ...hooks, riding: null }));
    installed = true;
  }

  /** @param {SkiPoint | null | undefined} catPos */
  function decide(catPos) {
    if (!catPos) return null;
    if (mode === 'riding') return { kind: 'off', line: phrase('snowville.skis.off') };
    if (leap.on || blocked(hookSession)) return null;
    if (ctx.entry) { const c = ctx.entry(catPos); return c ? { kind: 'on', line: c.line?.() ?? '', course: c } : null; } // (the trails: a sign, not the Bunny Run's rack)
    /** @param {{ x: number, z: number }} a */
    const near = (a) => dist(catPos, a) <= K.REACH && Math.abs((catPos.y ?? 0) - gy(a.x, a.z)) < 1.2;
    // the bench's goggles lie out once she has skied a few runs and has not got them (so nobody is shut out of them)
    if (runs >= K.GOGGLE_RUNS && progression && !hasGoggles() && dist(catPos, K.BENCH) <= K.REACH - 1.0 && Math.abs((catPos.y ?? 0) - gy(K.BENCH.x, K.BENCH.z)) < 1.2) return { kind: 'goggles', line: phrase('snowville.skis.bench') };
    return near(K.RACK) || near(K.START) ? { kind: 'on', line: phrase('snowville.skis.on') } : null;
  }

  const api = {
    /** @type {Record<string, { promptAt: (p: SkiPoint | null | undefined) => string | null, interact: () => string | null }>} */
    slots: {},
    skis,
    partnerSkis,
    get riding() { return mode === 'riding'; },
    get mode() { return mode; },
    get ride() { return ride; },
    get runs() { return runs; },
    get cleared() { return cleared.size; },
    get course() { return course; },
    get tumbles() { return tumbles; },
    hooks,
    install,
    onRunEnd: /** @type {((r: { cleared: number, all: boolean, runs: number }) => void) | null} */ (null),
    get state() { return { mode, riding: mode === 'riding', camW, x: ride.x, z: ride.z, s: ride.s, v: ride.v, lat: ride.lat, runs, cleared: cleared.size, tumbles, rolling: rolling > 0, course: course.id }; },
    /** @param {SkiPoint | null | undefined} catPos */
    promptAt(catPos) {
      want = decide(catPos);
      return want ? want.line : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      if (w.kind === 'goggles') { if (giveGoggles()) { audio?.fanfare?.(); say('snowville-skis-bench', phrase('snowville.skis.bench.got')); } return w.kind; }
      if (w.kind === 'on') { wantOn = true; wantCourse = w.course ?? null; } else wantOff = true;
      return w.kind;
    },
    /** The area life's own frame: the walk's session and ground, the camera. */
    /** @param {number} dt @param {number} t @param {SkiPoint | null | undefined} catPos @param {THREE.Camera | null | undefined} cam @param {SkiSession | null | undefined} session */
    frame(dt, t, catPos, cam, session) {
      const d = dt > 0 ? dt : 0;
      clock += d;
      camera = cam ?? camera;
      if (session?.ground && !ground) ground = session.ground;
      if (session) { install(session); lastSession = session; }
      if (!ticked && mode === 'riding') advance(d, null, session?.cat ?? null, lastPlayer, session); // (the walk's hook did not run this frame: she still glides)
      ticked = false;
      place();
      placePartner(session);
    },
    dispose() {
      // a walk that ends while she skis: set her down on a free spot, the fair she found put back (only if it is still ours)
      const s = hookSession;
      if (mode === 'riding' && s?.cat && lastPlayer) getOut(s.cat, lastPlayer, s);
      leap.finish(); // no walk is left to land her in: straight to the ground
      if (s && installed) {
        if (s.perched === seatRec) { s.perched = null; s.perchHold = null; }
        if (s.fair && s.fair.update === hooks.update) s.fair = hookOrig;
      }
      installed = false;
      scene.remove(skis, partnerSkis);
      skis.geometry.dispose();
      for (const m of Object.values(M)) m.dispose?.();
    },
  };
  Object.assign(api.slots, {
    riding: { promptAt: (/** @type {SkiPoint | null | undefined} */ p) => (mode === 'riding' ? api.promptAt(p) : null), interact: () => api.interact() },
    skis: { promptAt: (/** @type {SkiPoint | null | undefined} */ p) => (mode === 'riding' ? null : api.promptAt(p)), interact: () => api.interact() },
  });
  place();
  return api;
}
