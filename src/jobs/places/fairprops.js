// =============================================================================
// PLACE JOBS, THE FAIRGROUND: THE FORTUNE TELLER'S BALL AND THE MUSIC BOX'S TUNE (lazy jobs chunk only). registerFairProps() is called once, from fair.js.
// The fortune teller (the people kit's figure; the world's ball hides while she waits), the ball that rolls away (the shared crystalBall without its stand), the four
// colour posts round the merry-go-round, and the step effects and finishes. No text anywhere.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createPersonActor } from '../actors.js';
import { buildRings } from '../fx.js';
import { crystalBall, colourPosts } from '../props.js';
import { phrase, THREE } from '../tools.js';
import { STAND, TELLER, MIDWAY_LOOK, DROP, BOX, HEAR_RUN, POSTS, POST_COLOURS, TUNE_ORDER } from './fairdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const dist = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- the ball without its stand -----------------------------------------------------------------------------------------------
// The shared crystal ball with the stand taken off, its middle at the returned group's origin.
export function looseBall(scale = 1) {
  const whole = crystalBall();
  const stand = /** @type {import('three').Mesh} */ (whole.children[0]);
  whole.remove(stand);
  stand.geometry.dispose();
  /** @type {import('three').Material} */ (stand.material).dispose();
  whole.position.y = -0.27 * scale; // the ball sits 0.27 over the prop's origin
  whole.scale.setScalar(scale);
  const g = new THREE.Group();
  g.name = 'job-loose-ball';
  g.userData.noMerge = true;
  g.userData.dispose = () => { g.parent?.remove(g); whole.userData.dispose(); };
  g.add(whole);
  return g;
}

// ---- the fortune teller ----------------------------------------------------------------------------------------------------------
const TELLER_DRESS = {
  sex: 'f', height: 1.75, hairStyle: 'long', hairColor: 'dark',
  top: { kind: 'coat', color: 0x7a3fb0 }, bottom: { kind: 'skirt', color: 0x2a2350 },
  hat: { kind: 'bobble', color: 0x8a4a9a },
};
// The world's crystal ball hides while she is in a job, so the stand is empty; the face the fair shows in it is moved to a layer no camera draws (the fair's own show would turn `visible` on again).
function makeTeller(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const base = createPersonActor(actorCtx, { kind: 'adult', at: opts.at, yaw: opts.yaw ?? 0, dress: TELLER_DRESS });
  const scene = actorCtx?.scene ?? null;
  base.group.name = 'fair-teller-actor';
  /** @type {import('three').Object3D | null} */ let ball = null;
  let ballWas = true;
  /** @type {import('three').Object3D | null} */ let face = null;
  let t = 0, mode = opts.mode ?? 'peer', turn = 0, wave = 0, reveal = 0;
  const hide = () => {
    if (!ball) { ball = scene?.getObjectByName?.('crystalBall') ?? null; if (ball) { ballWas = ball.visible; ball.visible = false; } }
    if (!face) { face = scene?.getObjectByName?.('fair-crystal-face') ?? null; face?.layers.set(31); }
  };
  const show = () => {
    if (ball) ball.visible = ballWas;
    face?.layers.set(0);
    ball = null; face = null;
  };
  hide();
  const actor = {
    ...base,
    group: base.group,
    showBall: show,
    act(/** @type {string} */ a) {
      if (a === 'look') { mode = 'peer'; turn = 0; reveal = 0; }
      else if (a === 'show' || a === 'call') { mode = 'wait'; wave = 0; }
      else if (a === 'reveal') { reveal = 1; base.call(); }
      else base.act(a);
    },
    lookAt(/** @type {JobPoint} */ p) {
      if (mode === 'peer') base.lookAt(p);
    },
    call() { mode = 'wait'; wave = 0; },
    update(/** @type {number} */ dt) {
      t += dt;
      reveal = Math.max(0, reveal - dt);
      base.update(dt);
      if (!ball || !face) hide();
      if (mode === 'peer') { // at the empty stand, then down the midway, and again
        turn -= dt;
        if (turn <= 0) {
          turn = 2.2;
          const p = Math.floor(t / 2.2) % 2 ? { x: MIDWAY_LOOK.x, y: 0.4, z: MIDWAY_LOOK.z } : { x: STAND.x, y: STAND.y, z: STAND.z };
          base.faceTo(p); base.lookAt(p);
        }
      } else if (mode === 'wait') { // facing her, waving both for her to come
        wave -= dt;
        if (wave <= 0) { wave = 2.6; base.faceTo(DROP); base.call(); }
      }
    },
    dispose() { base.dispose(); show(); },
  };
  return actor;
}

