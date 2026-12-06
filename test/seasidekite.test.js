// SEA-2: the kite over the middle beach (world/seasidekite.js).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { build } = await import('../src/world/seaside.js');
const { KITE_PEG, KITE_AT, kiteParts } = await import('../src/world/seasidekite.js');
const { beachKeepOut, beachAnchors } = await import('../src/world/beachdress.js');
const { seasideSpots } = await import('../src/world/seasideplan.js');

function beach(water) {
  const scene = new THREE.Scene();
  const area = build(scene, { water });
  return { area, mesh: /** @type {THREE.Mesh} */ (scene.getObjectByName('seasideSandwork')) };
}

describe('seaside: the kite', () => {
  it('pegs down on clear sand, off every find, prop, collider and figure', () => {
    const { area } = beach();
    for (const k of [...beachKeepOut(area), ...area.colliders, ...seasideSpots(), ...beachAnchors(area), ...area.moments.map((m) => ({ ...m, r: 2 }))]) {
      expect(Math.hypot(KITE_PEG.x - k.x, KITE_PEG.z - k.z), `${k.x},${k.z}`).toBeGreaterThan(k.r ?? 1);
    }
  });

  it('flies well over a cat, and only its string and peg reach down', () => {
    const parts = kiteParts((g) => g);
    for (const g of parts.slice(0, -2)) {
      g.computeBoundingBox();
      expect(g.boundingBox.min.y).toBeGreaterThan(2);
    }
    expect(KITE_AT.x).toBeLessThan(KITE_PEG.x); // downwind of the sea
  });

  it('sways on high, keeps swaying on a dusk or rain clone, and is still on low and reduced motion', () => {
    for (const [water, moves] of [
      [{ quality: 'high' }, true], [{ quality: { name: 'low' } }, false], [{ quality: 'high', reducedMotion: true }, false],
    ]) {
      const { area, mesh } = beach(water);
      for (const h of area.waterFx) h.update(1.3);
      expect((mesh.userData.kiteTime?.value ?? 0) > 0).toBe(moves);
      const mat = /** @type {THREE.Material} */ (mesh.material).clone().clone();
      const lib = THREE.ShaderLib.standard;
      const shader = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
      mat.onBeforeCompile(/** @type {any} */ (shader), null);
      expect(shader.vertexShader.includes('uKiteTime')).toBe(moves);
    }
  });
});
