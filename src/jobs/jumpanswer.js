// =============================================================================
// PLACE JOBS: "JUMP!", THE ANSWER TO A PRESS BELOW A HIGH TARGET. Lazy jobs chunk only.
// A reach step that wants her up high (a boulder, a roof, a branch) gave nothing back to E beside it, so nobody knew to jump (the lighthouse ledge, 2026-12-10).
// Now: she looks up, a dotted hop arc and a paw mark show on the perch to jump to, and game/tips.js says the hint line that names the jump control
// (the words live there: no job file touches a text surface). Where a jump from here or from beside the perch would not climb, nothing is said.
// =============================================================================
import { bestPerch, fenceRunning, perchAllowed } from '../climbing.js';
import { placeBudget } from '../placephysics.js';
import { FLAT_GROUND } from '../ground.js';
import { bus } from '../events.js';
import { THREE } from './tools.js';
/** @typedef {import('../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../types/jobs.js').JobSession} JobSession */
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */

export const BESIDE = 3; // metres past the step's own circle a press still counts as "beside it"
export const SHOW_SECONDS = 4;
const SLACK = 0.3; // kinds.js reach: this far under where.y is high enough
const DOTS = 7;
const COLOR = 0xffd23f;

/** @typedef {{ perchY?: number, canFloat?: boolean } | null | undefined} Climber */
/** @typedef {{ x: number, y: number, z: number, requires?: string }} Spot */
/** @typedef {JobSession & { areaId?: string, areaData?: { perches?: Spot[] }, ground?: { flat?: boolean, y: (x: number, z: number) => number } | null, traversal?: { pressKind?: (a: object) => unknown } | null }} Jumper */

// -> null (no jump would help: she is high enough, far off, or it is a walk), or { kind: 'jump' | 'float', to: { x, y, z } } (y in the world).
export function jumpAnswer(/** @type {JobStep | null | undefined} */ step, /** @type {Jumper} */ session, /** @type {Climber} */ player, /** @type {unknown} */ state) {
  const w = step?.kind === 'reach' ? step.where : null;
  if (!w || !Number.isFinite(w.y)) return null;
  const cat = session.cat.position, top = /** @type {number} */ (w.y) - SLACK;
  const far = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ r) => Math.hypot(p.x - w.x, p.z - w.z) > r;
  if (cat.y >= top || far(cat, (w.r ?? 0) + BESIDE)) return null;
  if (player?.canFloat) return { kind: 'float', to: { x: w.x, y: /** @type {number} */ (w.y), z: w.z } };
  const ground = session.ground ?? FLAT_GROUND;
  const groundAt = (/** @type {{ x: number, z: number }} */ p) => (ground.flat ? 0 : ground.y(p.x, p.z));
  const at = (/** @type {{ x: number, y: number, z: number }} */ p) => ({ kind: /** @type {const} */ ('jump'), to: { x: p.x, y: groundAt(p) + p.y, z: p.z } });
  const budget = placeBudget(state, session.areaId ?? '');
  const perches = session.areaData?.perches ?? [];
  // the perch the step is about, when it is one hop up from where she stands (close enough or not yet: the mark says where to go)
  const goal = perches.find((p) => perchAllowed(p, state) && !far(p, (w.r ?? 0) + 0.5) && groundAt(p) + p.y >= top && groundAt(p) + p.y - cat.y <= budget.climb);
  if (goal) return at(goal);
  // too high for one hop: the very hop a press of the jump button would make from here, up the chain toward it
  const next = bestPerch(perches, cat, player?.perchY ?? 0, session.perched, budget, { fenceRun: fenceRunning(state), state, ground });
  if (next && groundAt(next) + next.y > cat.y + 0.05 && !far(next, (w.r ?? 0) + BESIDE)) return at(next);
  return session.traversal?.pressKind?.({ cat: session.cat, player, session }) === 'climb' ? at({ x: w.x, y: /** @type {number} */ (w.y) - groundAt(w), z: w.z }) : null;
}

// A flat disc of radius 1, facing up and down.
function disc(/** @type {number} */ n) {
  const at = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    at.set([0, 0, 0, Math.cos(b), 0, Math.sin(b), Math.cos(a), 0, Math.sin(a)], i * 9);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  return g;
}

// The paw mark on the perch and the dotted arc to it. Drawn over everything (depthTest off): a rock's own bumps stand above its perch height.
function buildMark(/** @type {{ x: number, y: number, z: number }} */ from, /** @type {{ x: number, y: number, z: number }} */ to) {
  const group = new THREE.Group();
  group.name = 'jump-mark';
  const mat = new THREE.MeshBasicMaterial({ color: COLOR, depthTest: false, transparent: true, side: THREE.DoubleSide });
  const dot = disc(12); // (the walk hands the job chunk only a few of three's classes: no CircleGeometry)
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {InstanceType<typeof THREE.Object3D>} */ into) => {
    const m = new THREE.Mesh(dot, mat);
    m.position.set(x, y, z); m.scale.setScalar(r); m.renderOrder = 20;
    into.add(m);
  };
  const paw = new THREE.Group();
  paw.position.set(to.x, to.y + 0.08, to.z);
  paw.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // toes away from her
  put(0, 0, 0.05, 0.14, paw);
  for (const [x, z] of [[-0.17, -0.1], [-0.06, -0.19], [0.06, -0.19], [0.17, -0.1]]) put(x, 0, z, 0.055, paw);
  group.add(paw);
  const lift = 0.45 + Math.max(0, to.y - from.y) * 0.25;
  for (let i = 1; i <= DOTS; i++) {
    const u = i / (DOTS + 1);
    put(from.x + (to.x - from.x) * u, from.y + 0.35 + (to.y - from.y - 0.25) * u + lift * Math.sin(u * Math.PI), from.z + (to.z - from.z) * u, 0.07, group);
  }
  return { group, paw, dispose() { group.removeFromParent(); dot.dispose(); mat.dispose(); } };
}

// press(step): answer an E press (-> whether it did). update(dt): the mark's pulse, and its end (time up, or she is up there). clear(): the step left.
export function createJumpAnswer(/** @type {{ session: JobSession, scene: import('three').Scene, player?: Climber, state?: () => unknown, reduced?: boolean, now: () => number }} */ { session, scene, player, state, reduced, now }) {
  let mark = /** @type {ReturnType<typeof buildMark> | null} */ (null), left = 0, top = 0, t = 0;
  function clear() {
    if (!mark) return;
    mark.dispose(); mark = null;
    bus.emit('tip:answer', null);
  }
  return {
    clear,
    press(/** @type {JobStep | null | undefined} */ step) {
      const a = jumpAnswer(step, session, player, state?.());
      if (!a) return false;
      mark?.dispose();
      mark = buildMark(session.cat.position, a.to);
      scene.add(mark.group);
      left = SHOW_SECONDS; t = 0; top = /** @type {number} */ (step?.where.y) - SLACK;
      session.sniffTime = 0; // the press's nose-down gives way: she looks UP
      session.notice = { at: { x: a.to.x, y: a.to.y + 0.4, z: a.to.z }, until: now() + 2, kind: 'perk' };
      bus.emit('tip:answer', { id: a.kind });
      return true;
    },
    update(/** @type {number} */ dt) {
      if (!mark) return;
      left -= dt; t += dt;
      if (!reduced) mark.paw.scale.setScalar(1 + 0.18 * Math.sin(t * 6));
      if (left <= 0 || session.cat.position.y >= top) clear();
    },
  };
}
