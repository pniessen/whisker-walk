// =============================================================================
// PLACE JOBS, THE GORGE: STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerGorgeActs() is called once, from gorge.js.
// No new static geometry in the Gorge: the echo job's three cats are plain cat actors in CliffClan's coats (the job's cast), and the camp's own seated cats are left exactly as
// they are. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerStepFx, registerActor, atGround, REPEAT } from '../kindslive.js';
import { keepClear, buildPool } from '../fx.js';
import { twinkle } from '../../cuemarks.js';
import { registerEnding } from '../shared.js';
import { cuddle } from '../cuddle.js';
import { stayWith } from '../stay.js';
import { COATS, GUIDE_HOME, HOME, CAVES, mouthStand, caveStretch, CRYSTALS, GOLD_STONE, TOY_END, PAW_AT } from './gorgedata.js';
import { makeCrystal, makeToy, plumpItem, buildPaw } from './gorgeprops.js';
import { createCatActor } from '../actors.js';
/** @typedef {import('../../types/jobs.js').JobSession} JobSession */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// The climb race (five rings up the legs, its start pad by the spawn) is quiet on a job walk: its rings are drawn and its pad prompt offered only when no step runs. Hidden and silent
// for each step and for the finish scene, and always put back as it was (the step ends, the job is disposed early or crashes, the ending is over). An already hidden race stays hidden.
const held = new WeakMap(); // race -> { n, was, prompt }: counted, so two overlapping hushes (a step's and the finish scene's) put it back once, as it was
const hushRace = (/** @type {import('../../types/jobs.js').JobSession['race']} */ race) => {
  if (!race) return null;
  const h = held.get(race);
  if (h) h.n++;
  else {
    held.set(race, { n: 1, was: race.group ? race.group.visible : null, prompt: race.promptAt });
    if (race.group) race.group.visible = false;
    race.promptAt = () => null;
  }
  return race;
};
const unhush = (/** @type {import('../../types/jobs.js').JobSession['race']} */ race) => {
  const h = race && held.get(race);
  if (!h || --h.n > 0) return;
  held.delete(race);
  if (race.group && h.was !== null) race.group.visible = h.was;
  race.promptAt = h.prompt;
};
const hush = { enter: (/** @type {JobKit} */ k) => hushRace(k.session?.race), exit: unhush };

