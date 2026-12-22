// ANDEAN TERRACES: THE BIG PLANTS (a beauty pass). What truly grows on the high Andean terrace walls: queñua (a gnarled, red-barked mountain tree with small dark leaves, broadleaf crown of the shared nature kit) and
// the tall, pale blue-green eucalyptus the villages planted along their terraces (the kit's columnar crown). They stand ON the terraces' low wall (each trunk on a coping collider of the plan: nothing new to collide
// with), the crowns leaning out over the drop. Two kit draws (src/world/natureplant*.js), nothing of our own but the placement. Seeded; the walk's clock moves the leaves; reduced motion holds the kit's still frame;
// LOW draws about half; LITE none.
import { hash01 } from './hashmath.js';
import { makeTreeCrown, tierName } from './natureplant.js';
import * as P from './terracesplan.js';

export const BIG = Object.freeze({ maxTriangles: 2500, seed: 41 });
export const BARK_QUENUA = 0x8a4a30; // red-brown, peeling
export const BARK_GUM = 0x9a9482; // pale, smooth
const LEAF_QUENUA = Object.freeze([0x66894f, 0x7a9c5c, 0x587c48, 0x8aa866]); // small, dark grey-green leaves
const LEAF_GUM = Object.freeze([0x6f9488, 0x7ba093, 0x628579]); // blue-green

/** @typedef {{ kind: 'quenua' | 'gum', slab: string, x: number, z: number, scale: number }} Want */
/** Where each stands: the slab's own edge, near the given spot (the plan's coping circle is looked up, so the trunk is on the wall). */
/** @type {readonly Want[]} */
const WANTS = Object.freeze([
  { kind: 'quenua', slab: 't2', x: 8, z: 11.5, scale: 1.1 },
  { kind: 'quenua', slab: 't5', x: -8, z: -25.5, scale: 1.4 },
  { kind: 'gum', slab: 't3w', x: -21.5, z: -6.5, scale: 1.1 },
  { kind: 'gum', slab: 't2', x: -22, z: 11.5, scale: 1.0 },
  { kind: 'gum', slab: 't5', x: 10, z: -25.5, scale: 1.2 },
]);

/** The plants' places: pure. Each is the coping circle nearest its wish on that slab (so the trunk stands on the low wall), turned and sized by a hash of its place. */
export function bigPlantPlan() {
  const cols = P.copingColliders();
  return WANTS.map((w) => {
    const k = /** @type {NonNullable<ReturnType<typeof P.slabOf>>} */ (P.slabOf(w.slab));
    let best = cols[0], bd = Infinity;
    for (const c of cols) {
      if (c.x < k.x0 - 0.01 || c.x > k.x1 + 0.01 || c.z < k.z0 - 0.01 || c.z > k.z1 + 0.01) continue;
      const d = Math.hypot(c.x - w.x, c.z - w.z);
      if (d < bd) { bd = d; best = c; }
    }
    const yaw = hash01(best.x, best.z, 301) * 6.283;
    return { kind: w.kind, x: best.x, z: best.z, y: k.y, yaw, scale: w.scale * (0.94 + hash01(best.x, best.z, 302) * 0.12) };
  });
}

/** @param {{ scene: import('three').Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesBigPlants({ scene, tier = null, reducedMotion = false }) {
  const mode = tierName(tier);
  const plan = bigPlantPlan();
  /** @type {{ object: import('three').Object3D, update(t: number, cat?: { x: number, z: number }): void, dispose(): void }[]} */
  const parts = [];
  if (mode !== 'lite') {
    const mk = (/** @type {'quenua' | 'gum'} */ kind) => {
      const placements = plan.filter((p) => p.kind === kind);
      return makeTreeCrown({
        kind: kind === 'quenua' ? 'broadleaf' : 'poplar', placements, seed: BIG.seed + (kind === 'gum' ? 1 : 0), tier: mode, reducedMotion,
        colours: [...(kind === 'quenua' ? LEAF_QUENUA : LEAF_GUM)], trunk: kind === 'quenua' ? BARK_QUENUA : BARK_GUM,
      });
    };
    parts.push(mk('quenua'), mk('gum'));
  }
  for (const p of parts) { p.object.name = 'terraces:bigplants'; scene.add(p.object); }
  let done = false;
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { if (done) return; done = true; for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
