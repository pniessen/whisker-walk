// Rock Canyon: wind and motion. A wadi is never still: the old broadleaf trees and the oleanders lean in slow gusts that travel up the canyon (the kit's own wind, turned up here). Nothing is added: the
// crowns already stand there, and the reed and the wormwood (canyongreen.js) sway by the same wind, each part by as much as what it stands on. No new mesh, no triangle, no draw call.
// Reduced motion: the crowns hold the kit's one still frame (the boost is not applied). LOW turns the crowns up a little less, a LITE tier gets nothing. Part of the lazy stage (canyonlife.js owns it).

export const CANYON_WIND = Object.freeze({ crownBoost: 1.6, shrubBoost: 1.8 });
const boosted = new WeakSet(); // the uniform sets already turned up (a rebuilt life never doubles it)

/** The kit's tier name for the life's tier. */
function tierOf(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare === true || tier.name === 'lite' || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/**
 * The wind pass (null on a LITE tier). `plants` is canyonplants.js's result: its crowns and oleanders get a stronger lean (the kit's own wind uniform, same shader; not under reduced motion).
 */
export function createCanyonWind(/** @type {{ plants?: { parts?: { object: import('three').Object3D }[] } | null, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const quality = tierOf(ctx.tier);
  if (quality === 'lite') return null;
  const still = !!ctx.reducedMotion, low = quality === 'low';
  if (!still) {
    const boost = [CANYON_WIND.crownBoost, CANYON_WIND.shrubBoost];
    (ctx.plants?.parts ?? []).forEach((p, i) => p.object.traverse((o) => {
      const u = /** @type {{ uAmp: { value: number } } | undefined} */ (/** @type {{ material?: { userData?: { plantUniforms?: { uAmp: { value: number } } } } }} */ (o).material?.userData?.plantUniforms);
      if (u && !boosted.has(u)) { boosted.add(u); u.uAmp.value *= low ? 1 + (boost[i] - 1) * 0.6 : boost[i]; }
    }));
  }
  return { triangles: 0, drawCalls: 0, update() {}, dispose() {} };
}