// ---- the rolling ball ------------------------------------------------------------------------------------------------------------
const BALL_R = 0.3;
function makeBall(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({}), /** @type {JobKit} */ k) {
  const ball = looseBall(2);
  const group = new THREE.Group();
  group.name = 'fair-rolling-ball';
  group.userData.noMerge = true;
  group.add(ball);
  const at = opts.at ?? { x: 0, z: 0 };
  const groundAt = (/** @type {number} */ x, /** @type {number} */ z) => actorCtx?.groundY?.(x, z) ?? 0;
  group.position.set(at.x, groundAt(at.x, at.z), at.z);
  ball.position.y = BALL_R;
  actorCtx?.scene?.add(group);
  let bounce = 0, since = 0, last = { x: at.x, z: at.z };
  const reduced = !!actorCtx?.reducedMotion;
  return {
    group, voice: 'chime',
    walkTo(/** @type {WalkTarget} */ p) { group.position.x = p.x; group.position.z = p.z; },
    lookAt() {}, faceTo() {}, sit() {}, call() {}, act() {},
    update(/** @type {number} */ dt) {
      const d = Math.hypot(group.position.x - last.x, group.position.z - last.z);
      last = { x: group.position.x, z: group.position.z };
      group.position.y = groundAt(group.position.x, group.position.z);
      if (d > 1e-4) { // rolling: it turns and bounces, with a small chime each bounce
        ball.rotation.x += d / BALL_R;
        bounce += d;
        since += dt;
        ball.position.y = BALL_R + (reduced ? 0 : Math.abs(Math.sin(bounce * 2.4)) * 0.28);
        if (since > 0.65) { since = 0; k?.cues?.play('chime', group.position, { loop: false, volume: 0.5 }); }
      } else ball.position.y = BALL_R;
    },
    dispose() { ball.userData.dispose(); group.parent?.remove(group); },
  };
}

// The carry step: the ball she caught is the thing to carry, lying where she caught it. The step's itemAt is this walk's own copy (the recipe's resolve), so the item,
// the help ladder and the sparkle all point at the same spot. The item mesh is the ball itself, named a crystal ball.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; }} BallItemState */
/** @type {import('../../types/jobs.js').StepFx<BallItemState>} */
const ballItem = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const ball = k.cast?.actors?.get('ball') ?? null;
    const at = ball?.group?.position;
    if (at && Number.isFinite(at.x)) { step.itemAt.x = at.x; step.itemAt.z = at.z; }
    if (ball?.group) ball.group.visible = false;
    const items = k.session.carry?.items;
    if (items?.addHidden && !items.list?.some((it) => it.id === step.item)) {
      const mesh = looseBall(1.4);
      const made = items.addHidden({ id: /** @type {string} */ (step.item), kind: step.itemKind, x: step.itemAt.x, z: step.itemAt.z, label: phrase('fair.job.fortune.item'), mesh });
      if (made && made.mesh !== mesh) mesh.userData.dispose();
    }
    k.sparkle.show('ball-here', { x: step.itemAt.x, y: 0.3, z: step.itemAt.z });
    return { k, step };
  },
  update(f) { if (f.k.session.carry?.mouth?.held?.id === f.step.item) f.k.sparkle.hide('ball-here'); },
  exit(f) { f.k.sparkle.hide('ball-here'); },
};

// A glint that stays on the rolling ball.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; at: { x: number; z: number; } | null; }} BallGlintState */
/** @type {import('../../types/jobs.js').StepFx<BallGlintState>} */
const ballGlint = {
  enter(/** @type {JobKit} */ k) { return { k, at: /** @type {{ x: number, z: number } | null} */ (null) }; },
  update(f) { // moved only when the ball has rolled a metre: showing it again starts the twinkle over
    const p = f.k.cast?.actors?.get('ball')?.group?.position;
    if (!p || (f.at && dist(f.at, p) < 1)) return;
    f.at = { x: p.x, z: p.z };
    f.k.sparkle.show('ball-glint', { x: p.x, y: 0.3, z: p.z });
  },
  exit(f) { f.k.sparkle.hide('ball-glint'); },
};

