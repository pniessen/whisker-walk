// NATURE KIT, GROUND: the one door. A world imports this from its lazy stage (never from start-up): it paints its whole floor (makePaintedGround) and strews it (makeGroundDressing,
// dressingPlacements). The guide is docs/nature-kit/ground.md; the pictures are tools/verify/verify-nature-ground.html.
export { makePaintedGround, PaintedGroundMaterial, GRAIN_FADE } from './naturegroundmat.js';
export { makeGroundDressing, dressingPlacements, DRESS_TRIANGLES, DRESS_CAPS, TUFT_COLOURS, STONE_COLOURS } from './naturegrounddress.js';
export { GROUNDS, patternBytes } from './naturegroundlooks.js';
export { paintBytes, pathGap, tierName, MAX_MAP } from './naturegroundpaint.js';
