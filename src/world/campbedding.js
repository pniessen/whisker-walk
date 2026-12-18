// Bedding for clan camp nests: feathers, pelt scraps and dry moss
// (CMP-2 beauty pass). Each nest gets the same bedding every walk,
// deterministically from its x, z position, using its own seeded stream.

import { hash01 } from './campbake.js';
import { mulberry32, seedFromCode } from '../rng.js';

// Bedding types: 0 = feathers, 1 = pelt scraps, 2 = dry moss
const BEDDING_FEATHERS = 0;
const BEDDING_PELTS = 1;
const BEDDING_MOSS = 2;

// Off in this change: the bedding's faces wind the wrong way (the TODO that
// was in camp.js). With it off, nestBeddingInto adds no triangles and the nest
// mesh is byte-for-byte what it was.
export const NEST_BEDDING_ON = false;

/**
 * nestBeddingInto(tris, nest, areaId) -> void
 *
 * Pushes the nest's bedding triangles (nestBeddingTris) onto the nest's
 * triangle list in nestsMesh, when NEST_BEDDING_ON is set. Otherwise a no-op.
 */
export function nestBeddingInto(/** @type {number[][]} */ tris, /** @type {import('../types/camp.js').Disc} */ nest, /** @type {string} */ areaId) {
  if (!NEST_BEDDING_ON || !areaId) return;
  for (const tri of nestBeddingTris(nest, areaId)) tris.push(tri[0], tri[1], tri[2]);
}

/**
 * nestBeddingTris(nest, areaId) -> [{x, y, z}, {x, y, z}, {x, y, z}][]
 *
 * Returns small bedding triangles for a nest, in LOCAL coordinates
 * (centered at origin, to be transformed by nestsMesh's place() function).
 * Each nest gets feathers, pelt scraps or dry moss based on its location hash.
 * Minimal count: ~4-8 triangles per nest to stay under triangle budget.
 */
export function nestBeddingTris(/** @type {import('../types/camp.js').Disc} */ nest, /** @type {string} */ areaId) {
  const { x: nx, z: nz } = nest;

  // Pick bedding type deterministically from position
  const typeHash = hash01(nx, 0, nz, 50);
  const bedType = Math.floor(typeHash * 3);

  // Create a seeded RNG from nest position for repeatability
  const rng = mulberry32(seedFromCode(`bedding-${areaId}-${Math.round(nx * 1000)}-${Math.round(nz * 1000)}`));

  /** @type {[number, number, number][][]} */ const tris = [];

  if (bedType === BEDDING_FEATHERS) {
    // Feathers: 2-3 small angled cards (in local coordinates, centered at nest)
    const count = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const radDist = 0.15 + rng() * 0.1; // 0.15-0.25 m from centre
      const baseX = Math.cos(angle) * radDist;
      const baseZ = Math.sin(angle) * radDist;
      const baseY = 0.055; // Keep below nest wall height (0.085 at r 0.25)
      const len = 0.05;
      const w = 0.01;

      const tipX = baseX + Math.cos(angle) * len * 0.3;
      const tipZ = baseZ + Math.sin(angle) * len * 0.3;
      const tipY = baseY + len * 0.3;

      const perpX = Math.cos(angle + Math.PI / 2);
      const perpZ = Math.sin(angle + Math.PI / 2);
      const p1 = /** @type {[number, number, number]} */ ([baseX + perpX * w, baseY, baseZ + perpZ * w]);
      const p2 = /** @type {[number, number, number]} */ ([baseX - perpX * w, baseY, baseZ - perpZ * w]);
      const p3 = /** @type {[number, number, number]} */ ([tipX, tipY, tipZ]);

      tris.push([p1, p2, p3]);
    }
  } else if (bedType === BEDDING_PELTS) {
    // Pelt scraps: 1-2 small dark patches (2 triangles each)
    const count = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const radDist = 0.1 + rng() * 0.15; // 0.1-0.25 m from centre
      const centreX = Math.cos(angle) * radDist;
      const centreZ = Math.sin(angle) * radDist;
      const centreY = 0.055;
      const size = 0.04;

      // Simple 2-triangle patch: a small square (local coordinates)
      const p1 = /** @type {[number, number, number]} */ ([centreX - size / 2, centreY, centreZ - size / 2]);
      const p2 = /** @type {[number, number, number]} */ ([centreX + size / 2, centreY, centreZ - size / 2]);
      const p3 = /** @type {[number, number, number]} */ ([centreX + size / 2, centreY, centreZ + size / 2]);
      const p4 = /** @type {[number, number, number]} */ ([centreX - size / 2, centreY, centreZ + size / 2]);
      tris.push([p1, p2, p3], [p1, p3, p4]);
    }
  } else {
    // Dry moss: 1-2 small pads (2 triangles each)
    const count = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const radDist = 0.08 + rng() * 0.15; // 0.08-0.23 m from centre
      const centreX = Math.cos(angle) * radDist;
      const centreZ = Math.sin(angle) * radDist;
      const centreY = 0.050;
      const size = 0.04;

      // Simple 2-triangle pad: a small square (local coordinates)
      const p1 = /** @type {[number, number, number]} */ ([centreX - size / 2, centreY, centreZ - size / 2]);
      const p2 = /** @type {[number, number, number]} */ ([centreX + size / 2, centreY, centreZ - size / 2]);
      const p3 = /** @type {[number, number, number]} */ ([centreX + size / 2, centreY, centreZ + size / 2]);
      const p4 = /** @type {[number, number, number]} */ ([centreX - size / 2, centreY, centreZ + size / 2]);
      tris.push([p1, p2, p3], [p1, p3, p4]);
    }
  }

  return tris;
}
