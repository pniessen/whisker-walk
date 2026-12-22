// SEASIDE BEAUTY PASS: THE FIRST VIEW (round 2). The open sand west of the boardwalk, in the arrival's view, was bare and flat: a few clumps of dune grass now
// stand on it, where marram really grows on the landward side of a beach, a little back from the kerb and the wind-blown ridge. They come from the shared nature
// kit (docs/nature-kit/plants.md): makeGrassClump, one call, one draw call, at the kit's own size (never enlarged). Nothing is modelled by hand.
// Seeded only (hash01 with the drift's own salts). Clear of the kerb (x 18), the sea hollies' drift (x 14.9 to 17.5), the corner stump (STUMP_COLLIDER) and the solids.
// No collider, no light, no shadow, no clock of its own: the kit's wind moves the tips off the walk's clock (update(t, cat)). Reduced motion holds the kit's still frame.
// LOW draws about half of the clumps (the kit's own rule); LITE draws none (the kit returns an empty group). The kit loads lazily, from the Seaside's own chunk.
import { hash01 } from './hashmath.js';
import { STUMP_COLLIDER } from './seasidecorners.js';

/** The grass's place: the open sand between the boardwalk's landward side and the far kerb of the arrival's drift (metres). */
export const GRASS_AREA = Object.freeze({ minX: 9.5, maxX: 13.2, minZ: 30, maxZ: 43 });
/** Seed (fixed, so the same clumps stand in every run). */
export const FIRST_SEED = 5203;
/** The clumps: a few, never a crowd. */
export const GRASS_COUNT = 14;
/** Marram: grey-green blades with straw tips (the kit's colour words, not a brand). */
export const GRASS_COLOURS = Object.freeze({ blade: 0x7e9b5c, dry: 0.5 });

/** Keeps a clump off the corner stump and its own ring. @param {number} x @param {number} z */
function clearOfSolids(x, z) {
  return Math.hypot(x - STUMP_COLLIDER.x, z - STUMP_COLLIDER.z) >= STUMP_COLLIDER.r + 0.9;
}

/** The clumps' places: seeded, a few to the open sand, spaced apart. @returns {{ x: number, z: number, scale: number, yaw: number }[]} */
export function grassPlaces() {
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  for (let k = 0; out.length < GRASS_COUNT && k < 400; k++) {
    const x = GRASS_AREA.minX + hash01(k, 1, FIRST_SEED) * (GRASS_AREA.maxX - GRASS_AREA.minX);
    const z = GRASS_AREA.minZ + hash01(k, 2, FIRST_SEED) * (GRASS_AREA.maxZ - GRASS_AREA.minZ);
    if (clearOfSolids(x, z) && out.every((p) => Math.hypot(p.x - x, p.z - z) > 1.1)) {
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: 1, yaw: hash01(k, 3, FIRST_SEED) * 6.283 });
    }
  }
  return out;
}

/**
 * The layer: the kit's dune grass by the arrival. ctx: { scene, tier, reducedMotion }. Returns { ready, update(t, cat), dispose() }.
 * @param {{ scene?: import('three').Object3D | null, tier?: unknown, reducedMotion?: boolean }} ctx
 */
export function createSeasideFirstView(ctx = {}) {
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void } | null} */ let grass = null;
  let gone = false;
  const scene = ctx.scene ?? null;
  const ready = scene ? import('./natureplant.js').then((kit) => {
    if (gone) return;
    const tier = kit.tierName(/** @type {Parameters<typeof kit.tierName>[0]} */ (ctx.tier));
    if (tier === 'lite') return;
    grass = kit.makeGrassClump({
      tier, reducedMotion: !!ctx.reducedMotion, seed: FIRST_SEED, blade: GRASS_COLOURS.blade, dry: GRASS_COLOURS.dry,
      placements: grassPlaces(),
    });
    grass.object.name = 'seasideFirstViewGrass';
    scene.add(grass.object);
  }).catch(() => {}) : Promise.resolve();
  return {
    ready,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { grass?.update(t, cat); },
    dispose() { gone = true; if (grass) { scene?.remove(grass.object); grass.dispose(); grass = null; } },
  };
}
