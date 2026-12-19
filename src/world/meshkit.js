import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial, surfaceProps } from '../render/materials.js';

export const surfNoMap = (/** @type {THREE.ColorRepresentation} */ color, /** @type {string} */ surface) => litMaterial(color, surfaceProps(surface));

export function mergedNoCast(/** @type {THREE.BufferGeometry[]} */ geoms, /** @type {number} */ color, /** @type {string} */ surface) {
  const geo = geoms.length === 0 ? new THREE.BufferGeometry()
    : geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
  if (geoms.length > 1) for (const p of geoms) p.dispose();
  const m = new THREE.Mesh(geo, surfNoMap(color, surface));
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}
