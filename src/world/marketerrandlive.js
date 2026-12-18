import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { painted } from './marketparts.js';
import { bus } from '../events.js';
import { jobGate } from '../jobgate.js';
import { withLocalUuids } from './localuuids.js';
import { ERRAND, ERRAND_IDS, errandKey, errandPageId, initial, apply, isDone, awningAt, musicianSpot } from './marketerrands.js';
import { ERRAND_WORDS } from './marketerrandwords.js';
import { noteFinish } from '../jobs/jobsave.js';
import { createMarketCues } from './marketcues.js';
import { dist, createMouseActor, createPigeonFlock, createStray } from './marketerrandactors.js';

// =============================================================================
// THE MARKET'S SIX MISSIONS ON A WALK (docs/superpowers/specs/2026-11-27-market-missions.md). Made once a walk by
// world/marketlife.js; update(dt, t, catPos, session) every frame. The step machines are world/marketerrands.js; this
// file draws their little props, feeds them what she does, and says and pays what they answer.
//
// PER DEVICE, like the Farm's jobs: nothing is sent to a co-walker, and each child's own save and own walk carry her own.
// Each pays AWARDS.marketjob once a walk and counts on its journal page; a walk picked up again finds the ones it already
// paid finished (log.count). Props are made here, in the life (not in the build), in tiny meshes, under their own uuid
// stream. Draws no random number: the pigeons' flight is a function of the table's own spot.
// =============================================================================

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ carry?: { mouth?: { held?: { id?: string } | null, grip?: number }, items?: { addHidden?: (o: object) => void, placeAt?: (id: string, x: number, z: number) => void, showAt?: (id: string, x: number, z: number) => void, take?: (id: string) => void } }, perched?: number | string | boolean | null, rest?: unknown }} ErrSession */
/** @typedef {{ scene?: THREE.Scene | null, ground?: { y?: (x: number, z: number) => number } | null, area?: Parameters<typeof createMarketCues>[0]['area'], log?: object | null, progression?: object | null, reducedMotion?: boolean, tink?: ((d: number) => void) | null }} ErrandCtx */
const SAY = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'marketnote', key, label, points: 0, repeat: false });
const popcount = (/** @type {number} */ b) => { let n = 0; for (let v = b >>> 0; v; v >>>= 1) n += v & 1; return n; };
const MOUSE_SEE = 8; // she is told about the mouse within this
const SNAP_SPEED = 12; // a step faster than this is a perch snap or a respawn, not her running

// One merged, vertex-coloured mesh a prop (the life's meshes are counted: test/marketlife.test.js), no shadow, marked as a
// mission prop so the life's own budget counts leave it to test/marketerrands.test.js.
const at = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => geo.translate(x, y, z);
function prop(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ geos) {
  const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.name = name;
  m.castShadow = false;
  m.userData.errand = true;
  m.userData.noCast = true;
  return m;
}

function buildMouse() {
  const body = painted(new THREE.SphereGeometry(0.06, 8, 6).scale(0.8, 0.8, 1.4), 0x9a9aa6);
  return prop('marketMouse', [
    at(body, 0, 0.05, 0), at(painted(new THREE.SphereGeometry(0.03, 6, 5), 0x9a9aa6), 0, 0.06, -0.09),
    at(painted(new THREE.BoxGeometry(0.01, 0.01, 0.12), 0xd98a9a), 0, 0.03, 0.13),
    at(painted(new THREE.SphereGeometry(0.018, 5, 4), 0xd98a9a), -0.025, 0.1, -0.08), at(painted(new THREE.SphereGeometry(0.018, 5, 4), 0xd98a9a), 0.025, 0.1, -0.08),
  ]);
}

function buildPigeon() {
  return prop('marketErrandPigeon', [
    at(painted(new THREE.SphereGeometry(0.1, 8, 6).scale(0.8, 0.8, 1.3), 0x8d93a0), 0, 0.1, 0),
    at(painted(new THREE.SphereGeometry(0.05, 7, 5), 0x6f7584), 0, 0.2, -0.1),
    at(painted(new THREE.ConeGeometry(0.016, 0.05, 5).rotateX(-Math.PI / 2), 0xe0b060), 0, 0.2, -0.17),
    at(painted(new THREE.BoxGeometry(0.08, 0.02, 0.16), 0x707684), 0, 0.12, 0.13),
  ]);
}

