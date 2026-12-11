// The Rain Supper's first step, seen from the way in (clarity pass, ?cues=1 only; ?cues=0 never loads this file): a gold Pillar over Mossy that stands out of the veranda roof
// until she is greeted (it steps aside while another Pillar, a map pin or a job is up: one gold column at a time), and the Twinkle on the first mango while it is the one
// to fetch. Only marks: nothing here decides a step. The look is cuemarks.js's.
import { goalMarkNow } from '../cuegoallive.js';
import { twinkle } from '../cuemarks.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
const REACH = 60; // m: the mango's Twinkle shows from this near (the grove is a long way from the veranda)

/** @param {{ add(o: unknown): unknown }} scene @param {{ reduced?: boolean }} [o] */
export function createIntroMarks(scene, { reduced = false } = {}) {
  let col = /** @type {import('../cuegoal.js').GoalMark | null} */ (null);
  let star = /** @type {ReturnType<typeof twinkle> | null} */ (null);
  const drop = (/** @type {{ dispose(): void } | null} */ m) => { m?.dispose(); return null; };
  return {
    get ids() { return [col && 'mossy', star && 'mango'].filter(Boolean); },
    get twinkle() { return star?.obj ?? null; },
    /** @param {number} dt @param {{ x: number, z: number } | null | undefined} cat @param {Pt | null} mossyAt where Mossy sits while she is still to be greeted @param {Pt | null} mangoAt where the first mango lies while it is to be fetched @param {unknown} [busy] a job or a story step has the screen */
    update(dt, cat, mossyAt, mangoAt, busy) {
      if (!mossyAt) col = drop(col);
      else (col ??= goalMarkNow(scene, 0)).update(dt, mossyAt, cat ?? { x: mossyAt.x + 99, z: mossyAt.z }, busy); // the goal places' Pillar: the meow ring's own rule
      if (!mangoAt) star = drop(star);
      else {
        if (!star) { star = twinkle(mangoAt, { reduced }); scene.add(star.obj); } else star.move(mangoAt);
        star.obj.visible = !!cat && Math.hypot(cat.x - mangoAt.x, cat.z - mangoAt.z) <= REACH;
        if (star.obj.visible) star.update(dt);
      }
    },
    dispose() { col = drop(col); star = drop(star); },
  };
}
