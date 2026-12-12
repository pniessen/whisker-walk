// =============================================================================
// THE LAUNCH COMPLEX ON A WALK (milestone 6: chapter 3, "Hello"). Made once a walk by world/moonlife.js; update(dt, t, catPos, camera, session)
// every frame; the walk asks promptAt(catPos) and interact() for the action button, as for the base, Star Hill and Dot. The rules are
// world/moonmission.js (the step machine, steps 6 to 8) and world/moonlaunch.js (the flight: a pure function of the seconds since T0); this carries them out
// (the state-changing rules are in world/moonlaunchrules.js, the prompts and the per-frame pictures in world/moonlaunchview.js):
//
//   6. THE POSTCARD. At the Message Desk in the dome (once Earth is found) a page offers three stamps, a paw, a star, a heart. The one she picks is
//      saved (state.moon.stamp) and the postcard is in her mouth (one thing at a time: the cells are plugged in by now). Interact at the
//      rocket's mailbox slot posts it: step 6. A postcard she still holds at the walk's end is simply not carried next time (the stamp is kept).
//   7. THE LAUNCH. Interact at the Launch Desk's big red button: a countdown (five numbers on the board, a tick a second), the gantry's arm swings away,
//      ignition, the rocket climbs (a plume, a smoke pool, the camera tilting up with it) and goes. With the postcard posted this is the real launch: at
//      ignition step 7 is saved ("sent, reply waiting"). With no postcard it is a free test launch (nothing is saved but the page's count), so a child can just
//      watch and the mission can never be stranded by a missing rocket. Anyone's press launches for everyone in a room: credit({ kind: 'launch', t0, now }).
//      The pad also launches by itself every 5 minutes of the room's clock (a siren, then the board): the DEMO, which saves nothing.
//   8. THE REPLY. Within 6 m of Earthrise Rock, 40 s after the launch (at once if she launched on an earlier walk), Earth's night side blinks her stamp, a chime
//      plays, Pip dances. Step 8, `moonstory` (40 paws once), the Moon Badge (owned and put on if her collar is bare) and the journal's "Hello, Earth!" page.
//      From then on Earth carries her stamp, and the stone binocular stand on the rock (Interact) shows it blinking, close up.
//
// No fail state, nothing timed that she can lose. Reduced motion: a 3 s count, no smoke, no camera tilt, a steady plume. The only clock read is the injected
// ctx.clock (the room's, else the device's wall clock) for the demo. Where there is no document the pages do nothing.
// =============================================================================

import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import * as P from './moonplan.js';
import * as M from './moonmission.js';
import * as L from './moonlaunch.js';
import { createZones } from './moonzones.js';
import { createMoonSound } from './moonsound.js';
import { createStampPicker, createEarthView, drawStamp } from './moonstamps.js';
import { carryAt, leaveMouth } from '../carrylook.js';
import { REPLY_SEQ, say, dist, paintReply, decideTarget, paintFlight, restoreScenery } from './moonlaunchview.js';
import { createLaunchRules } from './moonlaunchrules.js';

export { REACH_L, FAR_ROCKET, FAR_ARM, FAR_IDLE, NEAR_SMOKE, REPLY_SEQ } from './moonlaunchview.js';

// the pages' texts (every id a literal phrase('...') for the phrase table's scan)
function pageLine(/** @type {string} */ key) {
  switch (key) {
    case 'moon.stamp.ask': return phrase('moon.stamp.ask');
    case 'moon.stamp.paw': return phrase('moon.stamp.paw');
    case 'moon.stamp.star': return phrase('moon.stamp.star');
    case 'moon.stamp.heart': return phrase('moon.stamp.heart');
    case 'moon.stamp.close': return phrase('moon.stamp.close');
    case 'moon.binoc.close': return phrase('moon.binoc.close');
    case 'moon.pad.stamp': return phrase('moon.pad.stamp');
    case 'moon.pad.binoc': return phrase('moon.pad.binoc');
    default: return '';
  }
}

