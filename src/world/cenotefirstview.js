// =============================================================================
// CENOTE PUEBLO beauty pass: THE FIRST VIEW (lazy, part of the life's chunk: cenotestageb.js; nothing here runs at start-up). What a child sees in the first ten seconds: the pool and the foot of the lane.
// The lawn met the pool's apron with nothing between: two clumps of fern on the damp lip of the sinkhole's lawn, as ferns really grow at the edge of a cenote. They come from the shared plant kit
// (docs/nature-kit/plants.md), never hand-modelled. (Round two: the kit's shrubs were taken out; the village's own bougainvillea are back as on main.)
// One draw call, no light, no collider, no shadow. Seeded (hash01), clear of the lane, the paths, the solids. LOW draws about half; LITE none. Reduced motion holds the kit's still frame.
// No people, nothing sacred, no writing.
// =============================================================================

import { makeFern } from './natureplantflora.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

/** What the layer may draw at most (a test reads it). */
export const FIRSTVIEW = Object.freeze({ maxTriangles: 1500, drawCalls: 1, ferns: 2 });

/** The quality rung ('high' | 'low' | 'lite') a tier names (the same words the kit uses). @param {unknown} tier */
export function viewRung(tier) { return tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier)); }

/** Two fern clumps on the damp lawn a few metres north of the pool's apron, one each side of the lane's foot (ferns follow the moisture of a sinkhole). */
export function lipFerns() {
  const C = Q.CENOTE, out = /** @type {{ x: number, z: number, scale: number }[]} */ ([]);
  for (const [side, salt] of /** @type {[number, number][]} */ ([[-1, 1], [1, 2]])) {
    for (let k = 0; k < 120; k++) {
      const x = side * (3.9 + hash01(k, salt, 41) * 2.2), z = C.z - Q.APRON.rMax - 2.4 - hash01(k, salt, 42) * 2.2;
      if (Q.pathGap(x, z) < 2 || P.cenoteColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue;
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: Math.round((1.5 + hash01(k, salt, 43) * 0.4) * 100) / 100 });
      break;
    }
  }
  return out;
}

/** Everything the layer plants: the fern clumps. */
export function firstViewPlan() {
  return { ferns: lipFerns().map((f) => ({ ...f, y: P.hillY(f.z) })) };
}

/** The layer: `ctx` is the life's own { scene, reducedMotion, tier }. */
export function createFirstView(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const rung = viewRung(ctx.tier), plan = firstViewPlan(), still = !!ctx.reducedMotion;
  const ferns = makeFern({ placements: plan.ferns, seed: 6, tier: rung, reducedMotion: still });
  ferns.object.name = 'cenote:firstview-ferns';
  ctx.scene.add(ferns.object);
  let disposed = false;
  return {
    ferns, plan, rung,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      ferns.update(t, cat);
    },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(ferns.object); ferns.dispose(); },
  };
}

/** Joins the layer to the village's own life: one update, one dispose. */
export function withFirstView(/** @type {typeof import('./cenotelife.js').createCenoteLife} */ createLife) {
  return (/** @type {Parameters<typeof import('./cenotelife.js').createCenoteLife>[0]} */ ctx) => {
    const life = createLife(ctx), firstview = createFirstView(ctx);
    return { ...life, firstview, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); firstview.update(dt, t, cat); }, dispose() { firstview.dispose(); life.dispose(); } };
  };
}
