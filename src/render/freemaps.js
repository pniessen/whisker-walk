// Freeing a material's textures at walk end. Material.dispose() does not
// cascade to textures, so the teardown traversal (game/walkend.js) frees each
// per-walk texture itself. That used to be `map` alone, which left every other
// slot behind: the Market facade's lit-window sheet is a fresh CanvasTexture in
// `emissiveMap` each walk (world/marketfacade.js), and it leaked one a walk.
//
// The shared rule is unchanged: textures named 'surface:...' are memoised for
// the app's lifetime and shared by every later walk (render/textures.js paints
// the tiles and their normal maps under that name, render/contactshadows.js its
// one alpha map), so they are left alone. THREE.Texture.copy carries the name
// onto the per-density clones, so the one check covers those too.

/** Every texture slot a three.js material in this game can carry. */
export const TEXTURE_SLOTS = Object.freeze([
  'map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap',
  'aoMap', 'bumpMap', 'lightMap', 'specularMap', 'displacementMap',
]);

/** @param {{ name?: string } | null | undefined} tex */
export function isSharedTexture(tex) {
  return !!tex?.name?.startsWith('surface:');
}

// Dispose each per-walk texture on `m` once (a texture in two slots, like the
// roof window atlas in map and emissiveMap, is freed once). Returns how many.
/** @param {object} m */
export function freeMaterialMaps(m) {
  const seen = new Set();
  for (const slot of TEXTURE_SLOTS) {
    const tex = /** @type {{ name?: string, dispose?: () => void } | null | undefined} */ (/** @type {Record<string, unknown>} */ (m)[slot]);
    if (!tex || seen.has(tex) || typeof tex.dispose !== 'function' || isSharedTexture(tex)) continue;
    seen.add(tex);
    tex.dispose?.();
  }
  return seen.size;
}

// One object's geometry, materials and per-walk maps. For things taken out of
// the scene before the teardown traversal can reach them (use with traverse).
/** @param {object} obj */
export function freeMesh(obj) {
  const { geometry, material } = /** @type {{ geometry?: { dispose(): void }, material?: { dispose(): void } | { dispose(): void }[] }} */ (obj);
  geometry?.dispose();
  for (const m of [material].flat()) if (m) { freeMaterialMaps(m); m.dispose(); }
}