// the postcard in her mouth: a small card with her stamp on it (one mesh, one canvas, drawn when it is picked up)
/** @param {Document | undefined} doc */
function makePostcard(doc) {
  let cv = /** @type {HTMLCanvasElement | null} */ (null);
  try { cv = doc?.createElement?.('canvas') ?? (typeof document === 'undefined' ? null : document.createElement('canvas')); } catch { cv = null; }
  const g = cv && cv.getContext?.('2d') ? (cv.width = 128, cv.height = 96, cv.getContext('2d')) : null;
  const tex = g ? new THREE.CanvasTexture(cv) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.375), mat);
  mesh.name = 'moon:postcard';
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  return {
    mesh,
    draw(/** @type {number} */ id) {
      if (!g) return;
      g.fillStyle = '#f7f1e0'; g.fillRect(0, 0, 128, 96);
      g.strokeStyle = '#d6584a'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 90);
      drawStamp(g, id, 64, 50, 28);
      /** @type {THREE.CanvasTexture} */ (tex).needsUpdate = true;
    },
    dispose() { tex?.dispose(); mat.dispose(); mesh.geometry.dispose(); },
  };
}

// the countdown board: one sprite with a big number on a dark screen (nothing until a count is on)
/** @param {Document | undefined} doc */
function makeBoard(doc) {
  let cv = /** @type {HTMLCanvasElement | null} */ (null);
  try { cv = doc?.createElement?.('canvas') ?? (typeof document === 'undefined' ? null : document.createElement('canvas')); } catch { cv = null; }
  const g = cv && cv.getContext?.('2d') ? (cv.width = cv.height = 128, cv.getContext('2d')) : null;
  const tex = g ? new THREE.CanvasTexture(cv) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
  const sprite = new THREE.Sprite(mat);
  sprite.name = 'moon:count';
  sprite.visible = false;
  const B = P.COUNT_BOARD;
  sprite.scale.set(B.size, B.size, 1);
  Object.assign(sprite.userData, { noMerge: true, noCast: true, noContactShadow: true });
  let shown = -1;
  return {
    sprite,
    show(/** @type {number} */ n) {
      if (n === shown) return;
      shown = n;
      if (!g) return;
      g.clearRect(0, 0, 128, 128);
      g.fillStyle = '#16212d'; g.fillRect(6, 6, 116, 116);
      g.strokeStyle = '#f0c43c'; g.lineWidth = 8; g.strokeRect(6, 6, 116, 116);
      g.fillStyle = '#ffffff'; g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(n), 64, 70);
      /** @type {THREE.CanvasTexture} */ (tex).needsUpdate = true;
    },
    dispose() { tex?.dispose(); mat.dispose(); },
  };
}