// A pale ring now and then round the empty stand (and, on the way back, bigger: put it here).
/** @typedef {{ k: import('../../types/jobs.js').JobKit; rings: { emit(): void; update(dt: number): void; dispose(): void; }; }} StandRingState */
/** @type {import('../../types/jobs.js').StepFx<StandRingState>} */
const standRing = {
  enter(/** @type {JobKit} */ k) {
    const rings = buildRings(k.scene, () => ({ x: STAND.x, y: STAND.y, z: STAND.z }), { reduced: k.reduced, lift: 0 });
    k.sparkle.show('stand', { x: STAND.x, y: STAND.y, z: STAND.z });
    return { k, rings };
  },
  update(f, /** @type {number} */ dt) { f.rings.update(dt); },
  exit(f) { f.rings.dispose(); f.k.sparkle.hide('stand'); },
};

// ---- the colour posts ------------------------------------------------------------------------------------------------------------
function makePost(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const { group, light } = colourPosts([POST_COLOURS[/** @type {number} */ (opts.index)]]);
  group.scale.setScalar(1.4);
  group.position.set(opts.at.x, actorCtx?.groundY?.(opts.at.x, opts.at.z) ?? 0, opts.at.z);
  actorCtx?.scene?.add(group);
  return {
    group, voice: 'chime',
    light: (/** @type {boolean} */ on) => light(0, on),
    walkTo() {}, lookAt() {}, faceTo() {}, sit() {}, call() {}, act() {}, update() {},
    dispose() { group.userData.dispose(); },
  };
}
const postsOf = (/** @type {JobKit} */ k) => POSTS.map((_, i) => /** @type {import('../../types/jobs.js').PlacedActor | null} */ (k.cast?.actors?.get(`post${i}`) ?? null));
const lightOnly = (/** @type {({ light(on: boolean): void } | null)[]} */ posts, /** @type {{ has(i: number): boolean }} */ set) => posts.forEach((p, i) => p?.light(set.has(i)));

// While the order is shown, the post whose turn it is lights; her right touches stay lit; a wrong one darkens them all. (kindslive.js's repeat keeps its state on h.r.)
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; posts: (import('../../types/jobs.js').PlacedActor | null)[]; }} LampsState */
/** @type {import('../../types/jobs.js').StepFx<LampsState>} */
const lamps = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, h, posts: postsOf(k) }; },
  update(f) {
    const r = f.h.r;
    if (!r) return;
    const order = f.h.step.order;
    const on = new Set();
    if (r.phase === 'show') { if (r.j < order.length && r.lit !== r.j) on.add(order[r.j]); }
    else if (r.phase === 'play') for (let i = 0; i < r.at; i++) on.add(order[i]);
    lightOnly(f.posts, on);
  },
  exit(f) { lightOnly(f.posts, new Set()); },
};

// The music box that has lost its tune: every few seconds it plays three broken notes and wobbles. The world's own box (name 'musicBox') is tilted and put back.
const wobbler = (/** @type {JobKit} */ k) => {
  const box = k.scene?.getObjectByName?.('musicBox') ?? null;
  const was = box ? box.rotation.z : 0;
  let t = 0, left = 0, notes = 0;
  /** @type {[number, string][]} */
  const NOTES = [[0, 'chime'], [0.4, 'chime'], [0.9, 'rattle']];
  return {
    stutter() { if (left <= 0) { left = 1.4; notes = 0; t = 0; } },
    update(/** @type {number} */ dt) {
      if (left <= 0) { if (box) box.rotation.z = was; return; }
      left -= dt; t += dt;
      while (notes < NOTES.length && t >= NOTES[notes][0]) { k.cues?.play(NOTES[notes][1], BOX, { loop: false, volume: 0.7 }); notes++; }
      if (box) box.rotation.z = was + (k.reduced ? 0.04 : Math.sin(t * 22) * 0.06);
    },
    dispose() { if (box) box.rotation.z = was; },
  };
};
/** @typedef {{ w: { stutter(): void; update(dt: number): void; dispose(): void; }; t: number; }} BrokenTuneState */
/** @type {import('../../types/jobs.js').StepFx<BrokenTuneState>} */
const brokenTune = {
  enter(/** @type {JobKit} */ k) { const w = wobbler(k); w.stutter(); return { w, t: 0 }; },
  update(f, /** @type {number} */ dt) { f.t += dt; if (f.t > 3.2) { f.t = 0; f.w.stutter(); } f.w.update(dt); },
  exit(f) { f.w.dispose(); },
};

