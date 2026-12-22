// Lake and Fen at Dusk, big plants (round 2): EVERY spruce of the ring and the wood is the shared nature kit's crown instead of stacked cones: the thirteen nearest the places the cat stands in the kit's full
// shape, the rest further back in its LOW shape, so no old cone stands beside a new crown (the willows stay the plain ones: the kit's willow is being redrawn). Same spots, same trunk collider as the plain
// trees they replace (lakefen.js skips only those listed in lakefenplan.js kitSpruces), so nothing new is solid. Two draws. Seeded only; LITE draws none (its plain trees stay), LOW about half
// (the others keep their plain crown), reduced motion holds still.
// Lazy: loaded with stage b (lakefenstageb.js), never at start-up.
import { makeTreeCrown } from './natureplantwoody.js'; // the exact kit module, not the kit's door (which pulls every plant)
import * as P from './lakefenplan.js';
import { hash01 } from './hashmath.js';

const SPRUCE = [0x3c7566, 0x2f6658, 0x468070], BARK = 0x4e3d34;
/** Age by spot: a young tree (0.8), a grown one, an old giant (1.3), never the same twice. */
const age = (/** @type {{ x: number, z: number }} */ t) => 0.8 + hash01(t.x, t.z, 71) * 0.5;

/** Where each kit spruce stands at this quality, by set (near: the kit's full shape; far: its LOW shape). */
export function sprucePlacements(/** @type {Parameters<typeof P.kitSpruces>[0]} */ q) {
  const make = (/** @type {'near' | 'far'} */ set) => P.kitSpruces(q).filter((k) => k.set === set).map((k) => ({ x: k.x, z: k.z, scale: k.t.s * 1.35 * age(k.t), yaw: k.t.hue * 6.28 }));
  return { near: make('near'), far: make('far') };
}

/** The two kit meshes (near spruces, far spruces) in the scene; `update(t, cat)` and `dispose()` for the life. */
export function drawBigPlants(/** @type {import('three').Scene} */ scene, { quality = /** @type {Parameters<typeof P.kitTier>[0]} */ ('high'), reducedMotion = false } = {}) {
  const at = sprucePlacements(quality), tier = P.kitTier(quality);
  const opts = { reducedMotion, colours: SPRUCE, trunk: BARK };
  const parts = [
    makeTreeCrown({ ...opts, kind: 'conifer', placements: at.near, tier, seed: P.KIT_SEED.near }),
    makeTreeCrown({ ...opts, kind: 'conifer', placements: at.far, tier: tier === 'lite' ? 'lite' : 'low', seed: P.KIT_SEED.far }),
  ];
  for (const p of parts) { p.object.name = 'lakefen:bigplants'; scene.add(p.object); }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
