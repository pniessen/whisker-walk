import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { buildSquare } from './helpers/marketrig.js';
import { freeMaterialMaps, isSharedTexture, TEXTURE_SLOTS } from '../src/render/freemaps.js';
import { dressFacades } from '../src/world/marketfacade.js';
import { readSource } from './helpers/readsrc.js';

// The walk's teardown frees each material's textures by hand (Material.dispose
// does not cascade). It used to free `map` only, so a per-walk texture in any
// other slot (the Market's lit-window sheet in emissiveMap) leaked every walk.

function watched(name = '') {
  const tex = new THREE.Texture();
  tex.name = name;
  let freed = 0;
  tex.addEventListener('dispose', () => { freed++; });
  return { tex, freed: () => freed };
}

describe('freeMaterialMaps', () => {
  it('frees a per-walk texture in every slot', () => {
    const m = new THREE.MeshStandardMaterial();
    const all = TEXTURE_SLOTS.map((slot) => {
      const w = watched(`walk:${slot}`);
      /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (m))[slot] = w.tex;
      return w;
    });
    expect(freeMaterialMaps(m)).toBe(TEXTURE_SLOTS.length);
    for (const w of all) expect(w.freed()).toBe(1);
  });

  it("leaves the shared 'surface:' textures alone, in any slot (tiles, their clones and normal maps, the contact shadow)", () => {
    const tile = watched('surface:brick');
    const normal = watched('surface:brick:normal');
    const shadow = watched('surface:contact-shadow');
    const own = watched('');
    const m = new THREE.MeshStandardMaterial({ map: tile.tex, normalMap: normal.tex, alphaMap: shadow.tex, emissiveMap: own.tex });
    expect(freeMaterialMaps(m)).toBe(1);
    expect([tile.freed(), normal.freed(), shadow.freed(), own.freed()]).toEqual([0, 0, 0, 1]);
    expect(isSharedTexture(tile.tex)).toBe(true);
    expect(isSharedTexture(own.tex)).toBe(false);
    expect(isSharedTexture(null)).toBe(false);
  });

  it('frees a texture held in two slots once (the roof window atlas is map and emissiveMap)', () => {
    const atlas = watched('');
    const m = new THREE.MeshStandardMaterial({ map: atlas.tex, emissiveMap: atlas.tex });
    expect(freeMaterialMaps(m)).toBe(1);
    expect(atlas.freed()).toBe(1);
  });

  it('a material with no textures is a no-op', () => {
    expect(freeMaterialMaps(new THREE.MeshBasicMaterial())).toBe(0);
  });

  it("frees the Market facade's per-walk lit-window sheets, the emissive one included", () => {
    const { scene, area } = buildSquare();
    expect(dressFacades(area, { scene })).not.toBeNull();
    const m = /** @type {THREE.MeshStandardMaterial} */ (area.look.windows);
    expect(m.emissiveMap).toBeTruthy();
    expect(m.emissiveMap).not.toBe(m.map);
    const freed = [];
    for (const tex of [m.map, m.emissiveMap]) tex.addEventListener('dispose', () => freed.push(tex));
    freeMaterialMaps(m);
    expect(freed).toEqual([m.map, m.emissiveMap]);
  });

  it("the walk's teardown traversal frees materials through it", () => {
    const src = readSource('src/game/walkend.js');
    expect(src).toMatch(/import \{ freeMaterialMaps \} from '\.\.\/render\/freemaps\.js';/);
    expect(src).toMatch(/freeMaterialMaps\(m\);\s*m\.dispose\(\);/);
  });
});
