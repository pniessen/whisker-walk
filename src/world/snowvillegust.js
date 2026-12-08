// Two small pure helpers of Snowville's light and weather, in a file that imports nothing. They live apart from snowvillelight.js because the story stage uses
// them and snowvillelight.js awaits that stage under vitest: a stage that imports it back waits for ever (test/tlacycle.test.js).

export const isLowTier = (/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ tier) => !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
// A gust of wind: a slow swell now and then (0 most of the time, up to 1), so the flakes lean and swirl together before settling. Pure; reduced motion passes t = 0 (no gust).
export const gustAt = (/** @type {number} */ t) => { const g = Math.sin(t * 0.17) * Math.sin(t * 0.071 + 1.3); return g > 0.35 ? (g - 0.35) / 0.65 : 0; };
