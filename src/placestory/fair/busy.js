// A place job makes the show wait (one job at a time). So that she can see why: beside him he wakes from his nap, sits
// looking to where her job needs her, and the job shows its own clue (the one the sniff key gives). No words.

/** @typedef {import('./types.js').At} At */
/** @typedef {import('./types.js').Spot} Spot */
/** @typedef {{ x: number, z: number }} Place */
/** @typedef {{ item?: string, holding?: string, where?: Place, itemAt?: Place }} Step */
/** @typedef {{ recipe?: { steps?: Step[] } | null, run?: { index?: number } | null, ask?(clueOnly?: boolean): void }} Job */

const NEAR = 2.5; // m from him: she has come to him (the reach of a meow)

/** @param {import('./types.js').Ctx} c */
export function createBusyCue(c) {
  const { session, rival, voice } = c;
  const job = () => /** @type {Job | null | undefined} */ (/** @type {unknown} */ (session.job));
  let awake = false;

  /** Where the running job needs her: the thing to fetch until she has it, else where the step is done. */
  function goal() {
    const j = job();
    const step = j?.recipe?.steps?.[j.run?.index ?? 0];
    if (!step) return null;
    const wanted = step.item ?? step.holding;
    return (wanted && step.itemAt && session.carry?.mouth.held?.id !== wanted ? step.itemAt : step.where) ?? null;
  }

  return {
    /** The job's own clue, again. */
    ask: () => job()?.ask?.(true),
    /**
     * Each frame he is at home with a job running: naps, or sits up for her. `waiting` false: nothing to show.
     * @param {boolean} waiting @param {At} p
     * @returns {boolean} whether he is resting the way this says
     */
    pose(waiting, p) {
      const near = waiting && !session.fair?.riding && Math.hypot(p.x - rival.position.x, p.z - rival.position.z) < NEAR;
      if (near && !awake) {
        voice(0.5, 0.9);
        job()?.ask?.(true);
      }
      awake = near;
      if (!waiting) return false;
      if (near) rival.rest('perch', goal() ?? p);
      else rival.rest('nap');
      return true;
    },
  };
}
