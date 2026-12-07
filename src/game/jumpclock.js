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
// The jump's poses load after start-up, on the first call here (until then the animator's old ones).
import { setJumpPose } from '../cat/animator.js';

export const TRAVERSAL_LAND = 0.2;
let asked = false;

/** @param {import('three').Object3D} cat @param {{ pounceTime?: number, climbT?: number, landTime?: number, traversal?: { pose?: string | null, progress?: number } | null }} s @param {string} pose @param {number} dt @returns {number | undefined} */
export function jumpProgress(cat, s, pose, dt) {
  if (!asked) { asked = true; import('../cat/jumppose.js').then((m) => setJumpPose(m.poseJump), () => {}); } // offline: the old poses stay
  const clock = (cat.userData.jumpClock ??= { pose: '', len: 0, el: 0 });
  if (pose !== 'pounce' && pose !== 'land') { clock.pose = ''; return undefined; }
  const hop = s.traversal?.pose === pose ? s.traversal : null;
  if (hop && pose === 'pounce') { clock.pose = pose; return hop.progress; }
  const step = dt > 0 ? dt : 0;
  if (clock.pose !== pose) {
    clock.pose = pose;
    clock.el = 0;
    clock.len = hop ? TRAVERSAL_LAND : (pose === 'pounce' ? Math.max(s.pounceTime ?? 0, s.climbT ?? 0) : (s.landTime ?? 0)) + step;
  } else {
    clock.el += step;
  }
  return clock.len > 0 ? Math.min(1, clock.el / clock.len) : undefined;
}
