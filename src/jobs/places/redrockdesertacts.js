// =============================================================================
// PLACE JOBS, RED ROCK DESERT: ACTORS, STEP EFFECTS AND FINISH SCENES (lazy jobs chunk only). registerRedrockdesertActs() is called once, from redrockdesert.js.
// A young roadrunner and a young wren (the life's own drawings, world/redrockdesertlife.js drawCritter: the named Skitter and the life's wren are the story's, so these are other, younger ones), three little
// cairns beside the roadrunner's dash, the little stone window at the slot's end, the water in the east potholes (a step effect), and the four finishes. No text anywhere: every effect is a picture or a sound.
// Animals only: nothing is hunted, scared or fed. Reduced motion: no hop, the sparkles hold steady.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { THREE } from '../tools.js';
import { drawCritter, jobShapes } from '../../world/redrockdesertlife.js';
import { CAIRNS, RUN_END, BANK_DROP, WINDOW_AT, POOLS_WHERE, POOL_DISHES } from './redrockdesertdata.js';
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const TURN = 5; // rad/s
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + 2 * Math.PI : a - Math.PI; };
const ARCH_LIFT = 0.04, FOOT_Y = 0; // the little window's arch rests a touch above its feet (local offsets inside its group, which is placed on the ground)
const lit = jobShapes.clay;
const dispose = (/** @type {import('three').Group} */ group) => { group.parent?.remove(group); group.traverse((/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); m.geometry?.dispose?.(); }); };

// ---- a young bird (the roadrunner or the wren) ------------------------------------------------------------------------------------------------
// The life's drawing, in a group that stands where it is put, walks where it is told (the follow mover tells it every frame), faces the way it goes and bobs a little when it calls.
function makeBird(/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts, /** @type {'roadrunner' | 'wren'} */ kind) {
  const s = drawCritter(kind), mat = jobShapes.clay(0xffffff); mat.vertexColors = true;
  const group = new THREE.Group(), root = new THREE.Group();
  group.name = `redrockdesert-${kind}`;
  root.scale.setScalar(s.size);
  root.add(new THREE.Mesh(s.body, mat));
  const head = new THREE.Mesh(s.head, mat); head.position.fromArray(s.neck); root.add(head);
  const tail = new THREE.Mesh(s.tail, mat); tail.position.fromArray(s.root); root.add(tail);
  group.add(root);
  group.userData.noMerge = true;
  const at = opts.at ?? { x: 0, z: 0 };
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
  group.position.set(at.x ?? 0, ground(at.x ?? 0, at.z ?? 0), at.z ?? 0);
  group.rotation.y = (opts.yaw ?? 0) + Math.PI; // the drawing faces +z at yaw 0; the job's yaw is the cat models' (-z)
  ctx?.scene?.add(group);
  const reduced = !!ctx?.reducedMotion;
  let dest = /** @type {XZ | null} */ (null), speed = 1.4, callT = 0, t = 0, goalYaw = /** @type {number | null} */ (null), done = false, moving = 0;
  const actor = {
    group, voice: 'call',
    lookAt(/** @type {XZ | null} */ p) { if (p) actor.faceTo(p); },
    faceTo(/** @type {XZ | null} */ p) { if (p) goalYaw = Math.atan2(p.x - group.position.x, p.z - group.position.z); },
    walkTo(/** @type {XZ} */ p, sp = 1.4) { dest = { x: p.x, z: p.z }; speed = sp; },
    sit() { dest = null; },
    call() { callT = 0.7; },
    act(/** @type {string} */ a) { if (a === 'call') actor.call(); },
    update(/** @type {number} */ dt) {
      if (done) return;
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
      tail.rotation.y = reduced ? 0 : Math.sin(t * (moving > 0 ? 8 : 1.4)) * 0.2;
      p.y = ground(p.x, p.z) + (reduced ? 0 : (moving > 0 ? 0.03 * Math.abs(Math.sin(t * 10)) : 0) + (callT > 0 ? 0.08 * Math.sin((1 - callT / 0.7) * Math.PI) : 0));
    },
    dispose() { if (done) return; done = true; dispose(group); mat.dispose(); },
  };
  return actor;
}

// ---- three little cairns, and the little stone window: still pieces of the job's cast (an actor that stands and does nothing) ------------------------------------
/** @param {string} name @param {(g: import('three').Group) => void} draw */
function stillPiece(name, draw) {
  return (/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) => {
    const group = new THREE.Group(), at = opts.at ?? { x: 0, z: 0 };
    group.name = name;
    group.userData.noMerge = true;
    draw(group);
    group.position.set(at.x ?? 0, ctx?.groundY ? ctx.groundY(at.x ?? 0, at.z ?? 0) : 0, at.z ?? 0);
    ctx?.scene?.add(group);
    let done = false;
    return { group, voice: 'call', lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {}, update() {}, dispose() { if (done) return; done = true; dispose(group); } };
  };
}
const cairn = stillPiece('redrockdesert-cairn', (g) => {
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(jobShapes.stone(0.34 - k * 0.08, 0.42 - k * 0.08, 0.2, 7), lit(0xb98862 + k * 0x050505)); m.position.y = 0.1 + k * 0.2; m.rotation.y = k; g.add(m); }
});
const littleWindow = stillPiece('redrockdesert-window', (g) => {
  const m = lit(0xa8503a);
  const arch = new THREE.Mesh(jobShapes.halfRing(0.5, 0.13), m); arch.position.y = ARCH_LIFT; g.add(arch);
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(jobShapes.stone(0.13, 0.15, 0.12, 6), m); f.position.set(sx * 0.5, FOOT_Y, 0); g.add(f); }
});

// ---- step effect: the east potholes shine (the pools job fills them: it is "after the rain") --------------------------------------------------------------------
/** @type {import('../../types/jobs.js').StepFx<{ k: JobKit, group: import('three').Group, mat: import('three').MeshBasicMaterial }>} */
const poolsFill = {
  enter(/** @type {JobKit} */ k) {
    const group = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x5d9fc0, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
    group.name = 'redrockdesert-pools-water';
    group.userData.noMerge = true;
    for (const d of POOL_DISHES) { const m = new THREE.Mesh(jobShapes.dish(0.85, 10), mat); m.rotation.x = -Math.PI / 2; m.position.set(d.x, k.groundY(d.x, d.z) + 0.09, d.z); group.add(m); }
    k.scene.add(group);
    return { k, group, mat };
  },
  update() {},
  exit(f) { dispose(f.group); f.mat.dispose(); },
};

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
export function registerRedrockdesertActs() {
  if (registered) return;
  registered = true;
  registerActor('redrockdesert-runner', (c, o) => makeBird(c, o, 'roadrunner'));
  registerActor('redrockdesert-wren', (c, o) => makeBird(c, o, 'wren'));
  registerActor('redrockdesert-cairn', cairn);
  registerActor('redrockdesert-window', littleWindow);
  registerStepFx('redrockdesert-pools', poolsFill);
  registerEnding('redrockdesert-run', ending('redrockdesert-run', RUN_END, 2.2, 'chime', CAIRNS[2]));
  registerEnding('redrockdesert-wash', ending('redrockdesert-wash', BANK_DROP, 2.2, 'chime', BANK_DROP));
  registerEnding('redrockdesert-window', ending('redrockdesert-window', WINDOW_AT, 2.4, 'chime', WINDOW_AT));
  registerEnding('redrockdesert-pools', ending('redrockdesert-pools', POOLS_WHERE, 2.4, 'chime', POOLS_WHERE));
}
