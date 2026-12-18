// The square's dusk dial, a leaf (no imports) so the landing chunk (market.js) and the life stage (marketstagelife.js, marketlife.js) share it without importing each other.
// market.js re-exports every name here, so nothing that imported them from market.js changes.
export const LANTERN_MAX = 1.6; // the lanterns' emissiveIntensity at full dusk
export const LANTERN_DAY = 0.6; // and by day (beauty pass 2: a lit lantern's warm glow shows in the sun too, no real light)
export const WINDOW_GLOW = 1.0; // the lit shop and house windows' at full dusk
export const WINDOW_DAY = 0.3; // and by day (the painted rooms glow warm in the sun; marketfacade.js)

// setMarketDusk(area, k, hintsVisible): k 0 (day) .. 1 (dusk). The lanterns' one material
// glows LANTERN_MAX * k; past half way the stalls pack up (cloths over two
// displays, crates stacked) and the baskets of produce are put away. The
// treats stay. When hints are on screen by day, dim the lantern and window glows.
// Idempotent.
/** @param {{ look?: { lantern: { emissiveIntensity: number }, windows: { emissiveIntensity: number }, windowBoost?: number, packing: { visible: boolean }, baskets: { visible: boolean }, level?: number } } | null | undefined} area @param {number} k @param {boolean} [hintsVisible] */
export function setMarketDusk(area, k, hintsVisible = false) {
  const t = Math.min(1, Math.max(0, Number.isFinite(k) ? k : 0));
  const look = area?.look;
  if (!look) return;
  const lanternDay = t === 0 && hintsVisible ? 0.3 : LANTERN_DAY;
  const windowDay = t === 0 && hintsVisible ? 0.15 : WINDOW_DAY;
  look.lantern.emissiveIntensity = lanternDay + (LANTERN_MAX - LANTERN_DAY) * t;
  look.windows.emissiveIntensity = (windowDay + (WINDOW_GLOW - WINDOW_DAY) * t) * (look.windowBoost ?? 1); // windowBoost: after dark the night's stronger glow; dimmed by day when hints are on screen
  const packed = t > 0.5;
  look.packing.visible = packed;
  look.baskets.visible = !packed;
  look.level = t;
}
