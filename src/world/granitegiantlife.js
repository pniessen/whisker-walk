// GRANITE VALLEY, BIG PLANTS (life stage): the grove giants' crowns, the nature kit's conifer, placed by granitegiants.js and coloured for blue-green sequoia foliage. Wind moves the leaf tips; the trunks are drawn
// with the place (granitestageb.js). Seeded, no light, no collider, one draw call; LOW draws about half of the crowns, LITE none (the kit's rule).
import { makeTreeCrown } from './natureplant.js';
import { giantPlacements } from './granitegiants.js';

const CROWN = [0x2f5f3f, 0x3d7048, 0x356a4a];

/** The crowns, as the nature kit's one instanced mesh. `tier` is 'high' | 'low' | 'lite' (lite draws nothing). Returns { object, update(t, cat), dispose(), stats }. */
export function createGiantCrowns(/** @type {{ tier?: 'high' | 'low' | 'lite', reducedMotion?: boolean }} */ o) {
  return makeTreeCrown({ kind: 'conifer', placements: giantPlacements(), colours: CROWN, trunk: 0x8a4e32, seed: 3, tier: o.tier, reducedMotion: !!o.reducedMotion });
}