// what an earlier walk's pay leaves each mission at (the shape of initial(id) in marketerrands.js, per mission)
/** @typedef {{ mouse: { n: number }, glove: { stage: number }, pigeons: { bits: number }, bell: { t: number, seen: number }, stray: { stage: number }, fiddle: { secs: number } }} ErrandStates */
/** @param {Partial<ErrandStates>} state @param {string} id */
function markDone(state, id) {
  if (id === 'mouse') state.mouse = { n: 4 };
  else if (id === 'glove') state.glove = { stage: 2 };
  else if (id === 'pigeons') state.pigeons = { bits: 7 };
  else if (id === 'stray') state.stray = { stage: 2 };
}

// the mouse and the pigeons, in tiny meshes under their own uuid stream
function makeProps() {
  return withLocalUuids('market-errands', () => {
    const mouse = buildMouse();
    const pigeons = ERRAND.TABLES.map(() => buildPigeon());
    return { mouse, pigeons };
  });
}
function placeProps(/** @type {THREE.Scene} */ scene, /** @type {ReturnType<typeof makeProps>} */ made, /** @type {number} */ bits) {
  scene.add(made.mouse);
  made.pigeons.forEach((/** @type {THREE.Object3D} */ p, /** @type {number} */ i) => {
    const tb = ERRAND.TABLES[i];
    p.position.set(tb.x, ERRAND.TABLE_Y, tb.z);
    p.rotation.y = i * 2.1;
    p.visible = !(bits & (1 << i));
    scene.add(p);
  });
}
function disposeProps(/** @type {(THREE.Mesh | null)[]} */ gone) {
  for (const g of gone) {
    if (!g) continue;
    g.removeFromParent();
    g.geometry.dispose();
    /** @type {THREE.Material} */ (g.material).dispose();
  }
}

/** @typedef {{ x: number, z: number, speed?: number, heldId?: string, release?: (id: string) => void }} ErrTwo */
// she (or cat two) lets go of a mission's carried thing; hands back her carry for what the mission does next
function dropHeld(/** @type {ErrSession | null} */ session, /** @type {ErrTwo | null} */ two, /** @type {string} */ id) {
  const c = session?.carry;
  if (c?.mouth?.held?.id === id) { c.mouth.held = null; c.mouth.grip = 0; }
  if (two?.heldId === id) two.release?.(id);
  return c;
}

// the stray's eyes (stage 0) and the fish head at his mouth (stage 1), from cat one or cat two: the step to take, or null
function strayEvent(/** @type {number} */ stage, /** @type {Pt} */ catPos, /** @type {ErrTwo | null} */ t2, /** @type {Pt} */ strayPos, /** @type {ErrSession | null} */ session) {
  const dSee = Math.min(dist(catPos, strayPos), t2 ? dist(t2, strayPos) : Infinity);
  if (stage === 0) return dSee <= ERRAND.STRAY_SEE ? { kind: 'see', d: dSee } : null;
  if (session?.carry?.mouth?.held?.id === ERRAND.FISH_HEAD_ID && dist(catPos, strayPos) <= ERRAND.STRAY_FEED_R) return { kind: 'feed', d: dist(catPos, strayPos) };
  if (t2?.heldId === ERRAND.FISH_HEAD_ID && dist(t2, strayPos) <= ERRAND.STRAY_FEED_R) return { kind: 'feed', d: dist(t2, strayPos) };
  return null;
}

// who hears the fiddler's song: cat one, or the calm cat two for them both (a drink at the fountain is the fountain's own)
function songEar(/** @type {Pt} */ catPos, /** @type {number} */ catSpeed, /** @type {ErrSession | null} */ session, /** @type {ErrTwo | null} */ t2) {
  let d = dist(catPos, musicianSpot);
  let speed = /** @type {{ kind?: string } | null | undefined} */ (session?.rest)?.kind === 'drink' ? 99 : catSpeed;
  if (t2 && dist(t2, musicianSpot) <= ERRAND.SONG_R && /** @type {number} */ (t2.speed) <= ERRAND.STILL_SPEED && !(d <= ERRAND.SONG_R && speed <= ERRAND.STILL_SPEED)) { d = dist(t2, musicianSpot); speed = /** @type {number} */ (t2.speed); } // the calm one listens for them both
  return { d, speed };
}

