// =============================================================================
// PLACE JOBS, TUMBLEFORD: ACTORS AND FINISH SCENES (lazy jobs chunk only). registerTumblefordActs() is called once, from tumbleford.js.
// A rolling tumbleweed and a little calf (the life's own shapes, world/tumblefordcritters.js; the life's calf is another one), the little rail pen, and the three finishes. No text anywhere: every effect is a
// picture or a sound. Animals only: nothing is hunted, scared or fed. Reduced motion: no bob, no roll.
// =============================================================================
import { registerActor } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { THREE } from '../tools.js';
import { weedShape, calfShapes } from '../../world/tumblefordcritters.js';
import { farmAnimalMaterial } from '../../farmmodels.js';
import { PEN_AT, CALF_HOME, MILK_DROP } from './tumblefordspots.js';
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const TURN = 5; // rad/s
const WEED_R = 0.5;
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + 2 * Math.PI : a - Math.PI; };
const dispose = (/** @type {import('three').Group} */ group) => { group.parent?.remove(group); group.traverse((/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); m.geometry?.dispose?.(); }); };

/**
 * A thing that stands where it is put and goes where the job's mover tells it. `draw` makes its pieces into `group` and returns what moves each frame.
 * @param {string} name @param {(group: import('three').Group, mats: import('three').Material[]) => ((moved: number, t: number) => void)} draw @param {boolean} turns
 */
function mover(name, draw, turns) {
  return (/** @type {JobActorCtx} */ ctx, /** @type {PlaceOpts} */ opts) => {
    const group = new THREE.Group(), mats = /** @type {import('three').Material[]} */ ([]);
    group.name = name;
    group.userData.noMerge = true;
    const animate = draw(group, mats);
    const at = opts.at ?? { x: 0, z: 0 };
    const ground = (/** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
    group.position.set(at.x ?? 0, ground(at.x ?? 0, at.z ?? 0), at.z ?? 0);
    group.rotation.y = (opts.yaw ?? 0) + Math.PI; // the drawings face +z at yaw 0; the job's yaw is the cat models' (-z)
    ctx?.scene?.add(group);
    const reduced = !!ctx?.reducedMotion;
    let dest = /** @type {XZ | null} */ (null), speed = 1.4, t = 0, goalYaw = /** @type {number | null} */ (null), done = false;
    const actor = {
      group, voice: 'call',
      lookAt(/** @type {XZ | null} */ p) { if (p) actor.faceTo(p); },
      faceTo(/** @type {XZ | null} */ p) { if (p && turns) goalYaw = Math.atan2(p.x - group.position.x, p.z - group.position.z); },
      walkTo(/** @type {XZ} */ p, sp = 1.4) { dest = { x: p.x, z: p.z }; speed = sp; },
      sit() { dest = null; },
      call() {},
      act() {},
      update(/** @type {number} */ dt) {
        if (done) return;
        t += dt;
        const p = group.position;
        let moved = 0;
        if (dest) {
          const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
          if (turns && d > 1e-6) goalYaw = Math.atan2(dest.x - p.x, dest.z - p.z);
          if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; moved = d; } else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; moved = most; }
        }
        if (goalYaw !== null) {
          const dy = wrap(goalYaw - group.rotation.y), most = TURN * dt;
          if (Math.abs(dy) <= most) { group.rotation.y = goalYaw; goalYaw = null; } else group.rotation.y += Math.sign(dy) * most;
        }
        p.y = ground(p.x, p.z);
        if (!reduced) animate(moved, t);
      },
      dispose() { if (done) return; done = true; dispose(group); for (const m of mats) m.dispose(); },
    };
    return actor;
  };
}

const weed = mover('tumbleford-job-weed', (g, mats) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  mats.push(m);
  const ball = new THREE.Mesh(weedShape(WEED_R), m);
  ball.position.y = WEED_R;
  g.add(ball);
  return (moved) => { ball.rotation.x += moved / WEED_R; };
}, true);

const calf = mover('tumbleford-job-calf', (g, mats) => {
  const m = farmAnimalMaterial(), S = calfShapes(m), root = new THREE.Group();
  mats.push(m);
  root.scale.setScalar(0.7);
  root.add(new THREE.Mesh(S.body, m));
  const head = new THREE.Mesh(S.head, m);
  head.position.copy(S.neckAt);
  root.add(head);
  g.add(root);
  return (moved, t) => { root.position.y = moved > 0 ? Math.abs(Math.sin(t * 9)) * 0.03 : 0; head.rotation.x = moved > 0 ? 0 : 0.1 + Math.sin(t * 1.3) * 0.08; };
}, true);

/** Three low rails round the back of the pen, open to the flats. */
const pen = mover('tumbleford-job-pen', (g, mats) => {
  const m = new THREE.MeshStandardMaterial({ color: 0xa68558, roughness: 0.9 });
  mats.push(m);
  const post = new THREE.CylinderGeometry(0.07, 0.08, 0.8, 6);
  for (const [x, z] of [[-1.2, -0.2], [-1.2, 1.2], [1.2, 1.2], [1.2, -0.2]]) { const o = new THREE.Mesh(post, m); o.position.set(x, 0.4, z); g.add(o); }
  for (const [x, z, w, d] of [[-1.2, 0.5, 0.08, 1.4], [0, 1.2, 2.4, 0.08], [1.2, 0.5, 0.08, 1.4]]) for (const y of [0.35, 0.65]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), m); o.position.set(x, y, z); g.add(o); }
  return () => {};
}, false);

/** A finish: a twinkle where the job ended and a soft sound or two, about `len` seconds. */
function ending(/** @type {string} */ name, /** @type {XZ} */ spot, /** @type {number} */ len) {
  return function make(/** @type {EndingCtx} */ ctx) {
    const { session, cues, sparkle } = ctx;
    let t = 0, sounded = false;
    return {
      update(/** @type {number} */ dt) {
        t += dt;
        sparkle.show(name, { x: spot.x, y: 1, z: spot.z });
        if (!sounded && t > 0.4) { sounded = true; cues?.play('chime', session.cat.position, { loop: false, volume: 0.6 }); cues?.play('call', spot, { loop: false, volume: 0.4 }); }
        return t >= len;
      },
      dispose() { sparkle.hide(name); },
    };
  };
}

let registered = false;
export function registerTumblefordActs() {
  if (registered) return;
  registered = true;
  registerActor('tumbleford-weed', weed);
  registerActor('tumbleford-calf', calf);
  registerActor('tumbleford-pen', pen);
  registerEnding('tumbleford-roundup', ending('tumbleford-roundup', PEN_AT, 2.4));
  registerEnding('tumbleford-calf', ending('tumbleford-calf', CALF_HOME, 2.2));
  registerEnding('tumbleford-milk', ending('tumbleford-milk', MILK_DROP, 2.2));
}
