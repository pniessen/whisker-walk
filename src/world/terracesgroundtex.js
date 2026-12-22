// ANDEAN TERRACES: THE TURF'S GRAIN. The shared ground kit's soft short turf grain (naturegroundlooks.js, the 'turf' ground's blade channel: many short fine blades on darker gaps, no clumps),
// made once into a small repeating tile that multiplies the turf's vertex colours, so the colours stay what terracesground.js chose. The tile is periodic, so no seam shows, and
// repeats every TILE_M metres. Its mean is held near 1 (it lightens and darkens a little either side), so the ground is as bright as without it.
import * as THREE from 'three';
import { patternBytes } from './naturegroundlooks.js';

export const TILE_M = 1.6; // (the kit's own tile for turf)
/** @type {THREE.DataTexture | null | undefined} */
let cached;

export function groundGrainTexture() {
  if (cached !== undefined) return cached;
  const { n, data } = patternBytes('turf', 256);
  const out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const v = Math.max(0, Math.min(255, Math.round(255 * (0.97 + 0.5 * (data[i * 4 + 2] / 255 - 0.5))))); // the grain channel, centred on 0.5: a soft dark-to-light swing round 97%
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
    out[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return (cached = tex);
}
