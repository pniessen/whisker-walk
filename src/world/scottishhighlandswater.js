// =============================================================================
// SCOTTISH HIGHLANDS: the drawn water. ONE surface cut to the shore's smooth outline (scottishhighlandsshore.js), so the loch, its neck and the
// burn are one sheet with no seams, no square corners and no overlap. It is the shared water (render/water.js: the ramp, the ripples, the gloss),
// made for the outline's box and then cut and re-tinted: the box's plane is swapped for the outline's shape (with the plane's own uv mapping, so
// the ramp and the ripples line up as before), and each ramp texel takes the colour the box's ramp gives at the same distance from a shore, read
// from the box's own middle row, but measured to the drawn outline. So the pale shelf and the foam follow the real bank all round.
// =============================================================================

import * as THREE from 'three';
import { createWater } from '../render/water.js';
import { SHORE, SHORE_BOX, shoreGap } from './scottishhighlandsshore.js';

/** The water for the whole outline: the shared water handle, its mesh cut to the shore. `opts` are createWater's options. */
export function createShoreWater(/** @type {import('../types/water.js').WaterOptions} */ opts) {
  const B = SHORE_BOX;
  const h = createWater(/** @type {import('../types/water.js').WaterRecord} */ ({ id: 'loch', kind: 'rect', minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ }), opts);
  const cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2, w = B.maxX - B.minX, d = B.maxZ - B.minZ;
  const geometry = new THREE.ShapeGeometry(new THREE.Shape(SHORE.map((p) => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))));
  const pos = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, (pos.getX(k) + w / 2) / w, (pos.getY(k) + d / 2) / d); // the plane's mapping
  uv.needsUpdate = true;
  h.mesh.geometry.dispose();
  h.mesh.geometry = geometry;
  for (const tex of [h.textures.color, h.textures.roughness]) if (tex) retint(/** @type {Uint8Array} */ (tex.image.data), h.rampSize[0], h.rampSize[1]);
  if (h.textures.color) h.textures.color.needsUpdate = true;
  if (h.textures.roughness) h.textures.roughness.needsUpdate = true;
  const dispose = h.dispose;
  h.dispose = () => { dispose(); geometry.dispose(); };
  return h;
}

/** Re-tint one ramp map by distance to the drawn shore: the box's middle row, from its west edge inward, is the colour at each distance. */
function retint(/** @type {Uint8Array} */ data, /** @type {number} */ nx, /** @type {number} */ nz) {
  const B = SHORE_BOX, w = B.maxX - B.minX, d = B.maxZ - B.minZ, half = Math.floor(nx / 2);
  const row = Math.floor(nz / 2) * nx * 4, lut = data.slice(row, row + half * 4); // column i: (i + 0.5) texels in from the west edge
  for (let j = 0; j < nz; j++) {
    const z = B.maxZ - ((j + 0.5) / nz) * d;
    for (let i = 0; i < nx; i++) {
      const x = B.minX + ((i + 0.5) / nx) * w, depth = -shoreGap(x, z);
      const k = Math.max(0, Math.min(half - 1, Math.round((depth * nx) / w - 0.5))), o = (j * nx + i) * 4;
      for (let c = 0; c < 4; c++) data[o + c] = lut[k * 4 + c];
    }
  }
}
