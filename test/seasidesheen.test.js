// SEA-1: the wet sand's sheen and left-behind foam (world/seasidesheen.js).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { build } = await import('../src/world/seaside.js');

function beach(water) {
  const scene = new THREE.Scene();
  const area = build(scene, { water });
  const band = scene.children.find((c) => c.name === 'wet-sand');
  return { area, band };
}

// Run the material's patch on three's own standard shader.
function compile(material) {
  const lib = THREE.ShaderLib.standard;
  const shader = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  material.onBeforeCompile(shader, null);
  return shader;
}

describe('seaside: the wet sand shines', () => {
  it('patches the wet-sand shader, and a dusk or rain clone keeps it', () => {
    const { band } = beach({ quality: 'high' });
    const tinted = band.material.clone();
    tinted.color.setRGB(0.5, 0.5, 0.5);
    for (const m of [band.material, tinted, tinted.clone()]) {
      const sh = compile(m);
      expect(sh.vertexShader).toContain('vSheenAt = ');
      expect(sh.fragmentShader).toContain('uniform float uSheenWave');
      expect(sh.fragmentShader).toContain('float gloss');
      expect(sh.uniforms.uSheenWave).toBe(band.userData.sheenWave);
      expect(m.customProgramCacheKey()).toBe('seaside-wet-sheen');
    }
    expect(tinted.clone().color.r).toBeCloseTo(0.5, 5);
    expect(tinted.vertexColors).toBe(true);
  });

  it('moves with the sea on high and medium, and stands still on low and reduced motion', () => {
    for (const [water, moves] of [
      [{ quality: 'high' }, true], [{ quality: { name: 'medium' } }, true],
      [{ quality: { name: 'low' } }, false], [{ quality: 'high', reducedMotion: true }, false],
    ]) {
      const { area, band } = beach(water);
      for (const h of area.waterFx) h.update(1.3);
      expect(band.userData.sheenWave.value > 0).toBe(moves);
    }
  });
});