// createLaunchLive(ctx) -> { update, promptAt, interact, credit, frame, tilt, state, flight, dispose, ... }
// ctx: { scene, reducedMotion, ground, tier, audio, progression, log, doc, win, clock, pip, sky, pads }
/** @param {import('../types/moonlaunch.js').MoonLaunchCtx} ctx */
export function createLaunchLive(ctx) {
  const { scene, reducedMotion = false, progression = null } = ctx;
  const ground = ctx.ground ?? { y: P.moonY };
  const doc = /** @type {Document | undefined} */ (ctx.doc ?? (typeof document === 'undefined' ? null : document));
  const win = /** @type {Window | undefined} */ (ctx.win ?? (typeof window === 'undefined' ? null : window));
  // the room's clock if the walk gives one, else the device's wall clock; with no page at all (the tests) a clock that never reaches a demo's T0, so nothing launches by itself
  const wall = ctx.clock ?? (typeof document === 'undefined' ? () => 0 : () => Date.now() / 1000);
  const sound = createMoonSound(ctx.audio ?? null);
  const zones = createZones();
  const byName = (/** @type {string} */ n) => scene.getObjectByName(n) ?? null;
  const rocket = byName('moon:rocket');
  const arm = byName('moon:arm');
  const plume = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material> | null} */ (byName('moon:plume'));
  const smoke = /** @type {THREE.Points | null} */ (byName('moon:smoke'));
  if (reducedMotion && smoke) { smoke.visible = false; smoke.parent?.remove(smoke); }
  const puffs = reducedMotion ? 0 : smoke?.geometry?.attributes?.position?.count ?? 0;
  const baseY = ground.y(P.ROCKET.x, P.ROCKET.z);
  const standY = baseY + P.ROCKET.stand;
  const ledge = P.ROCK_LEDGES[2];
  const ledgeTop = ground.y(ledge.x, ledge.z) + ledge.y;
  const rec = () => progression?.state?.moon ?? {};
  const norm = () => M.normalize(rec());
  const stampNow = () => M.stampOf(rec());

  // the walk's state, shared with the rules (moonlaunchrules.js)
  const w = {
    clock: 0,
    disposed: false,
    target: /** @type {{ kind: string, line: string } | null} */ (null),
    carryingCard: -1, // the stamp on the postcard in her mouth, or -1 (never saved)
    // (milestone 9) THE SECOND ROCKET, Pip's errand once the story is told: a fresh stamp at the Message Desk, the postcard posted in the rolled-out rocket, the big red button.
    // second = { stage: 0 desk | 1 card in her mouth | 2 posted, onDone } or null. Nothing of it is saved; the story's own step (8) is never touched.
    second: /** @type {{ stage: number, onDone: (() => void) | null | undefined } | null} */ (null),
    flight: /** @type {{ t0: number, real: boolean, demo: boolean, second: boolean, reduced: boolean, cd: ReturnType<typeof L.createCountdown> } | null} */ (null),
    lastLaunchAt: /** @type {number | null} */ (null), // this walk's own launch (walk seconds): the reply waits 40 s after it; null = launched on an earlier walk (or not at all this walk)
    reply: /** @type {{ t0: number } | null} */ (null), // { t0 } while the answer plays
    demoCycle: -1,
    sirenCycle: -1,
    toldWait: false,
    countedThisWalk: false,
    sceneHold: /** @type {{ x: number, y: number, z: number, yaw: number } | null} */ (null),
    later: /** @type {{ at: number, fn: () => void }[]} */ ([]),
    lastSession: /** @type {{ cat?: THREE.Object3D } | null} */ (null),
  };

  const postcard = makePostcard(doc);
  const board = makeBoard(doc);
  scene.add(postcard.mesh, board.sprite);
  const boardBase = ground.y(P.COUNT_BOARD.x, P.COUNT_BOARD.z);
  board.sprite.position.set(P.COUNT_BOARD.x, boardBase + P.COUNT_BOARD.y, P.COUNT_BOARD.z);
  const rules = createLaunchRules(w, { progression, log: ctx.log ?? null, sound, postcard, ctx, reducedMotion, norm, stampNow });
  const parts = { rocket, arm, plume, smoke, puffs, board, standY, baseY, reducedMotion };
  const geo = { rec, ground, baseY, ledgeTop, reducedMotion };

  const picker = createStampPicker({
    doc, win, pads: ctx.pads, line: pageLine,
    selected: Math.max(0, M.stampOf(rec())),
    onPick: (id) => rules.choose(id),
    onClose: () => { w.sceneHold = null; },
  });
  const view = createEarthView({ doc, win, pads: ctx.pads, line: pageLine, reducedMotion, stamp: -1, onClose: () => { w.sceneHold = null; } });
  const paintSky = () => paintReply(ctx.sky, rec(), w.reply, w.clock, reducedMotion);

  // ---- the saving ------------------------------------------------------------------------------------------------------------------
  /** @param {ReturnType<typeof M.apply>['moon']} next */
  function commit(next) {
    const pr = progression;
    if (!pr?.state) return;
    pr.state.moon = { ...(pr.state.moon ?? {}), step: next.step, cells: next.cells, scope: M.scopeBits(next), stamp: M.stampOf(next) };
    pr.addPoints?.(0); // the save's own "persist now": adds nothing
  }
  /** @param {{ kind: string, id?: number }} ev */
  function perform(ev, /** @type {{ remote?: boolean }} */ { remote = false } = {}) {
    const r = remote ? M.credit(progression?.state?.moon, ev) : M.apply(progression?.state?.moon, ev);
    if (!r.changed) return null;
    commit(r.moon);
    return r.effect;
  }

  // ---- Earth's answer, on the sky ---------------------------------------------------------------------------------------------------
  const stampNow = () => M.stampOf(rec());
  function paintSky() {
    const sky = ctx.sky;
    if (!sky?.setReply) return;
    const s = stampNow();
    if (!M.storyDone(rec()) || s < 0) { if (!reply) sky.setReply(0, 0); return; }
    if (reply) {
      const k = clock - reply.t0;
      const seq = REPLY_SEQ;
      let level;
      if (reducedMotion) level = 1;
      else if (k < seq.blink * seq.blinks) level = 0.5 + 0.5 * Math.sin((k / seq.blink) * Math.PI * 2 - Math.PI / 2); // three slow blinks, one every 1.3 s
      else level = 0.6 + 0.4 * smooth(1 - (k - seq.blink * seq.blinks) / 2);
      sky.setReply(s, level);
    } else sky.setReply(s, 0.6); // from now on Earth carries her stamp
  }

  function finishStory() {
    const pr = progression;
    const st = pr?.state;
    if (st?.unlocked?.accessories && !st.unlocked.accessories.includes('moonbadge')) st.unlocked.accessories.push('moonbadge');
    if (st?.equipped && st.equipped.collar == null) st.equipped.collar = 'moonbadge';
    try { pr?.recordSighting?.('mnstory'); } catch { /* a stand-in save */ }
    if (log) log.awardOnce('moonstory', 'moon-story', phrase('moon.story.pay'));
    later.push({ at: clock + REPLY_SEQ.badge, fn: () => say('moon-badge', phrase('moon.badge')) });
  }
  function startReply() {
    if (reply) return;
    const effect = perform({ kind: 'reply' });
    if (!effect) return;
    reply = { t0: clock };
    sound.reply();
    ctx.pip?.dance?.();
    ctx.pip?.beep?.();
    later.push({ at: clock + 1.2, fn: () => say('moon-reply', phrase('moon.reply')) });
    later.push({ at: clock + REPLY_SEQ.pay, fn: finishStory });
  }

  // ---- the launch -------------------------------------------------------------------------------------------------------------------
  /** @param {{ t0: number, real: boolean, demo?: boolean, silent?: boolean, second?: boolean }} opts */
  function startFlight({ t0, real, demo = false, silent = false, second: isSecond = false }) {
    if (flight) return false;
    flight = { t0, real, demo, second: isSecond, reduced: reducedMotion, cd: L.createCountdown(reducedMotion) };
    if (silent && flight.cd.advance(clock - t0).some((ev) => ev.kind === 'go')) onGo(true); // joined late: what was already counted is not counted again, but the ignition still counts
    return true;
  }
  function onGo(silent = false) {
    if (/** @type {NonNullable<typeof flight>} */ (flight).second && second) { const done = second.onDone; second = null; try { done?.(); } catch { /* the errand's hook must never stop a launch */ } }
    if (!silent) {
      sound.tick(true);
      sound.rumble();
      if (!/** @type {NonNullable<typeof flight>} */ (flight).demo) say('moon-go', phrase('moon.count.go')); // a demo's lift-off is only to watch: no toast, no count
    }
    if (!/** @type {NonNullable<typeof flight>} */ (flight).demo && !countedThisWalk) {
      countedThisWalk = true; // the journal's "Rocket Launch" page counts the walks a rocket was launched on
      try { progression?.recordSighting?.('mnlaunch'); } catch { /* a stand-in save */ }
    }
    if (/** @type {NonNullable<typeof flight>} */ (flight).real && perform({ kind: 'launch' })) {
      lastLaunchAt = /** @type {NonNullable<typeof flight>} */ (flight).t0;
      if (!silent) later.push({ at: clock + 5, fn: () => say('moon-sent', phrase('moon.launch.sent')) });
    }
  }
  // her own press on the big red button: a real launch with the postcard posted, else a free test launch
  function press() {
    if (flight) {
      if (flight.demo && !flight.real && norm().step === M.STEP.loaded && (clock - flight.t0) < L.countOf(reducedMotion)) flight.real = true; // she joined a demo's count: it is hers
      return;
    }
    startFlight({ t0: clock, real: norm().step === M.STEP.loaded, second: second?.stage === 2 });
  }

  // ---- the postcard ------------------------------------------------------------------------------------------------------------------
  /** @param {number} id */
  function choose(id) {
    if (second && norm().step >= M.STEP.replied) { // the second rocket's fresh stamp: not saved (the story's own stamp is kept)
      second.stage = 1;
      carryingCard = id;
      postcard.draw(id);
      sound.chirp?.();
      say('moon-card-got', phrase('moon.card.got'));
      return;
    }
    const effect = perform({ kind: 'stamp', id });
    if (effect === null && stampNow() !== id) return; // not at this step
    carryingCard = id;
    postcard.draw(id);
    sound.chirp?.();
    say('moon-card-got', phrase('moon.card.got'));
  }
  function post() {
    if (second && second.stage === 1 && norm().step >= M.STEP.replied) {
      second.stage = 2;
      carryingCard = -1;
      sound.click();
      say('moon-card-posted', phrase('moon.rocket.loaded'));
      return;
    }
    const effect = perform({ kind: 'load' });
    if (!effect) return;
    carryingCard = -1;
    sound.click();
    say('moon-card-posted', phrase('moon.rocket.loaded'));
  }

  // ---- the action button ----------------------------------------------------------------------------------------------------------------
  const level = (/** @type {{ y: number }} */ catPos, /** @type {number} */ y) => Math.abs(catPos.y - y) < REACH_L.level;
  /** @param {{ x: number, y: number, z: number } | null | undefined} catPos */
  function decide(catPos) {
    if (disposed || !catPos || picker.isOpen || view.isOpen) return null;
    const step = norm().step;
    const again = second && step >= M.STEP.replied; // the second rocket
    if (dist(catPos, P.MESSAGE_DESK) < REACH_L.desk && level(catPos, ground.y(P.MESSAGE_DESK.x, P.MESSAGE_DESK.z)) && ((step >= M.STEP.awake && step < M.STEP.loaded) || (again && /** @type {NonNullable<typeof second>} */ (second).stage === 0))) return { kind: 'desk', line: lineOf('moon.desk.prompt') };
    if (carryingCard >= 0 && (step === M.STEP.aimed || (again && /** @type {NonNullable<typeof second>} */ (second).stage === 1)) && dist(catPos, P.ROCKET) < REACH_L.rocket && level(catPos, baseY)) return { kind: 'rocket', line: lineOf('moon.rocket.prompt') };
    const inCount = flight && flight.demo && (clock - flight.t0) < L.countOf(reducedMotion);
    if ((!flight || inCount) && dist(catPos, P.LAUNCH_DESK) < REACH_L.button && level(catPos, ground.y(P.LAUNCH_DESK.x, P.LAUNCH_DESK.z))) return { kind: 'button', line: lineOf('moon.launch.prompt') };
    if (dist(catPos, P.BINOCULARS) < P.BINOCULARS.reach && Math.abs(catPos.y - ledgeTop) < P.BINOCULARS.level) return { kind: 'binoc', line: lineOf('moon.binoc.prompt') };
    return null;
  }
