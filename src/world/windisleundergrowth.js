// =============================================================================
// GULL CRATER ISLE: THE UNDERGROWTH (a beauty pass). The shared nature kit's makeMeadow and makeFlowers (docs/nature-kit/plants.md), placed for a windswept volcanic seabird island:
// three drifts of tussock grass with a few flowers through it on the banks beside the arrival and the loop (one by the cove, one between the loop and the hill, one on the west leg), and
// among them little groups of sea campion (white) and bird's-foot trefoil (yellow), the low flowers that really grow with thrift on a gull island's turf (the thrift is the birds pass's).
// Nothing grows on a path, in water, on the hill, at the hut, at a tree, on a thrift cushion or near the spawn. Seeded (the kit's own streams and hash01), no clock of its own (the life's dt),
// reduced motion holds one still frame, no collider, no light. Two draws, about 2,400 triangles at HIGH; LOW about half; LITE nothing. Part of the lazy stage (windislestageb.js).
// =============================================================================

import { makeMeadow } from './natureplantmeadow.js'; import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import * as P from './windisleplan.js';
import { rockBarkLevel } from './windislerock.js';
import { THRIFT } from './windislebirds.js';

/** The three drifts: a centre and a radius each. */
export const DRIFTS = Object.freeze([{ x: -5.5, z: 20, r: 4.2 }, { x: 5, z: 14.5, r: 4.2 }, { x: -27, z: 4, r: 4.2 }]);
export const MEADOW_COUNT = 46;
export const FLOWER_COUNT = 9;
export const FLOWER_COLOURS = Object.freeze([0xf4f1e6, 0xf0cf3a]);
export const MEADOW_COLOURS = Object.freeze([0xf4f1e6, 0xf0cf3a, 0xe58fb5]);

/** Dry, open, level-enough ground for a plant: on land, off every path (1.2 m clear), off water, the cove, the hill, the hut, the trees, the thrift, the lake's bowl and the spawn. */
export function growsAt(/** @type {number} */ x, /** @type {number} */ z) {
  if (P.inSea(x, z) || P.inWater(x, z) || P.pathGap(x, z) < 1.2) return false;
  if (Math.hypot(x - P.HILL.x, z - P.HILL.z) < P.HILL.r + 0.8) return false;
  if (Math.hypot(x - P.HUT.x, z - P.HUT.z) < 4.2) return false;
  if (Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.rimR + 2) return false;
  if (Math.hypot(x - P.WINDISLE_SPAWN.x, z - P.WINDISLE_SPAWN.z) < 5) return false;
  const c = P.COVE;
  if (Math.hypot((x - c.cx) / (c.rx + 1.5), (z - c.cz) / (c.rz + 1.5)) < 1) return false;
  if (THRIFT.some((t) => Math.hypot(x - t.x - 0.25, z - t.z - 0.1) < 1.3)) return false;
  return !P.trees().some((t) => Math.hypot(x - t.x, z - t.z) < 0.5 * t.s + 0.9);
}
const inDrift = (/** @type {number} */ x, /** @type {number} */ z) => growsAt(x, z) && DRIFTS.some((d) => Math.hypot(x - d.x, z - d.z) < d.r);

/** Little groups of flowers (three or four to a group) in the drifts' middles, seeded. */
export function flowerPlacements() {
  const rnd = mulberry32(0x5ea1);
  /** @type {{ x: number, z: number, y: number, scale: number }[]} */ const out = [];
  for (let i = 0; i < 400 && out.length < FLOWER_COUNT; i++) {
    const d = DRIFTS[out.length % DRIFTS.length], a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * d.r * 0.5;
    const cx = d.x + Math.cos(a) * r, cz = d.z + Math.sin(a) * r;
    if (!inDrift(cx, cz)) continue;
    for (let k = 0; k < 3 && out.length < FLOWER_COUNT; k++) {
      const x = cx + (rnd() - 0.5) * 1.1, z = cz + (rnd() - 0.5) * 1.1;
      if (inDrift(x, z)) out.push({ x, z, y: P.WINDISLE_GROUND.y(x, z), scale: 0.9 + hash01(x, z, 5) * 0.25 });
    }
  }
  return out;
}

/** The area the meadow scatters in: the drifts' bounding box. */
const AREA = (() => {
  const b = DRIFTS.reduce((m, d) => ({ minX: Math.min(m.minX, d.x - d.r), maxX: Math.max(m.maxX, d.x + d.r), minZ: Math.min(m.minZ, d.z - d.r), maxZ: Math.max(m.maxZ, d.z + d.r) }), { minX: 1e9, maxX: -1e9, minZ: 1e9, maxZ: -1e9 });
  return Object.freeze(b);
})();

/**
 * Adds the undergrowth to a life object (windislelife.js's, already wrapped). Nothing at LITE.
 * @param {{ group?: import('three').Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addUndergrowth(life, ctx) {
  const level = rockBarkLevel(ctx?.tier);
  const scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const still = !!ctx?.reducedMotion;
  const meadow = makeMeadow({ area: AREA, ok: inDrift, count: MEADOW_COUNT, edge: 1.4, flowers: 0.5, colours: [...MEADOW_COLOURS], height: 1, y: (x, z) => P.WINDISLE_GROUND.y(x, z), back: [0, -1], seed: 14, tier: level, reducedMotion: still });
  const flowers = makeFlowers({ head: 'open', placements: flowerPlacements(), colours: [...FLOWER_COLOURS], seed: 15, tier: level, reducedMotion: still });
  meadow.object.name = 'windisle:undergrowth:meadow';
  flowers.object.name = 'windisle:undergrowth:flowers';
  for (const o of [meadow.object, flowers.object]) Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(meadow.object, flowers.object);
  let clock = 0, done = false;
  return {
    ...life,
    undergrowth: { meadow, flowers },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      meadow.update(clock, cat);
      flowers.update(clock, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(meadow.object, flowers.object);
      meadow.dispose();
      flowers.dispose();
    },
  };
}
