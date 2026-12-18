// =============================================================================
// PLACE JOBS, SUNSET SAVANNA: ACTORS, STEP EFFECTS AND FINISH SCENES (lazy jobs chunk only). registerSavannaActs() is called once, from savanna.js.
// The lost calf (the wildebeest's own near body at calf size: world/savannaanimals.js), the twinkles over each herd's leader while she watches from the lookout, and the two finishes.
// No text anywhere: every effect is a picture or a sound. Reduced motion: the calf walks without its hop, the twinkles hold steady.
// =============================================================================
import { registerActor, registerStepFx, registerMover } from '../kindslive.js';
import { raceMover } from './savannarace.js';
import { registerEnding } from '../shared.js';
import { THREE, litMaterial } from '../tools.js';
import { createCritterActor } from '../actors.js';
import { nearGeometry, CALF_SCALE } from '../../world/savannaanimals.js';
import { CALF_HOME } from '../../world/savannaherd.js';
import { COUNT_TOP, BF_PATCH, RACE_FINISH } from './savannadata.js';
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const TURN = 5; // rad/s
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + 2 * Math.PI : a - Math.PI; };

// ---- the calf ------------------------------------------------------------------------------------------------------------------
// A young wildebeest, one mesh: it stands where it is put, walks where it is told (the lead mover tells it every frame), turns to face the way it goes, and hops a little when it calls.
function makeBody(/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts, /** @type {'wildebeest' | 'gazelle'} */ species, /** @type {number} */ size, /** @type {string} */ name) {
  const geo = nearGeometry(species), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.name = name;
  mesh.scale.setScalar(size);
  mesh.castShadow = false; mesh.userData.noCast = true;
  group.add(mesh);
  group.userData.noMerge = true;
  const at = opts.at ?? { x: 0, z: 0 };
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
  group.position.set(at.x ?? 0, ground(at.x ?? 0, at.z ?? 0), at.z ?? 0);
  group.rotation.y = (opts.yaw ?? 0) + Math.PI; // the body faces +z at yaw 0; the job's yaw is the cat models' (-z)
  ctx?.scene?.add(group);
  const reduced = !!ctx?.reducedMotion;
  let dest = /** @type {XZ | null} */ (null), speed = 1.4, callT = 0, t = 0, goalYaw = /** @type {number | null} */ (null), disposed = false, moving = 0;
  const actor = {
    group, voice: 'call',
    lookAt(/** @type {XZ | null} */ p) { if (p) actor.faceTo(p); },
    faceTo(/** @type {XZ | null} */ p) { if (p) goalYaw = Math.atan2(p.x - group.position.x, p.z - group.position.z); },
    walkTo(/** @type {XZ} */ p, s = 1.4) { dest = { x: p.x, z: p.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.7; },
    act(/** @type {string} */ a) { if (a === 'call') actor.call(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt; callT = Math.max(0, callT - dt); moving = 0;
      const p = group.position;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; } else {
          p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; moving = speed;
          goalYaw = Math.atan2(dest.x - p.x, dest.z - p.z);
        }
      }
      if (goalYaw !== null) {
        const dy = wrap(goalYaw - group.rotation.y), most = TURN * dt;
        if (Math.abs(dy) <= most) { group.rotation.y = goalYaw; goalYaw = null; } else group.rotation.y += Math.sign(dy) * most;
      }
      const bounce = reduced ? 0 : (moving > 0 ? 0.04 * Math.abs(Math.sin(t * 9)) : 0) + (callT > 0 ? 0.12 * Math.sin((1 - callT / 0.7) * Math.PI) : 0);
      p.y = ground(p.x, p.z) + bounce;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.parent?.remove(group);
      geo.dispose(); mat.dispose();
    },
  };
  return actor;
}

const makeCalf = (/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) => makeBody(ctx, opts, 'wildebeest', CALF_SCALE, 'savanna-calf');
// the racing gazelle: the herd's own gazelle body, a little bigger so a child sees her across the plain
const makeGazelle = (/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) => makeBody(ctx, opts, 'gazelle', 1.3, 'savanna-gazelle');

// ---- the butterfly ----------------------------------------------------------------------------------------------------------------
// The critter set's butterfly, held a hand above the grass tops (it settles on a stalk, it does not lie on the ground). The flee mover walks it from stalk to stalk when she rushes; still under reduced motion.
function makeButterfly(/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) {
  const base = createCritterActor(ctx, { type: 'butterfly', at: opts.at, yaw: opts.yaw ?? 0 });
  const update = base.update, reduced = !!ctx?.reducedMotion;
  let t = 0;
  base.update = (/** @type {number} */ dt) => {
    update(dt);
    t += dt;
    base.group.position.y = (ctx?.groundY ? ctx.groundY(base.group.position.x, base.group.position.z) : 0) + 0.7 + (reduced ? 0 : Math.sin(t * 3) * 0.06);
  };
  return base;
}