// A cast cat out of the picture for a step (the budget is two cats in view at once; the guide is far from the ledge cat and the young cat is in her cave): hidden, then put back.
const away = (/** @type {string} */ who) => ({
  enter(/** @type {JobKit} */ k) { const g = k.cast?.actors?.get(who)?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(/** @type {{ g: import('three').Object3D | undefined, was: boolean | null }} */ f) { if (f.g && f.was !== null) f.g.visible = f.was; },
});

// The toy job's step 4: the bobbing toy goes out of the picture, and the thing to pick up becomes the same big toy she has followed, so it shows in the water and,
// afterwards, in her mouth. (The item is made after the effects start, so it is looked for each frame.)
const toyAway = away('toy');
const toyInHand = {
  enter: (/** @type {JobKit} */ k) => ({ k, ...toyAway.enter(k) }),
  update(/** @type {{ k: JobKit, g: import('three').Object3D | undefined, was: boolean | null }} */ { k }) { const mesh = k.session?.carry?.items?.list?.find((it) => it.id === 'gorge-toy')?.mesh; if (mesh) plumpItem(mesh); },
  exit: toyAway.exit,
};

// ---- step 2: the cave the mew comes from ------------------------------------------------------------------------------------------------------------------
// The guide trots off from the cat toward the caves (calling first, and looking back once), and is moved to that cave's mouth, looking in, only while she is out of the cat's view:
// farther than SEEN_M from the cat, or well off to the side or behind the camera (VIEW_DEG from where it looks). Never inside the frame. If the cat reaches the cave before she has been
// moved, the move is skipped (she walks on to it). A dust flicker (two of the job's own sparkle points, on and off, no pillar) stirs at the mouth, the mew from inside rings out louder
// than the ladder's own base (the ladder's rungs still scale it), and any other cat is eased out of the corridor between the bank and the mouth, so the only cat to follow is hers.
const caveOf = (/** @type {JobStep} */ step) => CAVES.find((c) => c.mouth.x === step.handoff.at.x && c.mouth.z === step.handoff.at.z) ?? null;
const ECHO_LOUD = 1.8;
export const SEEN_M = 25, VIEW_DEG = 60, CLOSE_M = 8, LOOK_AT_S = 1.6, LOOK_FOR_S = 1.2;
let _dir = /** @type {import('three').Vector3 | null} */ (null); // borrowed from the camera on first use: getWorldDirection writes into a Vector3, never a plain object
// is (p) out of her view: far off from the cat, or more than VIEW_DEG from where the camera looks, as seen from the camera (it stands behind the cat) (no camera: distance only)
export function outOfView(/** @type {import('three').Camera | null | undefined} */ camera, /** @type {JobPoint} */ cat, /** @type {JobPoint} */ p) {
  if (Math.hypot(p.x - cat.x, p.z - cat.z) >= SEEN_M) return true;
  if (!camera?.getWorldDirection) return false;
  const eye = camera.position;
  const dir = (_dir ??= eye.clone());
  camera.getWorldDirection(dir);
  const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz), fl = Math.hypot(dir.x, dir.z);
  if (fl < 1e-6 || d < 1e-6) return false;
  const cos = (dir.x * dx + dir.z * dz) / (fl * d);
  return Math.acos(Math.max(-1, Math.min(1, cos))) * (180 / Math.PI) >= VIEW_DEG;
}
/** @typedef {{ k: import('../../types/jobs.js').JobKit; c:  (typeof CAVES)[number]; stand: Readonly<{ x: number; z: number; }>; guide: import('../../types/jobs.js').PlacedActor | undefined; spots: { x: number; z: number; }[]; t: number; on: boolean; reduced: boolean; moved: boolean; looked: boolean; lookUntil?: number; } | null} MouthState */
/** @type {import('../../types/jobs.js').StepFx<MouthState>} */
const mouth = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const c = caveOf(step);
    if (!c) return null;
    const stand = mouthStand(c), guide = k.cast?.actors?.get('guide');
    guide?.walkTo?.(stand, 3); // she calls (the hand-off), then trots off toward the caves
    const cue = h?.beacon?.cueHandle;
    if (cue && !cue.loudened) {
      const wrapped = { ...cue, loudened: true, setLoud: (/** @type {number} */ v) => cue.setLoud?.(v * ECHO_LOUD) };
      /** @type {NonNullable<typeof h.beacon>} */ (h.beacon).cueHandle = wrapped;
      cue.setLoud?.(ECHO_LOUD);
    }
    const spots = [{ x: c.mouth.x - 0.6, z: c.mouth.z + 0.5 }, { x: c.mouth.x + 0.5, z: c.mouth.z - 0.6 }];
    return { k, c, stand, guide, spots, t: 0, on: false, reduced: !!k.reduced, moved: false, looked: false };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    if (!f) return;
    f.t += dt;
    const g = f.guide;
    if (!f.moved && g?.group && cat) {
      const p = g.group.position;
      if (!f.looked && f.t >= LOOK_AT_S) { f.looked = true; g.lookAt?.(cat); f.lookUntil = f.t + LOOK_FOR_S; } // one look back
      if (f.lookUntil !== undefined && f.t >= f.lookUntil) { g.lookAt?.(null); f.lookUntil = undefined; }
      if (Math.hypot(f.stand.x - cat.x, f.stand.z - cat.z) < CLOSE_M) f.moved = true; // the cat is at the cave: no move, she walks on to it
      else if (f.t > 0.3 && outOfView(f.k.camera, cat, p)) {
        f.moved = true;
        g.lookAt?.(null);
        p.set(f.stand.x, gy(f.k, f.stand.x, f.stand.z), f.stand.z);
        g.walkTo?.(f.stand, 1);
        g.faceTo?.(f.c.mouth);
        g.group.rotation.y = Math.atan2(f.c.mouth.x - f.stand.x, f.c.mouth.z - f.stand.z) + Math.PI;
      }
    }
    const on = f.reduced ? true : f.t % 1.4 < 0.7; // a flicker, on for a beat and off for a beat
    if (on === f.on && f.t > dt) return;
    f.on = on;
    f.spots.forEach((/** @type {JobPoint} */ p, /** @type {number} */ n) => { if (on) f.k.sparkle.show(`dust${n}`, atGround(f.k, p, 0.3)); else f.k.sparkle.hide?.(`dust${n}`); });
  },
  exit(f) { if (f) { f.guide?.lookAt?.(null); f.spots.forEach((_, /** @type {number} */ n) => f.k.sparkle.hide?.(`dust${n}`)); } },
};
export const MOUTH_FX = mouth; // (the test drives it directly)
/** @typedef {{ update(dt: number): void; exit(): void; } | null} CaveClearState */
/** @type {import('../../types/jobs.js').StepFx<CaveClearState>} */
const caveClear = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) { const c = caveOf(step); if (!c) return null; const f = keepClear(k, caveStretch(c), { radius: 14, speed: 5 }); f.update(2); return f; },
  update(f, /** @type {number} */ dt) { f?.update(dt); },
  exit(f) { f?.exit(); },
};

