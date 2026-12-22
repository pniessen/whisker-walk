// =============================================================================
// SUNSET SAVANNA: UNDERGROWTH. After the rains a savanna's low ground greens where water lies and rock gives shade: green grass tufts with small yellow, lilac and white flowers through them, and a
// few warm yellow-orange open flowers (gazania-like) in the gaps. Two drifts only, on the banks where the cat looks: both banks of the spur beside the arrival and the near bank of the watering hole. Built from the shared nature kit (makeMeadow and makeFlowers, docs/nature-kit/plants.md), so no shape of our own: two instanced draws, at most 2,500 triangles on the full
// setting, about half on LOW, none on LITE. Nothing on the trail, the mud, the pool, the rocks or any collider. Seeded (hash01 and the kit's seeded stream), no random number, no clock; reduced motion
// holds the kit's still frame. Part of the lazy stage (savannastageb.js).
// =============================================================================
import * as THREE from 'three';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { HOLE, KOPJE_DEN, RIBBON_LINE, SAVANNA_POIS, SAVANNA_SPAWN, TALL_GRASS_PATCH, savannaColliders, trailDistance } from './savannaplan.js';
import { decorColliders } from './savannadecor.js';

/** The green of the blades (the plain round them is gold, so the drifts read as the damp, green places). */
export const GREEN = 0x78994a;
/** The flower colours of the tufts: a yellow, a lilac and a white. */
export const FLOWER_COLOURS = Object.freeze([0xe9c13c, 0xc39ad6, 0xf0ece0]);
/** The open flowers' colour (a warm yellow-orange, like a gazania). */
export const DAISY = 0xeda02c;

/** @typedef {{ name: string, area: { minX: number, maxX: number, minZ: number, maxZ: number }, count: number, ok: (x: number, z: number) => boolean, back: [number, number] }} Drift */

/** @type {{ x: number, z: number, r: number }[] | null} */ let solidCache = null;
/** Every collider disc the drifts keep clear of (rocks, trunks, den, poles, logs, mounds). */
function solids() { return (solidCache ??= [...savannaColliders(), ...decorColliders()]); }

/** True where an undergrowth plant may stand: off the trail, the mud, the pool, every collider, the arrival spot, the den, the ribbon line, the tall patch and the points of interest. */
export function clear(/** @type {number} */ x, /** @type {number} */ z) {
  if (trailDistance(x, z) < 2.6) return false;
  if (Math.hypot(x - HOLE.cx, z - HOLE.cz) < HOLE.mudR + 1) return false;
  if (Math.hypot(x - SAVANNA_SPAWN.x, z - SAVANNA_SPAWN.z) < 3.5) return false;
  if (Math.hypot(x - KOPJE_DEN.x, z - KOPJE_DEN.z) < 2.2) return false;
  if (Math.abs(z - RIBBON_LINE.z1) < 2 && x > RIBBON_LINE.x1 - 2 && x < RIBBON_LINE.x2 + 2) return false;
  if (x > TALL_GRASS_PATCH.minX - 2 && x < TALL_GRASS_PATCH.maxX + 2 && z > TALL_GRASS_PATCH.minZ - 2 && z < TALL_GRASS_PATCH.maxZ + 2) return false;
  for (const p of SAVANNA_POIS) if (Math.hypot(x - p.x, z - p.z) < 1.2) return false;
  for (const c of solids()) if (Math.hypot(x - c.x, z - c.z) < c.r + 1.0) return false;
  return true;
}

/** The three drifts. `ok` shapes each; the kit thins a drift toward its edge and into soft patches. */
export const DRIFTS = /** @type {readonly Drift[]} */ (Object.freeze([
  { name: 'arrival', area: { minX: -50, maxX: -24, minZ: 28, maxZ: 50 }, count: 44, ok: (x, z) => clear(x, z) && trailDistance(x, z) < 5.5 && Math.hypot(x - SAVANNA_SPAWN.x, z - SAVANNA_SPAWN.z) < 13, back: [-0.7, 0.7] },
  { name: 'hole', area: { minX: -15, maxX: 13, minZ: 12, maxZ: 22 }, count: 12, ok: (x, z) => clear(x, z) && Math.hypot(x - HOLE.cx, z - HOLE.cz) < 17.5, back: [0, 1] },
]));

/** The seeded tuft spots of one drift. */
export function driftPlacements(/** @type {Drift} */ d, /** @type {number} */ k) {
  return meadowPlacements({ area: d.area, ok: d.ok, count: d.count, back: d.back, edge: 1.2, flowers: 0.6, colours: [...FLOWER_COLOURS], seed: 11 + k * 5 });
}

/** All tuft spots, every drift. */
export function tuftSpots() { return DRIFTS.flatMap((d, k) => driftPlacements(d, k)); }

/** Where the four open flowers stand: every ninth tuft's neighbour in the arrival drift, a hand's width to the side, where the ground allows. */
export function daisySpots() {
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  DRIFTS.forEach((d, k) => {
    driftPlacements(d, k).forEach((p, i) => {
      if (k > 0 || i % 9 !== 4) return;
      const x = p.x + 0.5, z = p.z - 0.4;
      if (d.ok(x, z)) out.push({ x, z, scale: 0.85 + 0.2 * ((i * 7) % 5) / 5 });
    });
  });
  return out.slice(0, 4);
}

/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: unknown }} ctx */
export function createUndergrowth(ctx) {
  const tier = tierName(/** @type {never} */ (ctx.tier)), group = new THREE.Group();
  group.name = 'savanna:undergrowth';
  const common = { tier: /** @type {never} */ (ctx.tier), reducedMotion: ctx.reducedMotion };
  /** @type {{ object: THREE.Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void, stats?: { count: number, trianglesEach: number } }[]} */ const parts = [];
  if (tier !== 'lite') {
    parts.push(
      makeMeadow({ area: { minX: -55, maxX: 55, minZ: -55, maxZ: 55 }, placements: tuftSpots(), grass: GREEN, colours: [...FLOWER_COLOURS], seed: 11, ...common }),
      makeFlowers({ head: 'open', petals: 5, placements: daisySpots(), colours: [DAISY], seed: 23, ...common }),
    );
  }
  for (const p of parts) group.add(p.object);
  ctx.scene.add(group);
  return {
    group,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    /** Triangles drawn now (the kit's own count). */
    triangles: () => parts.reduce((n, p) => n + (p.stats ? p.stats.count * p.stats.trianglesEach : 0), 0),
    dispose() { ctx.scene.remove(group); for (const p of parts) p.dispose(); },
  };
}
