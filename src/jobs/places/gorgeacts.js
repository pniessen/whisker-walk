// =============================================================================
// PLACE JOBS, THE GORGE: STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerGorgeActs() is called once, from gorge.js.
// No new static geometry in the Gorge: the echo job's three cats are plain cat actors in CliffClan's coats (the job's cast), and the camp's own seated cats are left exactly as
// they are. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerStepFx, registerActor, atGround, REPEAT } from '../kindslive.js';
import { keepClear, buildPool } from '../fx.js';
import { registerEnding } from '../shared.js';
import { COATS, GUIDE_HOME, HOME, CAVES, mouthStand, caveStretch, CRYSTALS, GOLD_STONE, TOY_END, PAW_AT } from './gorgedata.js';
import { makeCrystal, makeToy, buildPaw } from './gorgeprops.js';
import { createCatActor } from '../actors.js';

/** @typedef {import('../kindslive.js').JobCtx} JobCtx */
/** @typedef {import('../kindslive.js').Step} Step */
/** @typedef {import('../kindslive.js').Handle} Handle */
/** @typedef {import('../kindslive.js').Actor} Actor */
/** @typedef {import('../kindslive.js').Pt} Pt */
/** @typedef {{ group?: { visible: boolean }, promptAt: () => unknown }} Race */
/** @typedef {{ mouth: Pt }} Cave */
/** @typedef {{ k: JobCtx, c: Cave, stand: Pt, guide?: Actor, spots: Pt[], t: number, on: boolean, reduced: boolean, moved: boolean, looked: boolean, lookUntil?: number }} MouthFx */
/** @typedef {{ group: Actor['group'], act: (a: string) => void, faceTo: (p: Pt) => void, lookAt: (p: Pt | null) => void, walkTo: (p: Pt, s: number) => void, sit: () => void, call: () => void, update: (dt: number) => void, dispose: () => void, light: (on: boolean) => void }} GActor */
/** @typedef {{ reduced?: boolean, session: { cat: { position: Pt }, race?: Race }, cast?: { adopt?: (who: string) => GActor | undefined }, cues?: JobCtx['cues'], sparkle?: JobCtx['sparkle'], scene: import('three').Object3D, groundY?: (x: number, z: number) => number, actorCtx: unknown }} EndCtx */