// createErrands(ctx) -> { update(dt, t, catPos, session), state, dispose() }
// ctx: { scene, ground, area, log, progression, reducedMotion, tink(d) (the parked bicycle's bell, d m off) }
export function createErrands(/** @type {ErrandCtx} */ ctx = {}) {
  const { scene = null, ground = null, area = null, reducedMotion = false } = ctx;
  const log = /** @type {{ count: (k: string) => number, awardOnce: (a: string, k: string, line: string) => number } | null} */ (ctx.log ?? null);
  const progression = /** @type {(Parameters<typeof noteFinish>[0] & { state?: { journal?: { mkstray?: number } }, recordSighting?: (id: string) => void }) | null} */ (ctx.progression ?? null);
  const y0 = (/** @type {number} */ x, /** @type {number} */ z) => (ground?.y ? ground.y(x, z) : 0);
  const state = Object.fromEntries(ERRAND_IDS.map((id) => [id, initial(id)]));
  const said = new Set();
  const say = (/** @type {string} */ key, /** @type {string} */ text) => { if (said.has(key)) return; said.add(key); SAY(`market-errand-say-${key}`, text); };
  let disposed = false;
  const gates = Object.fromEntries(ERRAND_IDS.map((id) => [id, jobGate(`market-${id}`)])); // one job at a time (jobgate.js)

  // a walk picked up again: what it already paid is finished
  const doneAtStart = (/** @type {string} */ id) => !!log && log.count(errandKey(id)) > 0;
  const finished = new Set(ERRAND_IDS.filter(doneAtStart));
  for (const id of finished) markDone(state, id);
  // fed on an earlier walk (his journal page has a count): he follows her from the start, and the mission is not offered again
  const journalStray = /** @type {number} */ (progression?.state?.journal?.mkstray);
  const follower = Number.isFinite(journalStray) && journalStray > 0;
  if (follower) { state.stray = { stage: 2 }; finished.add('stray'); }

  function pay(/** @type {keyof typeof ERRAND_WORDS} */ id) {
    if (finished.has(id)) return;
    finished.add(id);
    noteFinish(progression, 'market', `market-${id}`, 'market');
    const line = ERRAND_WORDS[id].done();
    const paid = log ? log.awardOnce('marketjob', errandKey(id), line) : 0;
    if (!log) SAY(`market-errand-${id}`, line);
    if (paid > 0) progression?.recordSighting?.(errandPageId(id));
  }

  const made = scene ? makeProps() : null;
  const mouse = made?.mouse ?? null;
  const mouseAct = createMouseActor(mouse, y0, state.mouse.n < 4);
  if (scene && made) placeProps(scene, made, state.pigeons.bits);
  const flock = createPigeonFlock(made?.pigeons, reducedMotion);

  // what points at the lost glove's owner and the bicycle's basket (marketcues.js): no words
  const cues = scene ? createMarketCues({ scene, area, ground, reducedMotion, tink: ctx.tink }) : null;

  // the hungry stray (marketerrandactors.js)
  const stray = createStray({ scene, ground, area, reducedMotion, follower, y0, twoHere: () => twoHere(), onFollow: () => { if (gates.stray.free()) say('stray-follows', ERRAND_WORDS.stray.follows()); } });
  const strayPos = stray.pos;

  // the bell (marketlife.js calls bellRung when she lands in the bicycle's basket)
  let bellCount = 0;
  let perchedWas = /** @type {number | string | boolean | null} */ (null);
  // her speed over the frame, for the fiddler's song
  const prev = { x: 0, z: 0, set: false, speed: 0 };

  // COUCH PLAY'S CAT TWO (src/coop/finds.js hands it in, once a frame, through second()): the same six missions, from its
  // own spot and its own mouth. Missions are the household's, so a mission done once is done (one pay, by the keys above);
  // the stray follows whichever cat is nearer; the song counts the cat that is calm beside the fiddler. Nothing is sent.
  const TWO_FRESH_S = 0.25;
  let two = /** @type {{ x: number, z: number, speed: number, heldId?: string, release?: (id: string) => void } | null} */ (null); // { x, z, speed, heldId, release(id) }
  let twoAge = 99;
  const twoHere = () => (two && twoAge <= TWO_FRESH_S ? two : null);

  function step(/** @type {keyof typeof ERRAND_WORDS} */ id, /** @type {Parameters<typeof apply>[2]} */ ev, /** @type {ErrSession | null} */ session) {
    if (!gates[id].free()) return null;
    const was = state[id];
    const r = apply(id, was, ev);
    state[id] = r.st;
    if (r.effect) react(id, r.effect, session);
    // over, or back where it began: the gate is free; any other step of it holds the gate (only catching sight of the stray does not)
    if (isDone(id, r.st) || JSON.stringify(r.st) === JSON.stringify(initial(id))) gates[id].drop();
    else if (r.st !== was && r.effect !== 'met') gates[id].take();
    return r.effect;
  }

  function react(/** @type {keyof typeof ERRAND_WORDS} */ id, /** @type {string} */ effect, /** @type {ErrSession | null} */ session) {
    if (id === 'mouse' && (effect === 'dart' || effect === 'home')) {
      mouseAct.redirect(Math.min(3, state.mouse.n), effect === 'home');
      if (effect === 'home') pay('mouse');
      else say('mouse-dart', ERRAND_WORDS.mouse.dart());
    } else if (id === 'glove') {
      if (effect === 'got') say('glove-got', ERRAND_WORDS.glove.got());
      else if (effect === 'done') {
        dropHeld(session, two, ERRAND.GLOVE_ID)?.items?.showAt?.(ERRAND.GLOVE_ID, ERRAND.GLOVE_OWNER.x + 0.5, ERRAND.GLOVE_OWNER.z - 0.9);
        pay('glove');
      }
    } else if (id === 'pigeons') {
      if (effect === 'done') pay('pigeons');
      else say(`pigeons-${state.pigeons.bits}`, ERRAND_WORDS.pigeons.flush());
    } else if (id === 'bell') {
      const n = bellCount;
      if (effect === 'ring') say(`bell-ring-${n}`, ERRAND_WORDS.bell.ring());
      else if (effect === 'land') say(`bell-land-${n}-${state.bell.seen}`, ERRAND_WORDS.bell.land(popcount(state.bell.seen)));
      else if (effect === 'late') say(`bell-late-${n}`, ERRAND_WORDS.bell.late());
      else if (effect === 'done') pay('bell');
    } else if (id === 'stray') {
      if (effect === 'met') {
        say('stray-met', ERRAND_WORDS.stray.met());
        stray.fishHead(session)?.placeAt?.(ERRAND.FISH_HEAD_ID, ERRAND.FISH_HEAD_SPOT.x, ERRAND.FISH_HEAD_SPOT.z);
      } else if (effect === 'done') {
        dropHeld(session, two, ERRAND.FISH_HEAD_ID)?.items?.take?.(ERRAND.FISH_HEAD_ID);
        stray.eat();
        pay('stray');
      }
    } else if (id === 'fiddle') {
      if (effect === 'start') say(`fiddle-start-${fiddleStarts}`, ERRAND_WORDS.fiddle.start());
      else if (effect === 'broke') { fiddleStarts++; say(`fiddle-broke-${fiddleStarts}`, ERRAND_WORDS.fiddle.broke()); }
      else if (effect === 'done') pay('fiddle');
    }
  }
  let fiddleStarts = 0;

  // a cat at `pos` near the mouse: she is told of it, and it bolts
  function mouseNear(/** @type {Pt} */ pos, /** @type {ErrSession | null} */ session) {
    if (state.mouse.n >= 4) return;
    const d = dist(pos, mouseAct.here());
    if (state.mouse.n === 0 && d <= MOUSE_SEE && gates.mouse.free()) say('mouse-sight', ERRAND_WORDS.mouse.sight());
    if (mouseAct.ready() && d <= ERRAND.MOUSE_FLEE) step('mouse', { kind: 'near', d }, session);
  }
  const flushPigeons = (/** @type {Pt} */ pos, /** @type {ErrSession | null} */ session) => flock.flushAll(pos, () => state.pigeons.bits, () => gates.pigeons.free(), (i) => step('pigeons', { kind: 'flush', table: i }, session));

  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Pt} */ catPos, session = /** @type {ErrSession | null} */ (null)) {
    if (disposed || !catPos) return;
    const step_ = dt > 0 ? dt : 0;
    for (const id of ERRAND_IDS) gates[id].see(session);
    twoAge += step_;
    later(step_, t, catPos, session);
    cues?.update(step_, catPos, session, !isDone('glove', state.glove) && gates.glove.free(), !isDone('bell', state.bell) && state.bell.t < 0 && gates.bell.free()); // (nothing points at an errand while another job holds the gate)
    // ---- the mouse
    mouseNear(catPos, session);
    mouseAct.tick(step_);
    // ---- the lost glove
    if (!isDone('glove', state.glove)) {
      const heldOne = session?.carry?.mouth?.held?.id === ERRAND.GLOVE_ID;
      const held = heldOne || twoHere()?.heldId === ERRAND.GLOVE_ID;
      if (held !== (state.glove.stage === 1)) step('glove', { kind: 'held', held }, session);
      if (heldOne && dist(catPos, ERRAND.GLOVE_OWNER) <= ERRAND.GLOVE_R) step('glove', { kind: 'give', d: dist(catPos, ERRAND.GLOVE_OWNER) }, session);
    }
    // ---- the pigeons on the tables
    if (state.pigeons.bits !== 7) flushPigeons(catPos, session);
    flock.fly(step_);
  }

  function later(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Pt} */ catPos, /** @type {ErrSession | null} */ session) {
    // her speed, for the song (a perch snap or a respawn does not count)
    if (prev.set && dt > 0) { const v = dist(catPos, prev) / dt; if (v <= SNAP_SPEED) prev.speed = v; }
    prev.x = catPos.x; prev.z = catPos.z; prev.set = true;
    // ---- the bell's awning run
    if (state.bell.t >= 0) step('bell', { kind: 'tick', dt }, session);
    const perched = session?.perched ?? null;
    if (perched !== perchedWas) {
      perchedWas = perched;
      const i = awningAt(perched);
      if (i >= 0) step('bell', { kind: 'land', roof: i }, session);
    }
    // ---- the hungry stray
    if (!finished.has('stray') && state.stray.stage < 2) {
      const ev = strayEvent(state.stray.stage, catPos, twoHere(), strayPos, session);
      if (ev) step('stray', ev, session);
    }
    stray.step(dt, t, catPos);
    // ---- the fiddler's song
    if (!isDone('fiddle', state.fiddle) && !finished.has('fiddle')) {
      const { d, speed } = songEar(catPos, prev.speed, session, twoHere());
      if (d <= ERRAND.SONG_R || state.fiddle.secs > 0) step('fiddle', { kind: 'listen', dt, d, speed }, session); // (a drink at the fountain, 2 m off, is the fountain's own, as for the finds)
    }
  }

  // Cat two, once a frame (couch play): `p` is { x, z, speed, heldId, release(id), session }, or null when it has gone.
  // What needs no one's mouth (the mouse, the pigeons, the song's ear and the stray's eyes) is read from its spot here and in
  // update(); what needs a held thing (the glove, the fish head) is given here, by the same steps cat one's frame takes.
  function second(/** @type {{ x: number, z: number, speed?: number, heldId?: string, release?: (id: string) => void } | null} */ p, session = /** @type {ErrSession | null} */ (null)) {
    if (disposed) return;
    if (!p) { two = null; twoAge = 99; return; }
    two = /** @type {typeof two} */ (p);
    twoAge = 0;
    const pos = { x: p.x, z: p.z };
    mouseNear(pos, session);
    if (!isDone('glove', state.glove) && p.heldId === ERRAND.GLOVE_ID) {
      if (state.glove.stage !== 1) step('glove', { kind: 'held', held: true }, session);
      if (dist(pos, ERRAND.GLOVE_OWNER) <= ERRAND.GLOVE_R) step('glove', { kind: 'give', d: dist(pos, ERRAND.GLOVE_OWNER) }, session);
    }
    if (state.pigeons.bits !== 7) flushPigeons(pos, session);
  }

  return {
    get state() { return state; },
    open: () => ERRAND_IDS.filter((id) => !finished.has(id)), // the missions still to do
    second,
    bellRung() {
      if (disposed || isDone('bell', state.bell)) return;
      bellCount++;
      step('bell', { kind: 'ring' }, null);
    },
    update,
    dispose() {
      if (disposed) return;
      disposed = true;
      cues?.dispose();
      stray.dispose();
      disposeProps([mouse, ...(made?.pigeons ?? [])]);
    },
  };
}
