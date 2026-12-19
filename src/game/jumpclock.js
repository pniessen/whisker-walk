// The jump's clock for her own cat (cat jump round 1): how far through the pounce's air window, or the
// landing beat, she is this frame, 0 .. 1, for the jump's poses (cat/jumppose.js). LOOK ONLY: it reads
// the session's timers and the traversal's progress and writes nothing any rule reads; its one bit of
// memory is on the cat's userData. Every kind of jump goes through it:
//   * a pounce (s.pounceTime, set to the arc's time at the press) and a perch climb drawn as a jump
//     (s.climbT, the climb arc's duration): the window's length is what was left on its first frame,
//     plus that frame;
//   * the landing beat after them (s.landTime, 0.12 s) the same way;
//   * a traversal hop's air (s.traversal.progress, the arc's own parameter) and its landing (timed
//     here over TRAVERSAL_LAND, about a hop's landing; traversal.js HOP, not imported to keep it lazy).
// Round 2: the clock also keeps the jump's KIND (up, across or down: cat/jumppose.js jumpKind, from the
// traversal's hop or the perch climb's arc), which picks the poses; and partner cats get a clock too
// (partnerJump below, cat/jumppose.js partnerStep). Under reduced motion her pounce stays on the ground
// (player.js FLAT_POUNCE_ARC), so its air holds the reach instead of the take-off and touchdown poses.
// Landing round 1: the clock also measures her fall and times her landing's give, beat and recovery (cat/jumppose.js landStep).
// The jump's poses (and the kinds) load after start-up, on the first call here (until then the old poses).
import { setJumpPose } from '../cat/animator.js';

export const TRAVERSAL_LAND = 0.2;
let lazy = /** @type {null | typeof import('../cat/jumppose.js')} */ (null), loading = /** @type {Promise<unknown> | null} */ (null);
/** The jump's poses, loaded (once). @returns {Promise<unknown>} */
export const loadJumpPoses = () => (loading ??= import('../cat/jumppose.js').then((m) => { lazy = m; setJumpPose(m.poseJump, m.landGive); }, () => {})); // offline: the old poses stay
/** The jump's poses once loaded, else null (traversalrun.js: the look over the edge). */
export const jumpPoses = () => lazy;

const clockOf = (/** @type {import('three').Object3D} */ cat) => (cat.userData.jumpClock ??= { pose: '', len: 0, el: 0, kind: '', drawn: '', lift: 0, fall: 0, tau: -1, T: 0, depth: 1, lk: '', k0: 0 });

/** @param {import('three').Object3D} cat @param {{ pounceTime?: number, climbT?: number, leapArc?: { dx: number, dy: number, dz: number, apex?: number } | null, landTime?: number, reducedMotion?: boolean, traversal?: { pose?: string | null, progress?: number, hop?: { kind: string, dy: number, dist: number, apex?: number } | null } | null }} s @param {string} pose @param {number} dt @param {{ climbArc?: { dx: number, dy: number, dz: number, apex?: number } | null, hopY?: number }} [player] @returns {number | undefined} */
export function jumpProgress(cat, s, pose, dt, player) {
  loadJumpPoses();
  const clock = clockOf(cat), landing = lazy?.landStep(clock, s, pose, dt, player); // the landing's give (landing round 1)
  if (pose !== 'pounce' && pose !== 'land') { clock.pose = ''; clock.kind = ''; return undefined; }
  const hop = s.traversal?.pose === pose ? s.traversal : null;
  if (hop && pose === 'pounce') { clock.pose = pose; clock.kind = hop.hop && lazy ? lazy.hopKind(hop.hop) : ''; return hop.progress; }
  const step = dt > 0 ? dt : 0;
  if (clock.pose !== pose) {
    if (pose === 'pounce') clock.kind = s.climbT && lazy ? lazy.arcKind(s.leapArc ?? player?.climbArc) : '';
    clock.pose = pose;
    clock.el = 0;
    clock.len = hop ? TRAVERSAL_LAND : (pose === 'pounce' ? Math.max(s.pounceTime ?? 0, s.climbT ?? 0) : (s.landTime ?? 0)) + step;
  } else {
    clock.el += step;
  }
  if (pose === 'pounce' && s.reducedMotion && !hop && !((s.climbT ?? 0) > 0)) return undefined; // flat: the reach, held
  return landing ?? (clock.len > 0 ? Math.min(1, clock.el / clock.len) : undefined);
}

// A partner's jump (remotecats.js: co-walk, remote and couch cats; cat/jumppose.js partnerStep). It leaves on
// the cat's clock `drawn` (the pose to draw) and `lift` (a remote cat's hop); until the poses load, the wire's.
/** @param {import('three').Object3D} cat @param {string} pose @param {number} dt @param {number} rise @param {boolean} lifts @param {boolean} reducedMotion @returns {number | undefined} */
export function partnerJump(cat, pose, dt, rise, lifts, reducedMotion) {
  loadJumpPoses();
  const clock = clockOf(cat);
  if (lazy) return lazy.partnerStep(clock, pose, dt, rise, lifts, reducedMotion);
  clock.drawn = pose; clock.lift = 0;
  return undefined;
}
