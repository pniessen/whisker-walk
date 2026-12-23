// ANDEAN TERRACES: THE BIG PLANTS (a beauty pass, second round). What truly grows on the high Andean terraces: queñua (a gnarled, red-barked mountain tree with small dark leaves, the shared nature kit's broadleaf crown) and
// the tall, pale blue-green eucalyptus the villages planted beside their fields (the kit's columnar crown). They stand in three little groves, in the soil two to four metres BEHIND a terrace wall (never on the wall's stones),
// each trunk a collider of the plan (terracesplan.js GROVES), none enlarged beyond the kit's natural size. Two kit draws (src/world/natureplant*.js) and their shadow stand-ins; every tree is drawn on every setting
// (keep: 'all': the cheap shape on LOW, the far shape on LITE) and its crown shades the soil. Seeded; the walk's clock moves the leaves; reduced motion holds the kit's still frame.
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';
import * as P from './terracesplan.js';

export const BIG = Object.freeze({ maxTriangles: 5000, seed: 41 });
export const BARK_QUENUA = 0x8a4a30; // red-brown, peeling
export const BARK_GUM = 0x9a9482; // pale, smooth
const LEAF_QUENUA = Object.freeze([0x66894f, 0x7a9c5c, 0x587c48, 0x8aa866]); // small, dark grey-green leaves
const LEAF_GUM = Object.freeze([0x6f9488, 0x7ba093, 0x628579]); // blue-green

/** The trees' places: pure. Each stands where the plan's grove puts it, on its terrace's soil, turned by a hash of its place. */
export function bigPlantPlan() {
  return P.GROVES.map((g) => {
    const k = /** @type {NonNullable<ReturnType<typeof P.slabOf>>} */ (P.slabOf(g.slab));
    return { kind: g.kind, x: g.x, z: g.z, y: k.y, yaw: hash01(g.x, g.z, 301) * 6.283, scale: g.scale };
  });
}

/** @param {{ scene: import('three').Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesBigPlants({ scene, tier = null, reducedMotion = false }) {
  const mode = tierName(tier);
  const plan = bigPlantPlan();
  /** @type {{ object: import('three').Object3D, update(t: number, cat?: { x: number, z: number }): void, dispose(): void }[]} */
  const parts = [];
  const mk = (/** @type {'quenua' | 'gum'} */ kind) => makeTreeCrown({
    kind: kind === 'quenua' ? 'broadleaf' : 'poplar', placements: plan.filter((p) => p.kind === kind), seed: BIG.seed + (kind === 'gum' ? 1 : 0), tier: mode, reducedMotion,
    colours: [...(kind === 'quenua' ? LEAF_QUENUA : LEAF_GUM)], trunk: kind === 'quenua' ? BARK_QUENUA : BARK_GUM, keep: 'all', shadow: true,
  });
  parts.push(mk('quenua'), mk('gum'));
  for (const p of parts) { p.object.name = 'terraces:bigplants'; scene.add(p.object); }
  let done = false;
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { if (done) return; done = true; for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
