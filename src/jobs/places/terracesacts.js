// =============================================================================
// PLACE JOBS, ANDEAN TERRACES: ACTORS, STEP EFFECTS AND FINISH SCENES (lazy jobs chunk only). registerTerracesActs() is called once, from terraces.js.
// The llama family is the WORLD's own (world/terraceslife.js), so the job's actor is only its handle: it tells the young llama where the lead mover has put it and the other four follow in their chain.
// The sun-stone's effect restarts the walk-local sun at its rising half and lights the groove's end when the shadow lies along it. No text anywhere: every effect is a picture or a sound.
// Reduced motion: the family's own rules (the world holds still); the twinkles hold steady.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { THREE } from '../tools.js';
import { getHerd, getSun } from '../../world/terracesherdlink.js';
import { DOOR_AT, GROOVE_END, POOL_AT, STONE_AT, TROUGH_AT } from './terracesdata.js';
import { GROOVE } from '../../world/terraceslifeplan.js';
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

// ---- the family's handle ---------------------------------------------------------------------------------------------------------
// It stands where the world put it (the pen), walks where the lead mover tells it (the young llama; the rest follow), and calls when it is told to. It owns no mesh: the life stage draws and moves the llamas.
function makeHerd(/** @type {JobActorCtx} */ _ctx, /** @type {PlaceOpts} */ _opts) {
  const herd = getHerd();
  herd?.gather(); // the family is in the pen when the job begins
  const group = herd?.leadGroup ?? new THREE.Group(); // (the life's own group: the live layer reads where she stands)
  const actor = {
    group, voice: 'call',
    lookAt() {}, faceTo() {},
    walkTo(/** @type {XZ} */ p, s = 1.5) { herd?.leadTo(p, s); },
    sit() { herd?.release(); },
    call() { herd?.call(); },
    act(/** @type {string} */ a) { if (a === 'call') actor.call(); },
    update() {},
    dispose() { herd?.release(); },
  };
  return actor;
}

// ---- step effect: the sun-stone's watching step ----------------------------------------------------------------------------------
// It restarts the walk-local sun at its rising half, so the shadow reaches the groove SUN_WAIT seconds later (the step's hold), and while the shadow lies along the groove its far end twinkles with one chime.
/** @type {import('../../types/jobs.js').StepFx<{ k: JobKit, chimed: boolean }>} */
const sunWatch = {
  enter(/** @type {JobKit} */ k) { getSun()?.restart(); return { k, chimed: false }; },
  update(f) {
    if (!getSun()?.aligned()) return;
    f.k.sparkle.show('terraces-groove', { x: GROOVE_END.x, y: GROOVE.y + 0.5, z: GROOVE_END.z });
    if (!f.chimed) { f.chimed = true; f.k.cues?.play('chime', { x: GROOVE_END.x, z: GROOVE_END.z }, { loop: false, volume: 0.7 }); }
  },
  exit(f) { f.k.sparkle.hide('terraces-groove'); },
};
// The step after it: the same glow and chime, with no restart (the shadow already lies along the groove).
/** @type {import('../../types/jobs.js').StepFx<{ k: JobKit, chimed: boolean }>} */
const sunGlow = { ...sunWatch, enter(/** @type {JobKit} */ k) { return { k, chimed: false }; } };

// ---- the finishes ------------------------------------------------------------------------------------------------------------------
const finish = (/** @type {string} */ key, /** @type {{ x: number, y: number, z: number }} */ at, /** @type {number} */ secs, /** @type {(t: number, c: EndingCtx) => void} */ tick) => (/** @type {EndingCtx} */ ctx) => {
  let t = 0;
  return {
    update(/** @type {number} */ dt) { t += dt; ctx.sparkle.show(key, at); tick(t, ctx); return t >= secs; },
    dispose() { ctx.sparkle.hide(key); },
  };
};
const once = () => { let n = 0; return (/** @type {number} */ k) => (k > n ? ((n = k), true) : false); };

// Lead: the family drinks at the pool: a twinkle over the water, the mother calls twice.
function leadEnding(/** @type {EndingCtx} */ ctx) {
  const step = once();
  return finish('terraces-pool', { x: POOL_AT.x, y: 0.9, z: POOL_AT.z }, 2.8, (t, c) => {
    if (t > 0.3 && step(1)) { getHerd()?.call(); c.cues?.play('call', POOL_AT, { loop: false, volume: 0.7 }); }
    if (t > 1.5 && step(2)) c.cues?.play('call', POOL_AT, { loop: false, volume: 0.55 });
  })(ctx);
}
// Maize: the family bends to the trough and a twinkle shows the maize in it.
function maizeEnding(/** @type {EndingCtx} */ ctx) {
  const step = once();
  return finish('terraces-trough', { x: TROUGH_AT.x, y: TROUGH_AT.y + 0.9, z: TROUGH_AT.z }, 2.8, (t, c) => {
    if (t > 0.2 && step(1)) { getHerd()?.eat(3); c.cues?.play('call', TROUGH_AT, { loop: false, volume: 0.6 }); }
  })(ctx);
}
// Sun: the shadow lies along the groove: a chime and a twinkle at its end and on the stone's top.
function sunEnding(/** @type {EndingCtx} */ ctx) {
  const step = once();
  let t = 0;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      ctx.sparkle.show('terraces-groove', { x: GROOVE_END.x, y: GROOVE.y + 0.5, z: GROOVE_END.z });
      ctx.sparkle.show('terraces-stone', { x: STONE_AT.x, y: GROOVE.y + 2.5, z: STONE_AT.z });
      if (t > 0.2 && step(1)) ctx.cues?.play('chime', session(ctx).cat.position, { loop: false, volume: 0.8 });
      return t >= 2.6;
    },
    dispose() { ctx.sparkle.hide('terraces-groove'); ctx.sparkle.hide('terraces-stone'); },
  };
}
// Door: a warm twinkle over the little room and a chime.
function doorEnding(/** @type {EndingCtx} */ ctx) {
  const step = once();
  return finish('terraces-door', { x: DOOR_AT.x, y: 4.3, z: DOOR_AT.z }, 2.4, (t, c) => {
    if (t > 0.2 && step(1)) c.cues?.play('chime', DOOR_AT, { loop: false, volume: 0.7 });
  })(ctx);
}
const session = (/** @type {EndingCtx} */ ctx) => /** @type {{ cat: { position: XZ } }} */ (/** @type {unknown} */ (ctx.session));

let registered = false;
export function registerTerracesActs() {
  if (registered) return;
  registered = true;
  registerActor('terraces-herd', makeHerd);
  registerStepFx('terraces-sun', sunWatch);
  registerStepFx('terraces-glow', sunGlow);
  registerEnding('terraces-lead', leadEnding);
  registerEnding('terraces-maize', maizeEnding);
  registerEnding('terraces-sun', sunEnding);
  registerEnding('terraces-door', doorEnding);
}