// ---- the finish scene -------------------------------------------------------------------------------------------------------------------
// The young cat trots up to the clan cat on the Wide Ledge, who touches noses with her and sits beside her; both look at the cat. Reduced motion: they are just there, side by side.
const make = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {string} */ who, /** @type {PlaceOpts} */ opts) => ctx.cast?.adopt?.(who) ?? createCatActor(ctx.actorCtx, { breed: 'tabby', yaw: 0, ...opts });
function homeEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session } = ctx;
  const cat = session.cat.position;
  let race = hushRace(session.race);
  const mother = make(ctx, 'home', { coat: COATS.home, scale: 1.1, at: GUIDE_HOME });
  const young = make(ctx, 'young', { coat: COATS.young, scale: 1.1, at: { x: HOME.x, z: HOME.z } });
  const w = mother.group.position, a = young.group.position;
  const side = { x: w.x - 0.9, z: w.z + 0.2 }; // where she stops, by the clan cat's shoulder
  mother.act('stand'); mother.faceTo(a); mother.lookAt({ x: a.x, y: a.y + 0.4, z: a.z });
  if (reduced) { young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.faceTo(cat); young.sit(); mother.faceTo(cat); mother.sit(); } else { if (dist2(a, side) > 5) young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.walkTo(side, 2.2); } // (a partner's last step: she may be far off)
  let t = 0, met = false, cuddling = /** @type {((dt: number) => void) | null} */ (null);
  // she trots up, they touch noses, then the clan cat washes her, nuzzles her and curls round her, and there they stay (cuddle.js)
  const settle = () => { unhush(race); race = null; };
  const stay = stayWith(ctx, { at: side, actors: [mother, young], cheer: () => {}, every: 4, lift: 0.6, seconds: 6, settle, tick: (dt) => tick(dt) });
  const tick = (/** @type {number} */ dt) => {
    if (!met && (reduced || dist2(a, side) < 0.15)) {
      met = true; young.sit();
      cuddling = cuddle(mother.group, young.group, { at: { x: side.x, y: a.y, z: side.z }, view: stay.view, reduced, purr: () => stay.purr() });
      ctx.cues?.play('mew', side, { loop: false, volume: 0.6 });
    }
    cuddling?.(dt);
  };
  return {
    stay,
    update(/** @type {number} */ dt) { t += dt; mother.update(dt); young.update(dt); tick(dt); return t >= 2.6; },
    dispose() { settle(); mother.dispose?.(); young.dispose?.(); },
  };
}

