// =============================================================================
// BONEBROOK VALLEY, beauty pass: THE UNDERGROWTH (the shared nature kit, docs/nature-kit/plants.md, coloured and placed for this valley). What a warm Late-Jurassic river valley truly has on its
// floor is a "fern prairie": low, soft green ground cover of ferns and fern-like leaves under the tall tree ferns, with the rusty-brown fertile fronds and cycad cones of the time in place of flowers
// (flowering plants do not exist yet). So: three drifts of the kit's meadow (green tufts with straw and spore-brown heads) on the banks beside the arrival and the lakeside trail and on the far bank of
// the brook, and two small groups of the kit's real ferns, at kit size, where the ground is wet (the brook's south bank). Nothing stands on a path, in the water, on a collider or by a story point.
// Two draw calls (one meadow, one fern group), at most 2,500 triangles. Seeded (the kit's own streams), clock-driven wind, reduced motion holds the kit's one still frame; LOW draws half, LITE nothing.
// Part of the lazy stage (bonebrookstageb.js hands it to the life); nothing here runs at start-up.
// =============================================================================

import { makeMeadow } from './natureplantmeadow.js';
import { makeFern } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { BONEBROOK_BOUNDS as B, BONEBROOK_SPAWN, pathGap, brookGap, bonebrookColliders } from './bonebrookplan.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */

/** The three drifts: [x, z, rx, rz] ellipses (the banks west and east of the arrival trail, and the far bank of the brook beside the crossroads). */
export const DRIFTS = Object.freeze([[-4.7, 19.5, 2.7, 7.5], [4.7, 19.5, 2.7, 7.5], [-6.2, 3.4, 4.6, 2]].map((d) => Object.freeze(d)));
/** The two fern groups (the kit's fern, scale 1, three and two plants close together, on the brook's south bank). */
export const FERN_GROUPS = Object.freeze([[[-4.6, 13.2], [-5.5, 13.9]], [[4.7, 13.0], [5.6, 13.7]]].flat().map(([x, z]) => Object.freeze({ x, z })));

const BLOCKS = bonebrookColliders();
/** Whether the undergrowth may stand at (x, z): inside the walls, off every path and the water, clear of the solid things and the arrival. */
export const undergrowthFree = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 6 && z < B.maxZ - 3
  && pathGap(x, z) > 1.1 && brookGap(x, z) > 0.9 && Math.hypot(x - BONEBROOK_SPAWN.x, z - BONEBROOK_SPAWN.z) > 3 && !BLOCKS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
/** Whether (x, z) is inside one of the drifts and free. */
export const inDrift = (/** @type {number} */ x, /** @type {number} */ z) => DRIFTS.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1) && undergrowthFree(x, z);

const GREEN = 0x6fa84a, SPORE = [0xa8683a, 0xc08a3e, 0x8f5a34], FERN_GREENS = [0x5aa84e, 0x69b552, 0x76bd58];
const AREA = { minX: -10.8, maxX: 7.5, minZ: 1.2, maxZ: 27 };

/**
 * The undergrowth: { object-in-scene, update(t, cat), dispose(), info() }.
 * @param {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: TierLike }} ctx
 */
export function createBonebrookUndergrowth(ctx) {
  const tier = tierName(ctx.tier), off = tier === 'lite', low = tier === 'low';
  const base = { tier: ctx.tier, reducedMotion: ctx.reducedMotion };
  const none = { object: null, update() {}, dispose() {}, stats: { count: 0, trianglesEach: 0 } };
  const meadow = off ? none : makeMeadow({ ...base, area: AREA, ok: inDrift, count: low ? 20 : 40, edge: 1.3, flowers: 0.3, colours: SPORE, seedColours: [0xd6cf9a, 0xbfc48a, 0xc9b98a], grass: GREEN, back: [0, -1], seed: 61 });
  const ferns = off ? none : makeFern({ ...base, placements: FERN_GROUPS.filter((p) => undergrowthFree(p.x, p.z)), colours: FERN_GREENS, seed: 67, frond: 0x62ac4c });
  if (meadow.object) { meadow.object.name = 'bonebrook:undergrowth-meadow'; ctx.scene.add(meadow.object); }
  if (ferns.object) { ferns.object.name = 'bonebrook:undergrowth-ferns'; ctx.scene.add(ferns.object); }
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { const c = cat ? { x: cat.x, z: cat.z } : undefined; meadow.update(t, c); ferns.update(t, c); },
    /** Triangles and draw calls on this setting. */
    info: () => ({ triangles: [meadow, ferns].reduce((s, m) => s + m.stats.count * m.stats.trianglesEach, 0), drawCalls: [meadow, ferns].filter((m) => m.object && m.stats.count > 0).length }),
    dispose() { for (const m of [meadow, ferns]) { if (m.object) ctx.scene.remove(m.object); m.dispose(); } },
  };
}
