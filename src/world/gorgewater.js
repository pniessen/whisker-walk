// The Gorge, water and weather beauty pass (shared nature kit, docs/nature-kit/water.md). The mountain stream gets sandstone pebbles and small rocks breaking its surface, in
// clumps near the banks where a real stream drops its load: one draw (the kit's makeStones, 80 triangles a stone), 1,920 triangles at most, no light, no collider.
// The kit's shoreline was tried and left out: on a stream 1.5 m across its foam reads as flat grey plates and its damp strip is lost under the verge bands (see the PR text).
// Only the stretch the paths run beside is dressed (z -22 .. 30). Seeded; stones never move, so reduced motion is the same picture; LOW draws half; LITE nothing.
// gorge.js calls addGorgeWater(scene, ...) at the stream and wraps its life with .wrap.
import * as THREE from 'three';
import { makeStones, shallowSpots } from './naturewater.js';
/** @import { Built } from './naturewatercore.js' */

export const WATER_PASS = Object.freeze({ seed: 0x6a3e, minZ: -22, maxZ: 30, stones: 24, maxTriangles: 2500 });
const PEBBLES = Object.freeze([0x8d8274, 0x77695a, 0xa39278, 0x6a625a, 0xb09a7a, 0x8a7c6c]); // grey and tan sandstone, a few darker

/** The stream's stretch the pass dresses: the world's own record, cut to the zone (same x, same shallow band, same deck). */
export function zoneOf(/** @type {{ id: string }} */ stream) { return { ...stream, minZ: WATER_PASS.minZ, maxZ: WATER_PASS.maxZ }; }

/**
 * addGorgeWater(scene, { stream, quality, reducedMotion }) -> { group, pieces, wrap(life) }
 * `stream` is the Gorge's own water record (STREAM in gorge.js); `quality` its tier (a word or the walk's tier object).
 */
export function addGorgeWater(/** @type {THREE.Object3D} */ scene, /** @type {{ stream: { id: string }, quality?: string | { name?: string, bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} */ o) {
  const waters = [zoneOf(o.stream)];
  const base = { seed: WATER_PASS.seed, tier: o.quality, reducedMotion: !!o.reducedMotion };
  const spots = shallowSpots({ waters, count: WATER_PASS.stones, seed: WATER_PASS.seed, near: 0.12, far: 0.62, clump: 3 });
  const stones = makeStones({ ...base, spots, y: 0.03, size: 0.26, colors: [...PEBBLES] });
  const pieces = /** @type {Built[]} */ ([stones]);
  const group = new THREE.Group();
  group.name = 'gorgeWater';
  for (const p of pieces) group.add(p.object);
  const nature = { update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); } };
  group.userData.nature = nature;
  scene.add(group);
  return {
    group, pieces,
    /** @template {{ update: Function }} L @param {L} life @returns {L} */
    wrap(life) {
      const update = life.update;
      life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) => {
        if (typeof t === 'number') nature.update(t, undefined);
        return update.call(life, dt, t, ...rest);
      };
      return life;
    },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
