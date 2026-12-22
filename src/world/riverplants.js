// The River beauty pass "big plants": EVERY alder (the drier south-east, where the cat arrives) and EVERY pine (the north edge) is the shared nature kit's crown instead of a faceted ball on a plain stick or a stack of cones: the
// nearest ones to the paths in the kit's full shape, the rest further back in its LOW shape, so no old ball stands beside a new crown. The willows stay the plain ones (the kit's willow is being redrawn). Same spots and the same
// trunk colliders and climbing forks as the trees they replace (river.js skips only the ones listed by kitTrees), so nothing new is solid. Four instanced meshes (alders near and far, pines near and far), no light, no collider,
// seeded only (no random number, no clock: the walk's time comes in through update). LOW draws about half (the others keep their old crown, so none stands bare), LITE none, reduced motion holds the kit's still frame.
import { makeTreeCrown } from './natureplant.js';
import { hash01 } from './hashmath.js';
import { segDist } from '../segdist.js';

/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ kind: 'alder' | 'pine', set: 'near' | 'far', x: number, z: number, scale: number, yaw: number, at: Tree }} Kit */

export const NEAR_COUNT = { alder: 5, pine: 4 };
export const SEEDS = Object.freeze({ alder: { near: 11, far: 12 }, pine: { near: 13, far: 14 } });
const ALDER = [0x5f8f4a, 0x6f9c52, 0x527f43, 0x7aa65a], ALDER_BARK = 0x5b4c3e;
const PINE = [0x286040, 0x326d46, 0x225236], PINE_BARK = 0x5a4030;

/** The quality as the kit's tier name. */
export function kitTier(/** @type {string | { bare?: boolean, rung?: number, name?: string } | null | undefined} */ q) {
  const lite = typeof q === 'string' ? q === 'lite' : !!q && (!!q.bare || (q.rung ?? 0) >= 5), low = typeof q === 'string' ? q === 'low' : !!q && (q.name === 'low' || (q.rung ?? 0) >= 3);
  return lite ? 'lite' : low ? 'low' : 'high';
}

/** The kit's LOW rule (natureplantbase.js): about half of the places, by hash01 of the place and the seed. */
const keptOnLow = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ seed) => hash01(x, z, seed + 91) < 0.5;

/**
 * The trees the kit draws at this quality, each with its set. Pure. `paths` are the River's path segments: the trees nearest them are the near set (the kit's full shape). On HIGH the far set uses the kit's LOW shape for
 * every tree (a hair of a centimetre's nudge picks the place that passes its test); on LOW only the places the kit keeps are listed and the rest keep their old crown; on LITE none.
 * @param {{ alders: Tree[], pines: Tree[] }} trees @param {readonly (readonly number[])[]} paths @param {Parameters<typeof kitTier>[0]} quality
 * @returns {Kit[]}
 */
export function kitTrees(trees, paths, quality) {
  const tier = kitTier(quality);
  if (tier === 'lite') return [];
  const gap = (/** @type {Tree} */ t) => Math.min(...paths.map((s) => segDist(t.x, t.z, /** @type {number} */ (s[0]), /** @type {number} */ (s[1]), /** @type {number} */ (s[2]), /** @type {number} */ (s[3]))));
  /** @type {Kit[]} */ const out = [];
  for (const kind of /** @type {const} */ (['alder', 'pine'])) {
    const list = kind === 'alder' ? trees.alders : trees.pines;
    const near = new Set([...list].sort((a, b) => gap(a) - gap(b)).slice(0, NEAR_COUNT[kind]));
    for (const t of list) {
      const set = near.has(t) ? 'near' : 'far', seed = SEEDS[kind][set];
      // never above the kit's own size: 0.8 to 1 of it (an alder 3.4 to 4.2 m, a pine 4 to 5 m)
      const scale = 0.8 + 0.2 * hash01(t.x, t.z, 71), yaw = hash01(t.x, t.z, 72) * 6.283;
      let x = t.x;
      if (tier === 'low' || set === 'far') {
        if (!keptOnLow(x, t.z, seed)) {
          if (tier === 'low') continue;
          for (let k = 0; k < 200 && !keptOnLow(x, t.z, seed); k++) x = t.x + 0.0004 * (k + 1);
        }
      }
      out.push({ kind, set, x, z: t.z, scale, yaw, at: t });
    }
  }
  return out;
}

/** The kit meshes (alders near and far, pines near and far) in the scene; `update(dt, t, cat)` and `dispose()` for the life. */
export function drawBigPlants(/** @type {import('three').Object3D} */ scene, /** @type {Kit[]} */ kits, { quality = /** @type {Parameters<typeof kitTier>[0]} */ ('high'), reducedMotion = false } = {}) {
  const tier = kitTier(quality);
  /** @type {import('./natureplantbase.js').PlantResult[]} */ const parts = [];
  if (tier !== 'lite') {
    for (const kind of /** @type {const} */ (['alder', 'pine'])) {
      for (const set of /** @type {const} */ (['near', 'far'])) {
        const placements = kits.filter((k) => k.kind === kind && k.set === set).map((k) => ({ x: k.x, z: k.z, scale: k.scale, yaw: k.yaw }));
        if (!placements.length) continue;
        const colours = kind === 'alder' ? ALDER : PINE, trunk = kind === 'alder' ? ALDER_BARK : PINE_BARK;
        const part = makeTreeCrown({ kind: kind === 'alder' ? 'broadleaf' : 'conifer', placements, colours, trunk, seed: SEEDS[kind][set], tier: set === 'near' ? tier : 'low', reducedMotion });
        part.object.name = `river:bigplants:${kind}:${set}`;
        scene.add(part.object); parts.push(part);
      }
    }
  }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
