// The tree fade's two small pieces that the Old House's finds and life read (housefinds.js, houselifeparts.js; the wing's finds read the
// registry too): the slab test of a segment against a box, and the fade entry of a tagged shape. They live here, moved verbatim
// (2026-12-12, house landing headroom), so the house's landing chunk does not carry treefade.js and fightcam.js. The fade itself
// (createTreeFade, findFadeOccluders, the camera's rules) stays in treefade.js, which re-exports both names, so no importer moves.

/**
 * Whether the segment a→b meets the box (slab test). No allocation.
 * @param {{ x: number, y: number, z: number }} a
 * @param {{ x: number, y: number, z: number }} b
 * @param {{ minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number }} box
 */
export function segmentHitsBox(a, b, box) {
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) {
    const a0 = k === 0 ? a.x : k === 1 ? a.y : a.z;
    const d = (k === 0 ? b.x : k === 1 ? b.y : b.z) - a0;
    const lo = k === 0 ? box.minX : k === 1 ? box.minY : box.minZ;
    const hi = k === 0 ? box.maxX : k === 1 ? box.maxY : box.maxZ;
    if (Math.abs(d) < 1e-12) {
      if (a0 < lo || a0 > hi) return false;
    } else {
      let u = (lo - a0) / d, v = (hi - a0) / d;
      if (u > v) { const w = u; u = v; v = w; }
      if (u > t0) t0 = u;
      if (v < t1) t1 = v;
      if (t0 > t1) return false;
    }
  }
  return true;
}

// A tagged shape's entry by its object, for an owner that moves the object after
// the walk has read it (the Old House's secret bookcase swings open: world/housefinds.js
// re-places its entry's x, z and shapes).
export const fadeEntryOf = new WeakMap();