const dist2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (/** @type {{ groundY?: (x: number, z: number) => number }} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// The climb race (five rings up the legs, its start pad by the spawn) is quiet on a job walk: its rings are drawn and its pad prompt offered only when no step runs. Hidden and silent
// for each step and for the finish scene, and always put back as it was (the step ends, the job is disposed early or crashes, the ending is over). An already hidden race stays hidden.
const held = /** @type {WeakMap<Race, { n: number, was: boolean | null, prompt: () => unknown }>} */ (new WeakMap()); // race -> { n, was, prompt }: counted, so two overlapping hushes (a step's and the finish scene's) put it back once, as it was
const hushRace = (/** @type {Race | undefined} */ race) => {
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
const unhush = (/** @type {Race | null | undefined} */ race) => {
  const h = race && held.get(race);
  if (!h || --h.n > 0) return;
  held.delete(race);
  if (race.group && h.was !== null) race.group.visible = h.was;
  race.promptAt = h.prompt;
};
const hush = { enter: (/** @type {JobCtx & { session: { race?: Race } }} */ k) => hushRace(k.session?.race), exit: unhush };

// A cast cat out of the picture for a step (the budget is two cats in view at once; the guide is far from the ledge cat and the young cat is in her cave): hidden, then put back.
const away = (/** @type {string} */ who) => ({
  enter(/** @type {JobCtx} */ k) { const g = k.cast?.actors?.get(who)?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(/** @type {{ g: { visible: boolean } | undefined, was: boolean | null }} */ f) { if (f.g && f.was !== null) f.g.visible = f.was; },
});

// ---- step 2: the cave the mew comes from ------------------------------------------------------------------------------------------------------------------
// The guide trots off from the cat toward the caves (calling first, and looking back once), and is moved to that cave's mouth, looking in, only while she is out of the cat's view:
// farther than SEEN_M from the cat, or well off to the side or behind the camera (VIEW_DEG from where it looks). Never inside the frame. If the cat reaches the cave before she has been
// moved, the move is skipped (she walks on to it). A dust flicker (two of the job's own sparkle points, on and off, no pillar) stirs at the mouth, the mew from inside rings out louder
// than the ladder's own base (the ladder's rungs still scale it), and any other cat is eased out of the corridor between the bank and the mouth, so the only cat to follow is hers.
const caveOf = (/** @type {Step} */ step) => CAVES.find((c) => c.mouth.x === step.handoff.at.x && c.mouth.z === step.handoff.at.z) ?? null;
const ECHO_LOUD = 1.8;
export const SEEN_M = 25, VIEW_DEG = 60, CLOSE_M = 8, LOOK_AT_S = 1.6, LOOK_FOR_S = 1.2;
let _dir = /** @type {import('three').Vector3 | null} */ (null); // borrowed from the camera on first use: getWorldDirection writes into a Vector3, never a plain object
// is (p) out of her view: far off from the cat, or more than VIEW_DEG from where the camera looks, as seen from the camera (it stands behind the cat) (no camera: distance only)
/** @param {import('three').Camera | undefined} camera @param {Pt} cat @param {Pt} p */
export function outOfView(camera, cat, p) {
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
const mouth = {
  enter(/** @type {JobCtx} */ k, /** @type {Step} */ step, /** @type {{ beacon: NonNullable<Handle['beacon']> } | undefined} */ h) {
    const c = caveOf(step);
    if (!c) return null;
    const stand = mouthStand(c), guide = k.cast?.actors?.get('guide');
    guide?.walkTo?.(stand, 3); // she calls (the hand-off), then trots off toward the caves
    const cue = h?.beacon?.cueHandle;
    if (cue && !cue.loudened) {
      const wrapped = { ...cue, loudened: true, setLoud: (/** @type {number} */ v) => cue.setLoud?.(v * ECHO_LOUD) };
      h.beacon.cueHandle = wrapped;
      cue.setLoud?.(ECHO_LOUD);
    }
    const spots = [{ x: c.mouth.x - 0.6, z: c.mouth.z + 0.5 }, { x: c.mouth.x + 0.5, z: c.mouth.z - 0.6 }];
    return { k, c, stand, guide, spots, t: 0, on: false, reduced: !!k.reduced, moved: false, looked: false };
  },
  update(/** @type {MouthFx | null} */ f, /** @type {number} */ dt, /** @type {Pt} */ cat) {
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
    f.spots.forEach((/** @type {Pt} */ p, /** @type {number} */ n) => { if (on) f.k.sparkle.show(`dust${n}`, atGround(f.k, p, 0.3)); else f.k.sparkle.hide?.(`dust${n}`); });
  },
  exit(/** @type {MouthFx | null} */ f) { if (f) { f.guide?.lookAt?.(null); f.spots.forEach((/** @type {Pt} */ _, /** @type {number} */ n) => f.k.sparkle.hide?.(`dust${n}`)); } },
};
export const MOUTH_FX = mouth; // (the test drives it directly)
const caveClear = {
  enter(/** @type {JobCtx} */ k, /** @type {Step} */ step) { const c = caveOf(step); if (!c) return null; const f = keepClear(k, caveStretch(c), { radius: 14, speed: 5 }); f.update(2); return f; },
  update(/** @type {{ update: (dt: number) => void } | null} */ f, /** @type {number} */ dt) { f?.update(dt); },
  exit(/** @type {{ exit: () => void } | null} */ f) { f?.exit(); },
};

// ---- the finish scene -------------------------------------------------------------------------------------------------------------------
// The young cat trots up to the clan cat on the Wide Ledge, who touches noses with her and sits beside her; both look at the cat. Reduced motion: they are just there, side by side.
/** @returns {GActor} */
const make = (/** @type {EndCtx} */ ctx, /** @type {string} */ who, /** @type {object} */ opts) => /** @type {GActor} */ (/** @type {unknown} */ (ctx.cast?.adopt?.(who) ?? createCatActor(ctx.actorCtx, { breed: 'tabby', yaw: 0, ...opts })));
/** @param {EndCtx} ctx */
function homeEnding(ctx) {
  const { reduced, session } = ctx;
  const cat = session.cat.position;
  let race = hushRace(session.race);
  const mother = make(ctx, 'home', { coat: COATS.home, scale: 1.1, at: GUIDE_HOME });
  const young = make(ctx, 'young', { coat: COATS.young, scale: 1.1, at: { x: HOME.x, z: HOME.z } });
  const w = mother.group.position, a = young.group.position;
  const side = { x: w.x - 0.9, z: w.z + 0.2 }; // where she stops, by the clan cat's shoulder
  mother.act('stand'); mother.faceTo(a); mother.lookAt({ x: a.x, y: a.y + 0.4, z: a.z });
  if (reduced) { young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.faceTo(cat); young.sit(); mother.faceTo(cat); mother.sit(); } else young.walkTo(side, 2.2);
  let t = 0, met = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!met && !reduced && dist2(a, side) < 0.15) {
        met = true; mother.faceTo(a); mother.call(); young.sit(); young.faceTo(w);
        ctx.cues?.play('mew', side, { loop: false, volume: 0.6 });
      }
      if (met && t > 1.9) { mother.faceTo(cat); mother.sit(); young.faceTo(cat); }
      mother.update(dt); young.update(dt);
      return t >= 2.6;
    },
    dispose() { unhush(race); race = null; mother.dispose?.(); young.dispose?.(); },
  };
}

// ---- the glitter job ------------------------------------------------------------------------------------------------------------------------------
const crystalsOf = (/** @type {JobCtx} */ k) => CRYSTALS.map((_, i) => /** @type {GActor | null} */ (/** @type {unknown} */ (k.cast?.actors?.get(`c${i}`) ?? null)));
// While the repeat step runs, the crystal the pattern is showing (or the one just touched in the right order) is lit; a wrong touch darkens them all, then the order plays again.
export const litNow = (/** @type {{ phase: string, j: number, t: number, pressLit: number, latch: number } | null | undefined} */ r, /** @type {number[]} */ order) => {
  if (!r) return -1;
  if (r.phase === 'show') return r.j < order.length && r.t < REPEAT.LIT ? order[r.j] : -1;
  return r.phase === 'play' && r.pressLit > 0 ? r.latch : -1;
};
const chimes = {
  enter(/** @type {JobCtx} */ k, /** @type {{ order: number[] }} */ step, /** @type {{ r?: Parameters<typeof litNow>[0] }} */ h) { return { k, step, h, lit: -1 }; },
  update(/** @type {{ k: JobCtx, step: { order: number[] }, h: { r?: Parameters<typeof litNow>[0] }, lit: number }} */ f) {
    const lit = litNow(f.h.r, f.step.order);
    if (lit === f.lit) return;
    f.lit = lit;
    crystalsOf(f.k).forEach((c, i) => c?.light(i === lit));
    const v = lit >= 0 ? CRYSTALS[lit].voice : null;
    if (v) f.k.cues.play(v, CRYSTALS[lit], { loop: false, volume: 0.7 }); // each crystal its own sound
  },
  exit(/** @type {{ k: JobCtx }} */ f) { crystalsOf(f.k).forEach((c) => c?.light(false)); },
};
// After the tune is copied the three stay lit.
const allLit = {
  enter(/** @type {JobCtx} */ k) { crystalsOf(k).forEach((c) => c?.light(true)); return k; },
  exit(/** @type {JobCtx} */ k) { crystalsOf(k).forEach((c) => c?.light(false)); },
};
// The finish: the whole cave glows warm gold and the chimes play a short tune.
/** @param {EndCtx} ctx */
function glowEnding(ctx) {
  const crystals = CRYSTALS.map((_, i) => ctx.cast?.adopt?.(`c${i}`) ?? makeCrystal(ctx.actorCtx, CRYSTALS[i]));
  const pools = [GOLD_STONE, ...CRYSTALS].map((p, n) => buildPool({ x: p.x, y: gy(ctx, p.x, p.z), z: p.z }, { r: n ? 1.1 : 1.7, reduced: ctx.reduced }));
  for (const p of pools) ctx.scene.add(p.mesh);
  for (const c of crystals) c.light(true);
  ctx.sparkle?.show('gold-end', { x: GOLD_STONE.x, y: gy(ctx, GOLD_STONE.x, GOLD_STONE.z) + 0.3, z: GOLD_STONE.z });
  let t = 0, n = 0;
  const TUNE = ['chime', 'bubble', 'chime', 'squeak', 'chime'];
  return {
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
const toyTag = {
  enter(/** @type {JobCtx} */ k) { return { k, t: 0 }; },
  update(/** @type {{ k: JobCtx, t: number }} */ f, /** @type {number} */ dt) {
    const g = f.k.cast?.actors?.get('toy')?.group;
    if (!g?.visible) { f.k.sparkle.hide('toytag'); return; }
    f.k.sparkle.show('toytag', { x: g.position.x, y: g.position.y + 0.15, z: g.position.z });
    f.t -= dt;
    if (f.t <= 0) { f.t = 3.2; f.k.cues.play('squeak', { x: g.position.x, z: g.position.z }, { loop: false, volume: 0.6 }); }
  },
  exit(/** @type {{ k: JobCtx }} */ f) { f.k.sparkle.hide('toytag'); },
};
// The finish: from high above a mew answers, and a tiny paw waves over the Wide Ledge (a look only, no climb). The mew is played toward the ledge, near enough to be heard.
/** @param {EndCtx} ctx */
function pawEnding(ctx) {
  const race = hushRace(ctx.session.race);
  const paw = buildPaw(ctx.scene, PAW_AT, { reduced: ctx.reduced });
  ctx.sparkle?.show('paw', { x: PAW_AT.x - 0.4, y: PAW_AT.y + 0.8, z: PAW_AT.z });
  const heard = { x: TOY_END.x + (PAW_AT.x - TOY_END.x) * 0.3, z: TOY_END.z + (PAW_AT.z - TOY_END.z) * 0.3 };
  let t = 0, n = 0;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (n < 2 && t >= n * 1.1 + 0.2) { n++; ctx.cues?.play('mew', heard, { loop: false }); }
      paw.update(t);
      return t >= 2.6;
    },
    dispose() { unhush(race); paw.dispose(); ctx.sparkle?.hide?.('paw'); },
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
  registerActor('gorge-crystal', (/** @type {Parameters<typeof makeCrystal>[0]} */ actorCtx, /** @type {Parameters<typeof makeCrystal>[1]} */ opts) => makeCrystal(actorCtx, opts));
  registerActor('gorge-toy', (/** @type {Parameters<typeof makeToy>[0]} */ actorCtx, /** @type {Parameters<typeof makeToy>[1]} */ opts) => makeToy(actorCtx, opts));
  registerStepFx('gorge-chimes', chimes);
  registerStepFx('gorge-all-lit', allLit);
  registerStepFx('gorge-toy-tag', toyTag);
  registerStepFx('gorge-away-toy', away('toy'));
  registerEnding('gorge-glow', glowEnding);
  registerEnding('gorge-paw', pawEnding);
}