// ---- step effect: the count -----------------------------------------------------------------------------------------------------
// While she sits on the lookout, a twinkle lights over the leader of each herd (the world's own animals: areaLife.leader(species)). Steady under reduced motion; the twinkle itself is the job sparkle.
/** @type {import('../../types/jobs.js').StepFx<{ k: JobKit }>} */
const count = {
  enter(/** @type {JobKit} */ k) { return { k }; },
  update(f) {
    const life = f.k.session.areaLife;
    if (!life?.leader) return;
    for (let sp = 0; sp < 3; sp++) { const p = life.leader(sp); f.k.sparkle.show(`savanna-herd-${sp}`, { x: p.x, y: 1.6, z: p.z }); }
  },
  exit(f) { for (let sp = 0; sp < 3; sp++) f.k.sparkle.hide(`savanna-herd-${sp}`); },
};

// ---- the finishes ------------------------------------------------------------------------------------------------------------------
// Count: the whole plain twinkles at once (a twinkle over each herd's leader and one on the lookout) with a chime, and the herds low. About 2.4 s.
function countEnding(/** @type {EndingCtx} */ ctx) {
  const { session, cues, sparkle } = ctx;
  const life = session.areaLife;
  let t = 0, sounded = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      sparkle.show('savanna-top', { x: COUNT_TOP.x, y: COUNT_TOP.y + 0.8, z: COUNT_TOP.z });
      if (life?.leader) for (let sp = 0; sp < 3; sp++) { const p = life.leader(sp); sparkle.show(`savanna-herd-${sp}`, { x: p.x, y: 1.6, z: p.z }); }
      if (!sounded && t > 0.4) { sounded = true; cues?.play('chime', session.cat.position, { loop: false, volume: 0.7 }); cues?.play('call', { x: 0, z: 8 }, { loop: false, volume: 0.5 }); }
      return t >= 2.4;
    },
    dispose() { sparkle.hide('savanna-top'); for (let sp = 0; sp < 3; sp++) sparkle.hide(`savanna-herd-${sp}`); },
  };
}

// Calf: the calf stands in among the herd with a twinkle over it, and the herd lows twice.
function calfEnding(/** @type {EndingCtx} */ ctx) {
  const { cues, sparkle } = ctx;
  let t = 0, lows = 0;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      sparkle.show('savanna-calf-home', { x: CALF_HOME.x, y: 0.9, z: CALF_HOME.z });
      if (lows === 0 && t > 0.3) { lows = 1; cues?.play('call', CALF_HOME, { loop: false, volume: 0.7 }); }
      if (lows === 1 && t > 1.4) { lows = 2; cues?.play('call', CALF_HOME, { loop: false, volume: 0.6 }); }
      return t >= 2.6;
    },
    dispose() { sparkle.hide('savanna-calf-home'); },
  };
}

// Race: both have won. The gazelle bounces by the ribbon, a twinkle over the finish, a chime. About 2.4 s.
function raceEnding(/** @type {EndingCtx} */ ctx) {
  const { cues, sparkle } = ctx;
  let t = 0, sounded = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      sparkle.show('savanna-race-end', { x: RACE_FINISH.x, y: 1.4 + Math.sin(t * 6) * 0.15, z: RACE_FINISH.z });
      if (!sounded && t > 0.3) { sounded = true; cues?.play('chime', RACE_FINISH, { loop: false, volume: 0.6 }); }
      return t >= 2.4;
    },
    dispose() { sparkle.hide('savanna-race-end'); },
  };
}

// Butterfly: it is let go, rises from the grass with a twinkle, and a soft chime. About 2 s.
function butterflyEnding(/** @type {EndingCtx} */ ctx) {
  const { cues, sparkle } = ctx;
  let t = 0, sounded = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      sparkle.show('savanna-butterfly-go', { x: BF_PATCH.x, y: 0.8 + t * 0.5, z: BF_PATCH.z });
      if (!sounded && t > 0.3) { sounded = true; cues?.play('chime', BF_PATCH, { loop: false, volume: 0.5 }); }
      return t >= 2;
    },
    dispose() { sparkle.hide('savanna-butterfly-go'); },
  };
}

let registered = false;
export function registerSavannaActs() {
  if (registered) return;
  registered = true;
  registerActor('savanna-calf', makeCalf);
  registerActor('savanna-gazelle', makeGazelle);
  registerMover('race', /** @type {never} */ (raceMover));
  registerEnding('savanna-race', raceEnding);
  registerActor('savanna-butterfly', makeButterfly);
  registerStepFx('savanna-count', count);
  registerEnding('savanna-count', countEnding);
  registerEnding('savanna-calf', calfEnding);
  registerEnding('savanna-butterfly', butterflyEnding);
}
