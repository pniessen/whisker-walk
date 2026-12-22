// =============================================================================
// CENOTE PUEBLO beauty pass: THE FIRST VIEW (lazy, part of the life's chunk: cenotestageb.js; nothing here runs at start-up). What a child sees in the first ten seconds: the pool, the foot of the lane and the
// verges of the first bend. Three weak things put right, all from the shared plant kit (docs/nature-kit/plants.md), never hand-modelled:
//   1) the bougainvillea beside the lane was a pink ball on a white block: now a real shrub (pink bracts among green leaves) that spills over its wall, like the ones that climb village walls in Yucatan;
//   2) the verges were bare: two more bougainvillea shrubs stand at the feet of the first houses (same plant, same palette), each rooted in the ground;
//   3) the lawn met the pool's apron with nothing between: two clumps of fern on the damp lip of the sinkhole's lawn, as ferns really grow at the edge of a cenote.
// Two draw calls (the shrubs, the ferns), no light, no collider, no shadow. Seeded (hash01), clear of the lane, the paths, the solids and the points of interest. LOW draws about half of what is NEW and keeps the
// rebuilt bougainvillea as the old blobs (the village stage keeps drawing them off the top rung); LITE draws none of the new ones and keeps the old blobs. Reduced motion holds the kit's still frame.
// No people, nothing sacred, no writing.
// =============================================================================

import { makeShrub, makeFern, tierName } from './natureplant.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { clear } from './cenotewings.js';

/** What the layer may draw at most (a test reads it). */
export const FIRSTVIEW = Object.freeze({ maxTriangles: 1500, drawCalls: 2, shrubs: 6, ferns: 2 });
/** Bougainvillea: green leaves among pink bracts (the kit tints the leaf lumps and shingles from this palette). */
export const BRACT_PALETTE = Object.freeze([0x5d9a48, 0xe596bb, 0x4f8a3e, 0xd985ae, 0x6aa04e]);

/** The quality rung ('high' | 'low' | 'lite') a tier names (the same words the kit and the weathering use). @param {unknown} tier */
export function viewRung(tier) { return tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier)); }

/** Which of the plan's bougainvillea this pass rebuilds: those a child passes in the first stretch of the walk (on the lane's side, south of z = -10). @param {{ x: number, z: number }} b */
export function replacesBloom(b) { return b.z > -10 && Q.pathGap(b.x, b.z) < 8; }

/** The bougainvillea rebuilt: [{ x, z, scale, colour }], the plan's own spots. */
export function rebuiltBougainvillea() {
  return Q.bougainvillea().filter(replacesBloom).map((b) => ({ x: b.x, z: b.z, scale: Math.round(b.s * 1.45 * 100) / 100, colour: b.colour }));
}

/** Two new shrubs at the feet of the first houses: the seeded spots beside the lane (2.4 to 6.5 m off it), one each side, clear of everything solid and of the rebuilt ones. */
export function houseFootShrubs() {
  const taken = Q.bougainvillea().filter(replacesBloom).concat(Q.geraniums().filter((g) => g.z > -10 && Q.pathGap(g.x, g.z) < 12));
  const out = /** @type {{ x: number, z: number, scale: number, colour: number }[]} */ ([]);
  for (const [side, z0, z1, salt] of /** @type {[number, number, number, number][]} */ ([[-1, 18, 27, 1], [1, 9, 17, 2]])) {
    let best = /** @type {{ x: number, z: number, scale: number, colour: number } | null} */ (null);
    for (let k = 0; k < 240 && !best; k++) {
      const x = side * (3 + hash01(k, salt, 31) * 6), z = z0 + hash01(k, salt, 32) * (z1 - z0), g = Q.pathGap(x, z);
      if (g < 2.4 || g > 6.5 || !clear(x, z, 1.4)) continue;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 3.5) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue;
      best = { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: Math.round((0.95 + hash01(k, salt, 33) * 0.35) * 100) / 100, colour: Q.LOOK.pink };
    }
    if (best) out.push(best);
  }
  return out;
}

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

/** Everything the layer plants on a rung: the rebuilt bougainvillea only on the top rung (the village stage keeps its blobs elsewhere). @param {'high' | 'low' | 'lite'} rung */
export function firstViewPlan(rung) {
  const y = (/** @type {number} */ z) => P.hillY(z);
  const shrubs = [...(rung === 'high' ? rebuiltBougainvillea() : []), ...houseFootShrubs()].map((s) => ({ ...s, y: y(s.z) }));
  const ferns = lipFerns().map((f) => ({ ...f, y: y(f.z) }));
  return { shrubs, ferns };
}

/** The layer: `ctx` is the life's own { scene, reducedMotion, tier }. */
export function createFirstView(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const rung = viewRung(ctx.tier), plan = firstViewPlan(rung), still = !!ctx.reducedMotion;
  const shrubs = makeShrub({ placements: plan.shrubs, colours: [...BRACT_PALETTE], blossom: true, seed: 5, tier: rung, reducedMotion: still });
  const ferns = makeFern({ placements: plan.ferns, seed: 6, tier: rung, reducedMotion: still });
  shrubs.object.name = 'cenote:firstview-shrubs'; ferns.object.name = 'cenote:firstview-ferns';
  ctx.scene.add(shrubs.object, ferns.object);
  let disposed = false;
  return {
    shrubs, ferns, plan, rung,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      shrubs.update(t, cat); ferns.update(t, cat);
    },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(shrubs.object, ferns.object); shrubs.dispose(); ferns.dispose(); },
  };
}

/** Joins the layer to the village's own life: one update, one dispose. */
export function withFirstView(/** @type {typeof import('./cenotelife.js').createCenoteLife} */ createLife) {
  return (/** @type {Parameters<typeof import('./cenotelife.js').createCenoteLife>[0]} */ ctx) => {
    const life = createLife(ctx), firstview = createFirstView(ctx);
    return { ...life, firstview, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); firstview.update(dt, t, cat); }, dispose() { firstview.dispose(); life.dispose(); } };
  };
}
