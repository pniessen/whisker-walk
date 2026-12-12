// =============================================================================
// PLACE JOBS, THE GORGE: WHAT THE GLITTER AND TOY JOBS DRAW (lazy jobs chunk only). Three job crystals in the Glitter Cave, each its own colour; the toy mouse bobbing down the stream (the
// shared drifting-toy prop, walked by the follow step); and a kitten's paw waving over the Wide Ledge. No static geometry: actors only, gone with the job. No shadows, no words.
// =============================================================================
import { driftToy } from '../props.js';
import { createAdoptActor } from '../actors.js';
import { ringGeo } from '../fx.js';
import { boxGeo, spindleGeo } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
function freeAll(/** @type {import('three').Object3D} */ root) {
  root.parent?.remove(root);
  root.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {{ dispose?: () => void }[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}

// ---- the crystals ---------------------------------------------------------------------------------------------------------------------------
export const CRYSTAL_DIM = 0.4;
// A cluster of three pointed crystals in one colour. light(on): bright and bigger, or dim. -> a minimal actor
export function makeCrystal(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const { at, color } = opts;
  const group = new THREE.Group();
  group.name = 'gorge-crystal';
  group.userData.noMerge = true;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: CRYSTAL_DIM });
  for (const [x, z, h, tilt] of [[0, 0, 0.75, 0], [0.22, 0.08, 0.5, -0.35], [-0.2, 0.1, 0.42, 0.4]]) {
    const m = new THREE.Mesh(spindleGeo(h, 0.12, 0.12, 5), mat);
    m.rotation.z = Math.PI / 2 + tilt;
    m.position.set(x, h / 2, z);
    m.castShadow = false;
    m.userData.noCast = true;
    group.add(m);
  }
  group.position.set(at.x, gy(actorCtx, at.x, at.z), at.z);
  actorCtx?.scene?.add(group);
  let lit = false, disposed = false;
  return {
    group,
    get lit() { return lit; },
    light(/** @type {boolean} */ on) { lit = !!on; mat.opacity = lit ? 1 : CRYSTAL_DIM; group.scale.setScalar(lit ? 1.5 : 1); },
    update() {},
    dispose() { if (disposed) return; disposed = true; freeAll(group); },
  };
}

