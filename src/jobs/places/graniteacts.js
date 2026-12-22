// =============================================================================
// PLACE JOBS, GRANITE VALLEY: ACTORS AND FINISH SCENES (lazy jobs chunk only). registerGraniteActs() is called once, from granite.js.
// A pika (Wick, Tuft: the world's own drawing, world/granitecritters.js, small and hopping) and Bramwell asleep with his head down (the sneak's watcher), and the three finishes.
// No text anywhere: every effect is a picture or a sound. The bear is only ever asleep or calm in a job: never moving, never toward her. Reduced motion: no hop, the sparkles hold steady.
// =============================================================================
import { registerActor } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { THREE } from '../tools.js';
import { drawPika } from '../../world/granitecritters.js';
import { drawBramwell } from '../../world/granitebear.js';
import { SNACK_PATH, LOCKER_AT, HAY_BOX } from './granitedata.js';
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const TURN = 5; // rad/s
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + 2 * Math.PI : a - Math.PI; };

// ---- a pika ------------------------------------------------------------------------------------------------------------------------
// One mesh, scaled up so a child can see it (as the world does). It stands where it is put, walks where it is told (the follow mover tells it every frame), faces the way it goes and hops a little when it calls.
function makePika(/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts, /** @type {string} */ kind) {
  const drawn = drawPika(kind);
  const group = new THREE.Group();
  group.name = `granite-${kind}`;
  drawn.body.scale.setScalar(1.6);
  group.add(drawn.root);
  group.userData.noMerge = true;
  const at = opts.at ?? { x: 0, z: 0 };
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
  group.position.set(at.x ?? 0, ground(at.x ?? 0, at.z ?? 0), at.z ?? 0);
  group.rotation.y = (opts.yaw ?? 0) + Math.PI; // the drawing faces +z at yaw 0; the job's yaw is the cat models' (-z)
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
      const bounce = reduced ? 0 : (moving > 0 ? 0.05 * Math.abs(Math.sin(t * 10)) : 0) + (callT > 0 ? 0.1 * Math.sin((1 - callT / 0.7) * Math.PI) : 0);
      p.y = ground(p.x, p.z) + bounce;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.parent?.remove(group);
      group.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); m.geometry?.dispose?.(); });
    },
  };
  return actor;
}

// ---- Bramwell, asleep ----------------------------------------------------------------------------------------------------------------
// Sitting against his nap rock with his eyes shut and his head down. He never moves; the sneak's watcher turns his head (lookAt) and shows a faint cone, and a woken bear only sighs.
function makeBear(/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) {
  const drawn = drawBramwell();
  const group = new THREE.Group();
  group.name = 'granite-bramwell';
  group.add(drawn.root);
  group.userData.noMerge = true;
  drawn.eyes.scale.y = 0.12;
  drawn.head.rotation.x = 0.45;
  const at = opts.at ?? { x: 0, z: 0 };
  const ground = ctx?.groundY ? ctx.groundY(at.x ?? 0, at.z ?? 0) : 0;
  group.position.set(at.x ?? 0, ground, at.z ?? 0);
  group.rotation.y = opts.yaw ?? 0;
  ctx?.scene?.add(group);
  let disposed = false;
  return {
    group, voice: 'call',
    lookAt(/** @type {XZ | null} */ p) { if (p) drawn.head.rotation.y = Math.max(-0.7, Math.min(0.7, wrap(Math.atan2(p.x - group.position.x, p.z - group.position.z) - group.rotation.y) * 0.6)); },
    faceTo(/** @type {XZ | null} */ p) { if (p) drawn.head.rotation.y = Math.max(-0.7, Math.min(0.7, wrap(Math.atan2(p.x - group.position.x, p.z - group.position.z) - group.rotation.y) * 0.6)); },
    walkTo() {}, sit() {}, call() {}, act() {},
    update() {},
    dispose() { if (disposed) return; disposed = true; group.parent?.remove(group); group.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); m.geometry?.dispose?.(); }); },
  };
}

// The sneak step's watcher is a step actor and step actors are freed when the step ends; the bear lives in the cast. So the watcher gets a stand-in that hands everything to the cast's bear and frees nothing.
function makeWard(/** @type {JobActorCtx} */ _ctx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  return {
    group: base.group, voice: 'call',
    lookAt: (/** @type {XZ} */ q) => base.lookAt?.(q), faceTo: (/** @type {XZ} */ q) => base.faceTo?.(q), walkTo: () => {},
    update() {}, dispose() {},
  };
}

// ---- the finishes ------------------------------------------------------------------------------------------------------------------
/** A finish: a twinkle where the job ended and a soft sound or two, about `len` seconds. */
function ending(/** @type {string} */ name, /** @type {XZ & { y?: number }} */ spot, /** @type {number} */ len, /** @type {string} */ sound, /** @type {XZ} */ voiceAt) {
  return function make(/** @type {EndingCtx} */ ctx) {
    const { session, cues, sparkle } = ctx;
    let t = 0, sounded = false;
    return {
      update(/** @type {number} */ dt) {
        t += dt;
        sparkle.show(name, { x: spot.x, y: (spot.y ?? 0) + 1, z: spot.z });
        if (!sounded && t > 0.4) { sounded = true; cues?.play(sound, session.cat.position, { loop: false, volume: 0.6 }); cues?.play('call', voiceAt, { loop: false, volume: 0.4 }); }
        return t >= len;
      },
      dispose() { sparkle.hide(name); },
    };
  };
}

let registered = false;
export function registerGraniteActs() {
  if (registered) return;
  registered = true;
  registerActor('granite-wick', (c, o) => makePika(c, o, 'wick'));
  registerActor('granite-tuft', (c, o) => makePika(c, o, 'tuft'));
  registerActor('granite-bear', makeBear);
  registerActor('granite-ward', makeWard);
  registerEnding('granite-snack', ending('granite-snack', LOCKER_AT, 2.4, 'chime', SNACK_PATH[0])); // the lid shuts with a small pika inside
  registerEnding('granite-fish', ending('granite-fish', { x: -22.4, z: 12.2 }, 2.4, 'chime', { x: -24, z: 13.6 })); // supper at the camp
  registerEnding('granite-hay', ending('granite-hay', HAY_BOX, 2.2, 'chime', HAY_BOX)); // the hay in the pikas' box
}
