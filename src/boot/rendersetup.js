// The renderer's one-time set-up, lifted out of init() in main.js (review F). Pure move; returns the baked env map.

import * as THREE from 'three';
import { setTextureAnisotropy } from '../render/textures.js';
import { buildEnvMap } from '../render/materials.js';

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {boolean} coarse a phone or tablet: the lower pixel-ratio cap
 */
export function setUpRenderer(renderer, coarse) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  // three 0.185 deprecates the soft variant and swaps in PCFShadowMap with a console warning; same filter.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  // Grazing-angle sharpness for the tiled surface maps. Set once from the
  // renderer's real cap, because textures.js has no renderer and the tiles are
  // shared app-wide — a world file setting map.anisotropy would mutate every
  // other area's tiles too. Capped at 4: the cost is per-sample and the only
  // surfaces that need it are large ground planes (the Docks' 120m cobbles at
  // 100x100 tiles, seen from a 2.2m camera, are almost all grazing angle),
  // where 4 removes the crawl and 8 or 16 buys nothing visible for the extra
  // bandwidth on a phone.
  setTextureAnisotropy(Math.min(4, renderer.capabilities.getMaxAnisotropy()));
  // Baked once from a procedural RoomEnvironment (no network/HDRI fetch) and
  // reused across every walk — never disposed per-walk.
  return buildEnvMap(renderer);
}
