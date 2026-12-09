// The want moments (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 4, "Want"): the thing she cannot do yet,
// seen before she can. The skill's badge floats over the spot, and near it the cat does a short "can't" on her own (a crouch and a
// wiggle) or a squirrel dashes past her and wins. No toast, no card. Each ends when the skill is held. In the lazy trial chunk; it
// adds nothing to the world, only a badge sprite and, for a dash, a squirrel that is removed again when it has run.
import { ICONS } from '../ui/skillbadgewords.js';
import { badgeSprite } from './hoops.js';
import { makeProp } from './props.js';

/** @typedef {import('../types/trials.js').Course} Course */

const AGAIN = 14; // s: the same want does not repeat sooner than this
const CROUCH = 1.1; // s: the "can't"
const DASH = 2.6; // s: the squirrel's run

/**
 * @param {{ scene: import('three').Object3D, cat: import('three').Object3D, reducedMotion?: boolean, held: (skill: string) => boolean }} o
 * @param {readonly Course[]} courses the place's courses; only those with a `want` count
 */
export function createWants({ scene, cat, reducedMotion = false, held }, courses) {
  const amp = reducedMotion ? 0.4 : 1;
  const list = courses.filter((c) => c.want).map((c) => {
    const w = /** @type {NonNullable<Course['want']>} */ (c.want);
    const badge = badgeSprite(/** @type {Record<string, string>} */ (ICONS)[c.skill] ?? '');
    if (badge) { badge.position.set(w.badge.x, w.badge.y, w.badge.z); scene.add(badge); }
    return { skill: c.skill, w, badge, last: -AGAIN, t0: -1, squirrel: /** @type {ReturnType<typeof makeProp> | null} */ (null) };
  });
  const scaleY = cat.scale.y;
  let acting = /** @type {(typeof list)[number] | null} */ (null);
  const rest = () => { cat.scale.y = scaleY; cat.rotation.z = 0; };

  return {
    /** @param {number} now the walk's seconds @param {boolean} busy a trial is running: no want then */
    update(now, busy) {
      for (const x of list) {
        const gone = held(x.skill);
        if (x.badge) { x.badge.visible = !gone; x.badge.position.y = x.w.badge.y + 0.08 * Math.sin(now * 2.4); }
        if (gone || busy || x.t0 >= 0) continue;
        const near = Math.hypot(cat.position.x - x.w.at.x, cat.position.z - x.w.at.z) <= x.w.radius && Math.abs(cat.position.y - x.w.at.y) < 2;
        if (!near || now - x.last < AGAIN) continue;
        x.t0 = now; x.last = now;
        if (x.w.motion === 'dash') {
          x.squirrel = makeProp({ kind: 'racer', id: 'want', at: x.w.at, radius: 0, rhythm: { period: 1, tell: 0, active: 0, offset: 0 }, ...(x.w.to && { to: x.w.to }) }, { amp, seconds: DASH });
          scene.add(x.squirrel.group);
        } else acting = x;
      }
      for (const x of list) {
        if (x.t0 < 0) continue;
        const k = (now - x.t0) / (x.w.motion === 'dash' ? DASH : CROUCH);
        if (x.squirrel) x.squirrel.animate('active', k, now - x.t0);
        else if (k < 1) { cat.scale.y = scaleY * (1 - 0.2 * Math.sin(Math.min(1, k * 1.4) * Math.PI)); cat.rotation.z = 0.12 * amp * Math.sin(k * 30) * (1 - k); }
        if (k >= 1 || (busy && !x.squirrel)) {
          x.t0 = -1;
          if (x.squirrel) { x.squirrel.dispose(); x.squirrel = null; } else if (acting === x) { rest(); acting = null; }
        }
      }
    },
    dispose() {
      if (acting) rest();
      for (const x of list) {
        x.squirrel?.dispose();
        if (x.badge) { scene.remove(x.badge); /** @type {import('three').SpriteMaterial} */ (x.badge.material).map?.dispose(); x.badge.material.dispose(); }
      }
      list.length = 0;
    },
  };
}