// ---- the bobbing toy mouse -------------------------------------------------------------------------------------------------------------------
export const BOB_Y = 0.1; // over the stream's surface
const TOY_SCALE = 1.7;
const RIPPLE_Y = 0.045; // just over the water (its surface is at 0.03)
// This job's toy is a fat felt mouse with big ears and a thick pink tail that curls up, on the stream and in her mouth alike: laid over the shared item mesh
// (nose +x, in that mesh's own units, lifted by LIE as the drifting prop is). In her mouth the long tail puts the body well out to one side of her head.
const LIE = 0.03;
function dressToy(/** @type {import('three').Object3D} */ mesh) {
  const add = (/** @type {string} */ name, /** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    const m = new THREE.Mesh(geo, litMaterial(color));
    m.name = name;
    m.position.set(x, y + LIE, z);
    m.castShadow = false;
    m.userData.noCast = true;
    mesh.add(m);
  };
  add('toy-body', spindleGeo(0.095, 0.055, 0.05, 8), 0xc3cbdc, 0, 0, 0); // pale felt: it parts from the grey stepping stones
  for (const z of [-0.022, 0.022]) add('toy-ear', boxGeo(0.01, 0.03, 0.024), 0xff9fc8, 0.012, 0.032, z);
  for (const z of [-0.022, 0.022]) add('toy-eye', boxGeo(0.009, 0.009, 0.006), 0x222222, 0.027, 0.008, z);
  add('toy-nose', boxGeo(0.01, 0.012, 0.012), 0xff7fb0, 0.048, 0, 0);
  add('toy-tail', boxGeo(0.12, 0.018, 0.018), 0xff7fb0, -0.1, 0, 0);
  add('toy-tail-tip', boxGeo(0.018, 0.055, 0.018), 0xff7fb0, -0.151, 0.03, 0);
}
// The same toy as the thing to pick up (step 4): the item the job's carry step made, dressed once and drawn at the stream toy's size.
export function plumpItem(/** @type {import('three').Object3D} */ mesh) {
  if (mesh.userData.plump) return;
  mesh.userData.plump = true;
  mesh.traverse((o) => { /** @type {import('three').Mesh} */ (o).geometry?.translate(0, LIE, 0); });
  dressToy(mesh);
  mesh.scale.multiplyScalar(TOY_SCALE);
}
// The toy mouse on the water, with a long pink tail and a pale ripple round it, adopted so that the follow step's mover walks it downstream; it bobs, and spins while it is swirled to the far side.
export function makeToy(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const { at, farX } = opts;
  const { group } = driftToy('toymouse', [{ x: at.x, z: at.z }]);
  group.name = 'gorge-toy';
  group.scale.setScalar(TOY_SCALE);
  const toy = group.children[0]; // the item mesh: it bobs and rocks inside the group, so the ripple stays flat on the water
  dressToy(toy);
  const ripple = new THREE.Mesh(ringGeo(0.55 / TOY_SCALE, 0.68 / TOY_SCALE, 28),
    new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.85, depthWrite: false, side: 2 })); // (both sides)
  ripple.name = 'toy-ripple';
  ripple.position.y = (RIPPLE_Y - BOB_Y) / TOY_SCALE;
  ripple.renderOrder = 2;
  ripple.userData.noCast = true;
  group.add(ripple);
  group.position.set(at.x, BOB_Y, at.z);
  group.rotation.y = -Math.PI / 2; // nose (+x) downstream (+z)
  actorCtx?.scene?.add(group);
  const a = createAdoptActor(actorCtx, { find: () => group });
  if (!a) return null;
  const reduced = !!actorCtx?.reducedMotion;
  const upd = a.update, free = a.dispose;
  let t = 0, gone = false;
  a.update = (dt) => {
    t += dt;
    upd(dt);
    group.position.y = BOB_Y;
    toy.position.y = reduced ? 0 : (0.035 / TOY_SCALE) * Math.sin(t * 3);
    toy.rotation.z = reduced ? 0 : 0.15 * Math.sin(t * 2.1);
    ripple.scale.setScalar(reduced ? 1 : 1 + 0.12 * Math.sin(t * 2.5));
    if (!reduced && group.position.x < /** @type {NonNullable<typeof farX>} */ (farX)) group.rotation.y += 7 * dt; // spun out to the far bank
  };
  a.dispose = () => {
    if (gone) return;
    gone = true;
    free();
    group.userData.dispose(); // the shared prop's own free (the tail with it)
  };
  return a;
}

// ---- the paw over the ledge -------------------------------------------------------------------------------------------------------------------
// A ginger paw (drawn big) with three round toes and pink pads, turned to the finish's look up at it, waving. -> { group, update(t), dispose() }
const PAW_SIZE = 1.5, PAW_TURN = -0.62; // (radians: its pads, on -x, face south-west, where the camera is)
export function buildPaw(/** @type {import('three').Scene} */ scene, /** @type {JobPoint} */ at, { reduced = false } = {}) {
  const group = new THREE.Group();
  group.name = 'gorge-paw';
  group.userData.noMerge = true;
  const arm = new THREE.Group();
  const add = (/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const m = new THREE.Mesh(geo, litMaterial(color)); m.position.set(x, y, z); m.castShadow = false; m.userData.noCast = true; arm.add(m); };
  add(boxGeo(0.2, 0.7, 0.2), 0xd9925a, 0, 0.35, 0);
  add(boxGeo(0.34, 0.26, 0.28), 0xf6e6d0, 0, 0.8, 0);
  add(boxGeo(0.04, 0.13, 0.18), 0xff7fb0, -0.18, 0.75, 0); // the big pad
  for (const z of [-0.11, 0, 0.11]) {
    add(boxGeo(0.24, 0.12, 0.09), 0xf6e6d0, 0, 0.97, z); // a toe
    add(boxGeo(0.04, 0.08, 0.065), 0xff7fb0, -0.13, 0.97, z); // its pad
  }
  group.add(arm);
  group.position.set(at.x, /** @type {number} */ (at.y), at.z);
  group.rotation.y = PAW_TURN;
  group.scale.setScalar(PAW_SIZE);
  scene.add(group);
  return {
    group,
    update(/** @type {number} */ t) { arm.rotation.x = reduced ? 0 : 0.45 * Math.sin(t * 6); },
    dispose() { freeAll(group); },
  };
}
