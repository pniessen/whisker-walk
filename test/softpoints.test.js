import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { SOFT, softLook, softShader, installSoftPoints } from '../src/render/softpoints.js';
import { readSource } from './helpers/readsrc.js';

const HALF = 270; // half of a 540 px tall view

describe('the cap on soft sprites (haze, owner 2026-12-10)', () => {
  it('never draws a sprite wider than the cap, however big it was asked to be', () => {
    for (const want of [5, 40, 80, 160, 400, 1500, 20000]) {
      for (const dist of [0.2, 1, 2, 5, 30]) expect(softLook(want, HALF, dist).px).toBeLessThanOrEqual(SOFT.cap * HALF + 1e-9);
    }
    expect(SOFT.cap).toBeLessThanOrEqual(0.2); // 10% of the screen height
  });

  it('leaves a small sprite as it was', () => {
    const k = softLook(12, HALF, 5);
    expect(k.px).toBe(12);
    expect(k.strength).toBe(1);
  });

  it('dims a sprite asked to be big, to no less than SOFT.dimMin of its strength, never to nothing', () => {
    let last = 1;
    for (const want of [10, 30, 60, 100, 160, 400, 5000]) {
      const s = softLook(want, HALF, 8).strength;
      expect(s).toBeLessThanOrEqual(last + 1e-9);
      expect(s).toBeGreaterThanOrEqual(SOFT.dimMin);
      last = s;
    }
    expect(softLook(5000, HALF, 8).strength).toBeCloseTo(SOFT.dimMin, 5);
  });

  it('fades a sprite out as it nears the camera, and keeps it whole beyond SOFT.far', () => {
    expect(softLook(10, HALF, SOFT.near * 0.5).strength).toBe(0);
    expect(softLook(10, HALF, SOFT.near).strength).toBe(0);
    expect(softLook(10, HALF, SOFT.far).strength).toBe(1);
    const mid = softLook(10, HALF, (SOFT.near + SOFT.far) / 2).strength;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(softLook(10, HALF, 0.2, false).strength).toBe(1); // a screen-space sprite has no distance
  });

  it('the shader carries the same numbers', () => {
    const sh = {
      uniforms: {},
      vertexShader: '#include <common>\nvoid main() {\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: '#include <common>\nvoid main() {\n#include <alphatest_fragment>\n}',
    };
    softShader(sh, { getPixelRatio: () => 1 });
    expect(sh.vertexShader).toContain(`gl_PointSize=min(gl_PointSize,${SOFT.cap}*h)`);
    expect(sh.vertexShader).toContain(`smoothstep(${SOFT.near},${SOFT.far},-mvPosition.z)`);
    expect(sh.fragmentShader).toContain('<alphatest_fragment>\ndiffuseColor.a*=vSoft;'); // on its own line: the include ends in an #endif
  });

  it('is on the real PointsMaterial: a module\'s own onBeforeCompile still runs, then the cap is added', () => {
    installSoftPoints(THREE.PointsMaterial);
    installSoftPoints(THREE.PointsMaterial); // twice is harmless
    const m = new THREE.PointsMaterial({ size: 1 });
    const seen = [];
    m.onBeforeCompile = (sh) => { seen.push('own'); sh.vertexShader = sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * 2.0;'); };
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.points.vertexShader, fragmentShader: THREE.ShaderLib.points.fragmentShader };
    m.onBeforeCompile(shader, { getPixelRatio: () => 2 });
    expect(seen).toEqual(['own']);
    expect(shader.vertexShader).toContain('size * 2.0'); // theirs
    expect(shader.vertexShader).toContain('vSoft'); // ours, after it
    expect(shader.fragmentShader).toContain('vSoft');
    expect(shader.uniforms.uSoftPr.value).toBe(2);
    const plain = new THREE.PointsMaterial();
    const s2 = { uniforms: {}, vertexShader: THREE.ShaderLib.points.vertexShader, fragmentShader: THREE.ShaderLib.points.fragmentShader };
    plain.onBeforeCompile(s2, { getPixelRatio: () => 1 }); // a material with no hook of its own is capped too
    expect(s2.vertexShader).toContain('vSoft');
  });

  it('every place gets it: walkbuild installs it before the world builds', () => {
    const src = readSource('src/game/walkbuild.js');
    expect(src.indexOf('installSoftPoints(PointsMaterial)')).toBeGreaterThan(-1);
    expect(src.indexOf('installSoftPoints(PointsMaterial)')).toBeLessThan(src.indexOf('pack.world.build('));
  });
});
