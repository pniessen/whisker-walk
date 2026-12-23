// The goal places' Pillar itself (cuegoal.js fetches this with the flag on). At most one is in view: among the goal places the first to ask keeps it (a higher
// `rank` takes it over), and all of them step aside while another Pillar stands in the scene (a job's, a story's, an errand's) or while a job or story step is
// open (`busy`). The look is the shared builder's (cuemarks.js); nothing here sizes or colours it.
import { pillar } from './cuesigns.js';
import { coop } from './coopseam.js';

/** @typedef {import('./cuegoal.js').GoalScene} GoalScene @typedef {import('./cuegoal.js').GoalMark} GoalMark */
const OWN = 'goal';
// The tier tag (cuetier.js): a goal's "go here" is errand-level (class 2, the same as a running race's), the one next target (so it keeps full strength
// when it wins), and its own task, so an errand's or a job's take marks never share its slot.
/** @type {import('./cuemarks.js').HintTag} */
export const GOAL_TAG = Object.freeze({ cls: 2, task: 'goal', next: true });
/** @type {{ rank: number, scene: unknown } | null} */ let holder = null;

/** @param {GoalScene} scene @param {number} rank @returns {GoalMark} */
export function goalMarkNow(scene, rank) {
  const me = { rank, scene };
  let mark = /** @type {ReturnType<typeof pillar> | null} */ (null), said = /** @type {{ x: number, z: number } | null} */ (null);
  const release = () => { if (holder === me) holder = null; if (mark) mark.obj.visible = false; };
  const foreign = (/** @type {unknown} */ c) => { const o = /** @type {{ name?: string, visible?: boolean, userData?: { cueOwner?: string } }} */ (c); return o.name === 'cue:pillar' && o.visible && o.userData?.cueOwner !== OWN; }; // (made once: asked every frame)
  const other = () => !!scene.children?.some(foreign);
  return {
    get shown() { return !!mark?.obj.visible; },
    update(dt, at, cat, busy) {
      if (at) coop.goalAt = said = at; else if (said) { if (coop.goalAt === said) coop.goalAt = null; said = null; } // (couch play: which cat is at the place's goal, src/coop/lead.js)
      if (!at || busy || other()) return release();
      if (!holder || holder.scene !== scene || rank > holder.rank) holder = me;
      if (holder !== me) return release();
      if (!mark) { mark = pillar(at, { tag: GOAL_TAG }); mark.obj.userData.cueOwner = OWN; scene.add(mark.obj); }
      mark.obj.position.set(at.x, at.y ?? 0, at.z);
      mark.update(dt, cat ?? at);
    },
    dispose() { if (said && coop.goalAt === said) coop.goalAt = null; release(); mark?.dispose(); mark = null; },
  };
}