=======
  const view = createEarthView({ doc, win, pads: ctx.pads, line: pageLine, reducedMotion, stamp: -1, onClose: () => { w.sceneHold = null; } });
  const paintSky = () => paintReply(ctx.sky, rec(), w.reply, w.clock, reducedMotion);
>>>>>>> origin/main

  /** @param {{ cat?: THREE.Object3D } | null} [session] */
  function holdAt(session) {
    const s = session ?? w.lastSession;
    w.sceneHold = s?.cat ? { x: s.cat.position.x, y: s.cat.position.y, z: s.cat.position.z, yaw: s.cat.rotation.y } : { x: 0, y: 0, z: 0, yaw: 0 };
  }

  const api = {
    get state() {
      const { clock, carryingCard, flight, reply, lastLaunchAt } = w;
      return { clock, carryingCard, flight: flight ? { t0: flight.t0, real: flight.real, demo: flight.demo } : null, reply: !!reply, lastLaunchAt, open: picker.isOpen || view.isOpen, record: rec() };
    },
    get picker() { return picker; },
    get view() { return view; },
    get board() { return board; },
    get postcard() { return postcard; },
    get carryingCard() { return w.carryingCard; },
    // (milestone 9) the second rocket: Pip's errand turns it on (onDone: the second flight's ignition) or off (null)
    setSecond(onDone) { w.second = onDone ? { stage: 0, onDone } : null; if (!w.second && w.carryingCard >= 0 && norm().step >= M.STEP.replied) w.carryingCard = -1; },
    get second() { return w.second; },
    // the camera's tilt this frame (radians; 0 unless a launch is climbing): the Moon's life applies it before the sky is placed
    tilt() { return w.flight && !reducedMotion ? L.launchPose(w.clock - w.flight.t0, false).tilt : 0; },
    promptAt(catPos) {
      w.target = w.disposed || !catPos || picker.isOpen || view.isOpen ? null : decideTarget(catPos, w, geo);
      return w.target ? w.target.line : null;
    },
    interact() {
      if (!w.target || w.disposed) return null;
      const t = w.target;
      w.target = null;
      if (t.kind === 'desk') {
        if (norm().step === M.STEP.awake) say('moon-desk-later', phrase('moon.goal.scope'));
        else { holdAt(); picker.open(); }
      } else if (t.kind === 'rocket') rules.post();
      else if (t.kind === 'button') rules.press();
      else if (t.kind === 'binoc') { holdAt(); view.setStamp(M.storyDone(rec()) ? stampNow() : -1); view.open(); }
      return t.kind;
    },
    // anyone's press launches for everyone (the wire event itself is the room milestone's; the hook is this): { kind: 'launch', t0, now } with both
    // readings from the room's clock. Moves this device's own step only if its own postcard is posted. A bad event does nothing.
    /** @param {{ kind?: string, t0?: number, now?: number } | null} [ev] */
    credit(ev) {
      if (!ev || typeof ev !== 'object' || ev.kind !== 'launch') return null;
      const total = L.totalOf(reducedMotion);
      const elapsed = Number.isFinite(ev.t0) && Number.isFinite(ev.now) ? /** @type {number} */ (ev.now) - /** @type {number} */ (ev.t0) : NaN;
      if (!(elapsed >= 0 && elapsed < total)) return null;
      if (w.flight) return null; // one rocket at a time
      rules.startFlight({ t0: w.clock - elapsed, real: norm().step === M.STEP.loaded, silent: elapsed > 0.25 });
      return 'launch';
    },
    // the walk's own hook (the rover's, every frame): the cat is held where she stands while a page is open
    /** @param {number} dt @param {number} t */
    frame(dt, t, { cat, player, session } = /** @type {any} */ ({})) {
      w.lastSession = session ?? w.lastSession;
      if (!(picker.isOpen || view.isOpen) || !w.sceneHold || !cat) return;
      cat.position.set(w.sceneHold.x, w.sceneHold.y, w.sceneHold.z);
      cat.rotation.y = w.sceneHold.yaw;
      player?.halt?.();
      if (session) { session.idleTime = 0; session.pounceTime = 0; }
    },
    /** @param {number} dt @param {number} t */
    update(dt, t, catPos = /** @type {{ x: number, y: number, z: number } | null} */ (null), camera = /** @type {THREE.Camera | null} */ (null), session = /** @type {{ cat?: THREE.Object3D } | null} */ (null)) {
      if (w.disposed) return;
      const step = dt > 0 ? dt : 0;
      w.clock += step;
      w.lastSession = session ?? w.lastSession;
      for (let i = w.later.length - 1; i >= 0; i--) if (w.clock >= w.later[i].at) w.later.splice(i, 1)[0].fn();
      picker.update();
      view.update(step, t);

      const r = norm();
      const near = catPos ? /** @type {{ C?: boolean }} */ (zones.update(catPos.x, catPos.z)).C : false;

      // the demo: every 5 minutes of the room's clock the pad launches by itself (a siren first); it saves nothing
      const d = L.demoState(wall());
      if (d.siren && w.sirenCycle !== d.cycle) { w.sirenCycle = d.cycle; if (!w.flight) sound.siren(); }
      if (!w.flight && w.demoCycle !== d.cycle && d.elapsed >= 0 && d.elapsed < L.totalOf(reducedMotion)) {
        w.demoCycle = d.cycle;
        rules.startFlight({ t0: w.clock - d.elapsed, real: false, demo: true, silent: d.elapsed > 0.25 });
      }

      // the flight
      let pose = /** @type {ReturnType<typeof L.launchPose> | null} */ (null);
      if (w.flight) {
        const e = w.clock - w.flight.t0;
        pose = L.launchPose(e, reducedMotion);
        for (const ev of w.flight.cd.advance(e)) {
          if (ev.kind === 'tick') { sound.tick(false); board.show(ev.n); }
          else rules.onGo();
        }
        if (pose.over) {
          w.flight = null;
          pose = null;
        }
      }
      // (a demo whose cycle has gone by does not come back; a real flight is over after its 40 s)

      paintFlight(parts, pose, catPos, camera, w, near);

      // the postcard in her mouth
      if (w.carryingCard >= 0 && catPos) {
        postcard.mesh.visible = true;
        carryAt(postcard.mesh, session, catPos);
      } else { postcard.mesh.visible = false; leaveMouth(postcard.mesh); }
      if (r.step >= M.STEP.loaded && !(w.second?.stage === 1)) w.carryingCard = -1; // it is in the rocket (the second rocket's card stays in her mouth until it is posted)

      // Earth's answer: she waits on the ridge
      if (catPos && r.step === M.STEP.sent && !w.reply) {
        const nearRock = dist(catPos, ledge) <= P.REPLY_NEAR;
        if (nearRock) {
          const since = w.lastLaunchAt === null ? null : w.clock - w.lastLaunchAt;
          if (L.replyReady(since)) rules.startReply();
          else if (!w.toldWait) { w.toldWait = true; say('moon-reply-wait', phrase('moon.reply.wait')); }
        }
      }
      if (w.reply && w.clock - w.reply.t0 > REPLY_SEQ.blink * REPLY_SEQ.blinks + 3) w.reply = null;
      paintSky();
    },
    dispose() {
      if (w.disposed) return;
      w.disposed = true;
      picker.close();
      view.close();
      sound.dispose();
      scene.remove(postcard.mesh, board.sprite);
      postcard.dispose();
      board.dispose();
      restoreScenery(parts);
      ctx.sky?.setReply?.(0, 0);
    },
  };
  paintSky();
  return api;
}
