// Canal Lock, beauty pass "big plants": the trees the cat walks past. The seventeen pollard willows nearest the paths (the ones a child actually sees) are the nature kit's trees (natureplantwoody.js, docs/nature-kit/plants.md)
// instead of a lumpy dome with a few spikes: a weeping willow with a curtain of long swaying fronds and gaps of light, and two alders (broadleaf trees with forked limbs and sky between the leaf clusters), each a different
// size and turn. Their trunks stay the pollard trunks of canallockscenery.js (the bark wear is on them); the farther willows, lost in the mist, keep their old simple crowns. Two instanced draws, no light, no collider.
// Seeded (the plan's own seeded willows, ranked by how near a path they stand), no random number, no clock of its own: the walk's clock moves the leaves; reduced motion holds a still frame; LOW draws about half, LITE none.
import { makeTreeCrown } from './natureplantwoody.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';

/** @typedef {import('./natureplantbase.js').PlantResult} PlantResult */
const HEROES = 17, ALDERS = new Set([2, 6, 11]); // how many get the kit's trees, and which of them (by rank) are alders
const WILLOW_GREENS = [0x6e8f5c, 0x7c9e66, 0x5f7f50, 0x86a470];
const ALDER_GREENS = [0x4f6e3f, 0x5f7f48, 0x6b8a52];
const WILLOW_BARK = 0x6a5a44;

/** The willows that get the kit's trees: the nearest to a path first, with the tree kind each becomes. */
export function heroTrees() {
  return P.willows()
    .map((t) => ({ t, gap: P.pathGap(t.x, t.z) }))
    .sort((a, b) => a.gap - b.gap || a.t.x - b.t.x)
    .slice(0, HEROES)
    .map(({ t }, rank) => ({ x: t.x, z: t.z, s: t.s, kind: /** @type {'willow' | 'broadleaf'} */ (ALDERS.has(rank) ? 'broadleaf' : 'willow') }));
}

const heroKey = (/** @type {number} */ x, /** @type {number} */ z) => `${x},${z}`;
const HERO_SET = new Set(heroTrees().map((h) => heroKey(h.x, h.z)));
/** True where a willow of canallockscenery.js is drawn by the kit instead (its old crown and whips are left out). */
export const isHeroWillow = (/** @type {{ x: number, z: number }} */ t) => HERO_SET.has(heroKey(t.x, t.z));

/** The kit's trees as one group (two instanced meshes), with the walk's tier and reduced-motion setting. `update(t, cat)` every frame; `dispose()` on teardown. */
export function createCanalLockTrees(/** @type {{ tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} */ ctx) {
  const all = heroTrees();
  const place = (/** @type {'willow' | 'broadleaf'} */ kind) => all.filter((h) => h.kind === kind).map((h) => ({ x: h.x, z: h.z, y: G.CANALLOCK_GROUND.y(h.x, h.z), scale: h.s * (kind === 'willow' ? 0.9 : 0.85) }));
  const common = { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  /** @type {PlantResult[]} */
  const parts = [
    makeTreeCrown({ ...common, kind: 'willow', placements: place('willow'), colours: WILLOW_GREENS, trunk: WILLOW_BARK, seed: 11 }),
    makeTreeCrown({ ...common, kind: 'broadleaf', placements: place('broadleaf'), colours: ALDER_GREENS, trunk: 0x5a4a3a, seed: 12 }),
  ];
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); },
  };
}
