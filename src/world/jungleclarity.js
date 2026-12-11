// The Rain Supper's first step, seen from the way in (clarity pass, ?cues=1 only; ?cues=0 never loads this file): a gold Pillar over Mossy that stands out of the veranda roof
// until she is greeted, and the Twinkle on the first mango while it is the one to fetch. Only marks: nothing here decides a step. The look is cuemarks.js's.
import { STAR_RANGE, twinkle } from '../cuemarks.js';
import { pillar } from '../cuesigns.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */

/** @param {{ add(o: unknown): unknown }} scene @param {{ reduced?: boolean }} [o] */
export function createIntroMarks(scene, { reduced = false } = {}) {
  let col = /** @type {ReturnType<typeof pillar> | null} */ (null);
  let star = /** @type {ReturnType<typeof twinkle> | null} */ (null);
  const drop = (/** @type {{ dispose(): void } | null} */ m) => { m?.dispose(); return null; };
  return {
    get ids() { return [col && 'mossy', star && 'mango'].filter(Boolean); },
    get pillar() { return col?.obj ?? null; },
    get twinkle() { return star?.obj ?? null; },
    /** @param {number} dt @param {{ x: number, z: number } | null | undefined} cat @param {Pt | null} mossyAt where Mossy sits while she is still to be greeted @param {Pt | null} mangoAt where the first mango lies while it is to be fetched */
    update(dt, cat, mossyAt, mangoAt) {
      if (!mossyAt) col = drop(col);
      else { if (!col) { col = pillar(mossyAt); scene.add(col.obj); } col.obj.position.set(mossyAt.x, mossyAt.y ?? 0, mossyAt.z); col.update(dt, cat ?? { x: mossyAt.x + 99, z: mossyAt.z }); }
      if (!mangoAt) star = drop(star);
      else {
        if (!star) { star = twinkle(mangoAt, { reduced, job: true }); scene.add(star.obj); } else star.move(mangoAt);
        star.obj.visible = !!cat && Math.hypot(cat.x - mangoAt.x, cat.z - mangoAt.z) <= STAR_RANGE;
        if (star.obj.visible) star.update(dt, cat);
      }
    },
    dispose() { col = drop(col); star = drop(star); },
  };
}
