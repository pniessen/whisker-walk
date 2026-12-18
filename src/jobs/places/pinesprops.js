// =============================================================================
// PLACE JOBS, THE PINES: WHAT THE OWL AND FROG JOBS DRAW (lazy jobs chunk only). The owl on its branch (the shared small bird, pale, with big round sleepy eyes), the feather it
// dropped, and the job's own frog (the game's frog, drawn bigger, which hops as it moves). No static geometry: every one is an actor, gone with the job. No shadows, no words.
// =============================================================================
import { birdVariant } from '../props.js';
import { createCritterActor } from '../actors.js';
import { boxGeo, spindleGeo } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { OWL_SCALE, BRANCH_H, TRUNK, STONE_TOP, ON_STONE_R, STONE_PERCH } from './pinesdata.js';
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */

const TAU = Math.PI * 2;
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);

function mesh(/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, at = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, litMaterial(color));
  m.position.set(at[0], at[1], at[2]);
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}
function freeAll(/** @type {import('three').Object3D} */ root) {
  root.parent?.remove(root);
  root.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {{ dispose?: () => void }[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}

// ---- the owl ------------------------------------------------------------------------------------------------------------------------------
export const OWL_TURN = 2.2; // rad/s: slow
const LEAN = 0.3; // the chin lift
const BLINK_EVERY = 3.4, BLINK_FOR = 0.35;
// The group stands on the ground under the perch (the watcher's cone and the call rings are there); the bird turns on its branch above. A watcher's actor: faceTo / lookAt a point
// turns it (a raised point lifts its chin: the tell). -> the actor API
export function makeOwl(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const at = opts.at;
  const reduced = !!actorCtx?.reducedMotion;
  const group = new THREE.Group();
  group.name = 'pines-owl';
  group.userData.noMerge = true;
  const len = Math.hypot(TRUNK.x - at.x, TRUNK.z - at.z);
  const branch = mesh(boxGeo(len + 0.35, 0.09, 0.13), 0x6b4a32, [(TRUNK.x - at.x) / 2, BRANCH_H - 0.05, (TRUNK.z - at.z) / 2]);
  branch.rotation.y = Math.atan2(-(TRUNK.z - at.z), TRUNK.x - at.x);
  const bird = birdVariant({ body: 0xa89478, belly: 0xe6d8bc, pale: true, scale: OWL_SCALE });
  bird.position.y = BRANCH_H;
  bird.rotation.order = 'YXZ';
  const lids = /** @type {import('three').Object3D[]} */ ([]);
  for (const s of [-1, 1]) { // big round eyes (bird units: the head is at y 0.165, z -0.075), a lid over each, two soft ear tufts
    bird.add(mesh(boxGeo(0.03, 0.03, 0.006), 0xf2c94c, [s * 0.02, 0.176, -0.119]));
    bird.add(mesh(boxGeo(0.014, 0.016, 0.004), 0x1a1a1a, [s * 0.02, 0.176, -0.123]));
    const lid = mesh(boxGeo(0.032, 0.016, 0.004), 0xc9b89a, [s * 0.02, 0.188, -0.127]);
    lids.push(lid);
    bird.add(lid);
    bird.add(mesh(boxGeo(0.014, 0.035, 0.014), 0x8a7458, [s * 0.032, 0.212, -0.07]));
  }
  group.add(branch, bird);
  group.position.set(at.x, gy(actorCtx, at.x, at.z), at.z);
  actorCtx?.scene?.add(group);
  let goal = /** @type {number} */ (opts.yaw ?? 0), lean = 0, t = 0, hoot = 0, disposed = false;
  bird.rotation.y = goal;
  const face = (/** @type {{ x: number, y?: number, z: number } | null} */ p) => {
    if (!p) return;
    goal = Math.atan2(p.x - group.position.x, p.z - group.position.z) + Math.PI; // the model faces -z
    lean = Math.max(0, Math.min(1, ((p.y ?? 1) - 1) / 1.2));
    if (reduced) { bird.rotation.y = goal; bird.rotation.x = lean * LEAN; }
  };
  return {
    group, bird, lids, voice: 'call',
    faceTo: face, lookAt: face,
    walkTo() {}, sit() {},
    call() { hoot = 0.8; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'shoo' || a === 'hop') hoot = 0.8; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      hoot = Math.max(0, hoot - dt);
      if (!reduced) {
        const d = wrap(goal - bird.rotation.y), most = OWL_TURN * dt;
        bird.rotation.y += Math.abs(d) <= most ? d : Math.sign(d) * most;
        bird.rotation.x += (lean * LEAN - bird.rotation.x) * Math.min(1, 5 * dt);
        bird.position.y = BRANCH_H + (hoot > 0 ? 0.04 * Math.abs(Math.sin(hoot * 9)) : 0); // a little bob as it hoots
      }
      // a slow sleepy blink (half closed under reduced motion)
      const shut = reduced ? 0.5 : t % BLINK_EVERY < BLINK_FOR ? 1 : 0.25;
      for (const lid of lids) { lid.scale.y = 0.4 + shut * 1.6; lid.position.y = 0.19 - shut * 0.01; }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      bird.userData.dispose?.();
      freeAll(group);
    },
  };
}

// ---- the feather ----------------------------------------------------------------------------------------------------------------------------
// Pale, with a dark quill and a banded tip, big enough to glint on the dark needles. Lies flat; origin at its middle.
export function featherMesh() {
  const g = new THREE.Group();
  g.name = 'pines-feather';
  g.scale.setScalar(4);
  g.add(mesh(spindleGeo(0.17, 0.006, 0.032, 6), 0xf4ecd8));
  g.add(mesh(boxGeo(0.2, 0.006, 0.005), 0x6b5a48, [-0.012, 0.007, 0]));
  for (const x of [0.02, 0.048]) g.add(mesh(boxGeo(0.012, 0.004, 0.045), 0xa8845a, [x, 0.006, 0]));
  return g;
}

// ---- the frog -------------------------------------------------------------------------------------------------------------------------------
const HOP_H = 0.22;
// The game's frog three times the size, a yellow throat, hopping as it goes. On the low Frog Stone it sits on top of it (the stone is a perch, not ground).
export function makeFrog(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const { scale = 4.5, ...rest } = opts ?? {};
  const a = createCritterActor(actorCtx, { ...rest, type: 'frog' });
  a.group.name = 'pines-frog';
  a.group.scale.setScalar(scale);
  const throat = mesh(boxGeo(0.09, 0.03, 0.02), 0xe8e27a, [0, 0.045, -0.1]);
  a.group.add(throat);
  const reduced = !!actorCtx?.reducedMotion;
  const walk = a.walkTo.bind(a), upd = a.update.bind(a);
  const onStone = (/** @type {{ x: number, z: number }} */ p) => Math.hypot(p.x - STONE_PERCH.x, p.z - STONE_PERCH.z) <= ON_STONE_R;
  let to = /** @type {{ x: number, z: number } | null} */ (null), t = 0, lift = 0;
  if (onStone(a.group.position)) a.group.position.y = STONE_TOP;
  a.walkTo = (p, speed) => { to = { x: p.x, z: p.z }; walk(onStone(p) ? { x: p.x, y: STONE_TOP, z: p.z } : { x: p.x, z: p.z }, speed); };
  a.update = (dt) => {
    t += dt;
    a.group.position.y -= lift;
    upd(dt);
    if (to && Math.hypot(a.group.position.x - to.x, a.group.position.z - to.z) < 0.05) to = null;
    lift = to && !reduced ? HOP_H * Math.abs(Math.sin(t * 7)) : 0;
    a.group.position.y += lift;
  };
  return a;
}
