// ONE BUTTON (the owner, 2026-12-10): when what the open step wants is up high or only a jump away, E does it, climb and all. -> { x, y, z, line, then? }
// for the walk's prompt (game/interactprompts.js shows `line`; game/interactactions.js doLift does it), or null when walking is enough.
// A lazy file (the job runner's chunk). Generous on purpose: a young reader must manage it on the first try.
/** @typedef {import('../types/jobs.js').JobStep} JobStep */
/** @typedef {{ x: number, y: number, z: number, carrying?: string | null }} At */
/** @typedef {{ x: number, z: number, caught?: boolean, mode?: string }} Runner */

export const LIFT_R = 4.5; // m across: this near what is up there, E takes her up
export const LIFT_RISE = 4; // m: the most one press climbs
export const CATCH_R = 5; // m: this near the thing that runs, E catches it

const flat = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

export function liftFor(/** @type {JobStep} */ step, /** @type {At} */ cat, /** @type {Runner | null | undefined} */ mover) {
  const w = /** @type {{ x: number, y?: number, z: number, r?: number } | undefined} */ (step.where);
  if (step.kind === 'hunt') {
    if (!mover || mover.caught || flat(cat, mover) > CATCH_R || (w?.y !== undefined && w.y - cat.y > LIFT_RISE)) return null;
    return { line: 'E — catch it', then: () => { mover.caught = true; mover.mode = 'caught'; } }; // from where she is: no jump, no exact spot
  }
  const held = step.kind === 'reach' ? !step.holding || cat.carrying === step.holding : step.kind === 'carry' && cat.carrying === step.item;
  if (!held || !w || w.y === undefined || cat.y >= w.y - (step.kind === 'carry' ? 0.6 : 0.3) || w.y - cat.y > LIFT_RISE) return null;
  if (flat(cat, w) > Math.max(w.r ?? 0, LIFT_R)) return null;
  return { x: w.x, y: w.y, z: w.z, line: w.y - cat.y > 1.2 ? 'E — climb up' : 'E — hop up' };
}

// The carry step's thing lying where she put it down: it keeps a twinkle, so it is never lost from sight.
// item(step) -> where it lies (facts.dropped), or null; clear() on leaving the step.
export function createDropMark(/** @type {import('../types/jobs.js').JobSession} */ session, /** @type {{ show(key: string, at: { x: number, y: number, z: number }): unknown, hide(key: string): unknown }} */ sparkle) {
  const MARK = 'job-drop';
  let had = false, marked = false;
  return {
    item(/** @type {JobStep | undefined} */ step) {
      const id = step?.kind === 'carry' ? step.item : null;
      const held = session.carry?.mouth?.held?.id;
      if (id && held === id) had = true;
      const it = id && had && held !== id ? session.carry?.items?.list?.find((/** @type {{ id: string, onGround?: boolean }} */ i) => i.id === id && i.onGround) : null;
      const at = it?.mesh?.position ?? null;
      if (at && !marked) sparkle.show(MARK, { x: at.x, y: at.y + 0.2, z: at.z });
      else if (!at && marked) sparkle.hide(MARK);
      marked = !!at;
      return at;
    },
    clear() {
      if (marked) sparkle.hide(MARK);
      had = marked = false;
    },
  };
}