// ---- the glitter job ------------------------------------------------------------------------------------------------------------------------------
const crystalsOf = (/** @type {JobKit} */ k) => CRYSTALS.map((_, i) => k.cast?.actors?.get(`c${i}`) ?? null);
// Step 1: crystals wake when she arrives at the cave mouth: they glow softly and chime once
/** @typedef {{ k: import('../../types/jobs.js').JobKit; done: boolean; }} CrystalsAwakeState */
/** @type {import('../../types/jobs.js').StepFx<CrystalsAwakeState>} */
const crystalsAwake = {
  enter(/** @type {JobKit} */ k) {
    crystalsOf(k).forEach((c) => c?.light(true));
    k.cues.play('chime', CRYSTALS[0], { loop: false, volume: 0.6 });
    return { k, done: true };
  },
};
// While the repeat step runs, the crystal the pattern is showing (or the one just touched in the right order) is lit; a wrong touch darkens them all, then the order plays again.
export const litNow = (/** @type {import('../../types/jobs.js').StepHandle['r']} */ r, /** @type {readonly number[]} */ order) => {
  if (!r) return -1;
  if (r.phase === 'show') return r.j < order.length && r.t < REPEAT.LIT ? order[r.j] : -1;
  return r.phase === 'play' && r.pressLit > 0 ? r.latch : -1;
};
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; lit: number; }} ChimesState */
/** @type {import('../../types/jobs.js').StepFx<ChimesState>} */
const chimes = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, step, h, lit: -1 }; },
  update(f) {
    const lit = litNow(f.h.r, f.step.order);
    if (lit === f.lit) return;
    f.lit = lit;
    crystalsOf(f.k).forEach((c, i) => c?.light(i === lit));
    const v = lit >= 0 ? CRYSTALS[lit].voice : null;
    if (v) f.k.cues.play(v, CRYSTALS[lit], { loop: false, volume: 0.7 }); // each crystal its own sound
  },
  exit(f) { crystalsOf(f.k).forEach((c) => c?.light(false)); },
};
// After the tune is copied the three stay lit.
const allLit = {
  enter(/** @type {JobKit} */ k) { crystalsOf(k).forEach((c) => c?.light(true)); return k; },
  exit(/** @type {JobKit} */ k) { crystalsOf(k).forEach((c) => c?.light(false)); },
};
// Step 3: goal mark on the gold-flecked stone
/** @typedef {{ k: import('../../types/jobs.js').JobKit; mark: ReturnType<typeof twinkle> | null; }} GoldMarkState */
/** @type {import('../../types/jobs.js').StepFx<GoldMarkState>} */
const goldMark = {
  enter(/** @type {JobKit} */ k) {
    let mark = /** @type {ReturnType<typeof twinkle> | null} */ (null);
    if (k.cue) {
      mark = twinkle(GOLD_STONE, { size: 0.4, job: true, tag: { cls: 2 } });
      k.scene.add(mark.obj);
    }
    return { k, mark };
  },
  exit(f) { f.mark?.dispose(); },
};
// The finish: the whole cave glows warm gold and the chimes play a short tune.
function glowEnding(/** @type {EndingCtx} */ ctx) {
  const crystals = CRYSTALS.map((_, i) => ctx.cast?.adopt?.(`c${i}`) ?? makeCrystal(ctx.actorCtx, /** @type {import('../../types/jobs.js').PlaceActorOpts} */ (/** @type {unknown} */ (CRYSTALS[i]))));
  const pools = [GOLD_STONE, ...CRYSTALS].map((p, n) => buildPool({ x: p.x, y: gy(ctx, p.x, p.z), z: p.z }, { r: n ? 1.1 : 1.7, reduced: ctx.reduced }));
  for (const p of pools) ctx.scene.add(p.mesh);
  for (const c of crystals) c.light(true);
  ctx.sparkle?.show('gold-end', { x: GOLD_STONE.x, y: gy(ctx, GOLD_STONE.x, GOLD_STONE.z) + 0.3, z: GOLD_STONE.z });
  let t = 0, n = 0;
  const TUNE = ['chime', 'bubble', 'chime', 'squeak', 'chime'];
  return {
    // the crystals stay lit and humming, a chime now and then
    stay: stayWith(ctx, { at: GOLD_STONE, tick: (_, s) => { for (const p of pools) p.update(s); }, voice: 'chime', every: 5, lift: 0.8, dist: 4, height: 1.8 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (n < TUNE.length && t >= n * 0.38) { ctx.cues?.play(TUNE[n], CRYSTALS[n % 3], { loop: false, volume: 0.7 }); n++; }
      for (const p of pools) p.update(t);
      return t >= 2.6;
    },
    dispose() { for (const p of pools) p.dispose(); ctx.sparkle?.hide?.('gold-end'); for (const c of crystals) c.dispose(); },
  };
}

// ---- the toy job ------------------------------------------------------------------------------------------------------------------------------------
// A twinkle and the splash ride along with the bobbing toy, so a small grey mouse on a long grey stream is not lost.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; t: number; }} ToyTagState */
/** @type {import('../../types/jobs.js').StepFx<ToyTagState>} */
const toyTag = {
  enter(/** @type {JobKit} */ k) { return { k, t: 0 }; },
  update(f, /** @type {number} */ dt) {
    const g = f.k.cast?.actors?.get('toy')?.group;
    if (!g?.visible) { f.k.sparkle.hide('toytag'); return; }
    f.k.sparkle.show('toytag', { x: g.position.x, y: g.position.y + 0.15, z: g.position.z });
    f.t -= dt;
    if (f.t <= 0) { f.t = 3.2; f.k.cues.play('squeak', { x: g.position.x, z: g.position.z }, { loop: false, volume: 0.6 }); }
  },
  exit(f) { f.k.sparkle.hide('toytag'); },
};
// The finish: from high above a mew answers, and a tiny paw waves over the Wide Ledge (a look only, no climb). The mew is played toward the ledge, near enough to be heard.
// The ledge is far from the stream, so the camera goes up to look (a glance, as the opening glimpse; any key skips it), after a moment on her with the toy in her mouth.
const PAW_VIEW = Object.freeze({ x: 2.6, y: 9.5, z: 34.5, lookX: PAW_AT.x, lookY: PAW_AT.y + 0.8, lookZ: PAW_AT.z });
const PAW_LOOK_AT = 0.9; // seconds
function pawEnding(/** @type {EndingCtx} */ ctx) {
  const seconds = ctx.reduced ? 3.2 : 4; // the look takes 3 s (2 s still): the paw waves until it is over
  let looked = false;
  let race = hushRace(ctx.session.race);
  const paw = buildPaw(ctx.scene, PAW_AT, { reduced: ctx.reduced });
  ctx.sparkle?.show('paw', { x: PAW_AT.x - 0.4, y: PAW_AT.y + 0.8, z: PAW_AT.z });
  const heard = { x: TOY_END.x + (PAW_AT.x - TOY_END.x) * 0.3, z: TOY_END.z + (PAW_AT.z - TOY_END.z) * 0.3 };
  let t = 0, n = 0;
  const quiet = () => { unhush(race); race = null; }; // (the race hoop comes back at the job's end, once)
  return {
    seconds,
    // the paw stays at the hole, patting, with a happy mew now and then
    stay: stayWith(ctx, { at: PAW_AT, tick: (_, s) => paw.update(s), settle: quiet, voice: 'mew', every: 6, lift: 0.5, dist: 2.4, height: 0.7 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!looked && t >= PAW_LOOK_AT) { looked = true; ctx.glance?.([PAW_VIEW, PAW_VIEW, PAW_VIEW]); }
      if (n < 2 && t >= n * 1.1 + 0.2) { n++; ctx.cues?.play('mew', heard, { loop: false }); }
      paw.update(t);
      return t >= seconds;
    },
    dispose() { quiet(); paw.dispose(); ctx.sparkle?.hide?.('paw'); },
  };
}

let registered = false;
export function registerGorgeActs() {
  if (registered) return;
  registered = true;
  registerStepFx('gorge-hush', hush);
  registerStepFx('gorge-mouth', mouth);
  registerStepFx('gorge-cave-clear', caveClear);
  registerStepFx('gorge-away-home', away('home'));
  registerStepFx('gorge-away-young', away('young'));
  registerStepFx('gorge-away-guide', away('guide'));
  registerEnding('gorge-home', homeEnding);
  registerActor('gorge-crystal', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) => makeCrystal(actorCtx, opts));
  registerActor('gorge-toy', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) => makeToy(actorCtx, opts));
  registerStepFx('gorge-chimes', chimes);
  registerStepFx('gorge-all-lit', allLit);
  registerStepFx('gorge-crystals-awake', crystalsAwake);
  registerStepFx('gorge-gold-mark', goldMark);
  registerStepFx('gorge-toy-tag', toyTag);
  registerStepFx('gorge-away-toy', toyInHand);
  registerEnding('gorge-glow', glowEnding);
  registerEnding('gorge-paw', pawEnding);
}
