import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { SUN_POSITION } from '../src/render/rig.js';

stubCanvasDocument();

const { build } = await import('../src/world/lighthouse.js');
const { SHINE_SUN } = await import('../src/world/lighthouseshine.js');

// Beauty backlog LGT-1: the low sun's path and the whitecaps, a patch on the seas' own material.
const seas = (water = {}) => build(new THREE.Scene(), { water, hour: 18 }).waterFx;
const compile = (h) => {
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
  h.material.onBeforeCompile(shader, null);
  return shader;
};

describe('the lighthouse sea shine', () => {
  it('patches both seas, keeping the water\'s own specular cap', () => {
    for (const h of seas()) {
      const s = compile(h);
      expect(s.fragmentShader).toContain('uSpecCap');
      expect(s.fragmentShader).toContain('outgoingLight += uShineGold');
      expect(s.fragmentShader).toContain('mix(outgoingLight, uShineFoam');
      expect(s.vertexShader).toContain('vShineW = (modelMatrix');
      expect(s.uniforms.uShineT).toBe(h.shine.uniforms.uShineT);
    }
  });
  it('lies toward the same low sun as the light', () => {
    expect([SHINE_SUN.x, SHINE_SUN.z]).toEqual([SUN_POSITION[0], SUN_POSITION[2]]);
  });
  it('moves with the water\'s clock, and stands still under reduced motion', () => {
    for (const [reducedMotion, moves] of [[false, true], [true, false]]) {
      const [h] = seas({ reducedMotion });
      const before = h.shine.uniforms.uShineT.value;
      h.update(0.5);
      expect(h.shine.uniforms.uShineT.value > before).toBe(moves);
      expect(h.shine.uniforms.uShinePath.value).toBeGreaterThan(0);
    }
  });
  it('the low tier draws the path alone, still', () => {
    const [h] = seas({ quality: 'low' });
    const s = compile(h);
    expect(s.fragmentShader).toContain('outgoingLight += uShineGold');
    expect(s.fragmentShader).not.toContain('mix(outgoingLight, uShineFoam');
    expect(h.material.customProgramCacheKey()).not.toBe(seas()[0].material.customProgramCacheKey());
    const before = h.shine.uniforms.uShineT.value;
    h.update(0.5);
    expect(h.shine.uniforms.uShineT.value).toBe(before);
  });
  it('a storm hides the sun path and raises the white water', () => {
    const [h] = seas();
    const cap = h.shine.uniforms.uShineCap.value;
    h.shine.weather({ storm: 1, fog: 0 });
    expect(h.shine.uniforms.uShinePath.value).toBe(0);
    expect(h.shine.uniforms.uShineCap.value).toBeGreaterThan(cap);
  });
});