// The shy box: while she creeps or walks it waits; running within HEAR_RUN of it, it stutters and the step puts her back (nothing lost). The step's own watcher slot is
// used (kindslive.js asks `watcherLive.update(dt, cat)` each frame and `watcher.reset()` on a retry), with ears instead of eyes: no cone is drawn.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; }} ShyBoxState */
/** @type {import('../../types/jobs.js').StepFx<ShyBoxState>} */
const shyBox = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const w = wobbler(k);
    h.watcher = /** @type {import('../../types/jobs.js').StepHandle['watcher']} */ (/** @type {unknown} */ ({ reset() {} }));
    h.watcherLive = /** @type {StepHandle['watcherLive']} */ (/** @type {unknown} */ ({
      update: (/** @type {number} */ dt, /** @type {import('../../types/jobs.js').MoverCat} */ cat) => { const seen = !!cat.running && dist(cat, BOX) < HEAR_RUN; if (seen) w.stutter(); w.update(dt); return { seen }; },
      spotted: () => w.stutter(),
      dispose: () => w.dispose(),
    }));
    k.sparkle.show('box-glow', { x: BOX.x, y: 1.4, z: BOX.z });
    return { k };
  },
  update() {},
  exit(f) { f.k.sparkle.hide('box-glow'); },
};

// ---- the finishes ------------------------------------------------------------------------------------------------------------------
// The ball is back on the stand (the world's own shows again) and the teller waves; a chime.
function fortuneEnding(/** @type {EndingCtx} */ ctx) {
  const { session, cues } = ctx;
  const teller = ctx.cast?.adopt?.('teller') ?? makeTeller(ctx.actorCtx, { at: TELLER });
  session.carry?.items?.take?.('fair-ball');
  teller.showBall();
  teller.call();
  cues?.play('chime', STAND, { loop: false });
  let t = 0, again = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      teller.update(dt);
      teller.showBall(); // (its own update hides the ball while it waits)
      if (t > 1 && !again) { again = true; cues?.play('call', TELLER, { loop: false, volume: 0.6 }); }
      return t >= 2.5;
    },
    stay: stayWith(ctx, { at: TELLER, actors: [teller], tick: () => teller.showBall(), lift: 1.7, dist: 3.4, height: 1.6 }),
    dispose() { teller.dispose(); },
  };
}

// The tune is back: the posts play the order again, one after another, then all shine together.
function tuneEnding(/** @type {EndingCtx} */ ctx) {
  const { cues, reduced } = ctx;
  const posts = POSTS.map((p, i) => ctx.cast?.adopt?.(`post${i}`) ?? makePost(ctx.actorCtx, { at: p, index: i }));
  let t = 0, n = 0;
  const all = new Set(posts.map((_, i) => i));
  if (reduced) lightOnly(posts, all);
  return {
    // the mended tune plays on round the posts now and then
    stay: stayWith(ctx, { at: POSTS[TUNE_ORDER[0]], tick: (_, s) => { const k = Math.floor((s % 9) / 0.4); lightOnly(posts, !reduced && k < TUNE_ORDER.length ? new Set([TUNE_ORDER[k]]) : all); }, voice: 'chime', every: 9, lift: 2, dist: 6, height: 2.4 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (n < TUNE_ORDER.length && t >= n * 0.4) { cues?.play('chime', POSTS[TUNE_ORDER[n]], { loop: false }); if (!reduced) lightOnly(posts, new Set([TUNE_ORDER[n]])); n++; }
      if (t > TUNE_ORDER.length * 0.4 + 0.2) lightOnly(posts, all);
      return t >= 2.5;
    },
    dispose() { for (const p of posts) p.dispose(); },
  };
}

let registered = false;
export function registerFairProps() {
  if (registered) return;
  registered = true;
  registerActor('fair-teller', makeTeller);
  registerActor('fair-ball', makeBall);
  registerActor('fair-post', makePost);
  registerStepFx('fair-ball-item', ballItem);
  registerStepFx('fair-stand-ring', standRing);
  registerStepFx('fair-ball-glint', ballGlint);
  registerStepFx('fair-lamps', lamps);
  registerStepFx('fair-broken-tune', brokenTune);
  registerStepFx('fair-shy-box', shyBox);
  registerEnding('fair-ball-home', fortuneEnding);
  registerEnding('fair-tune-home', tuneEnding);
}
