import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10, pointerLock: true });

const { addWindowFlicker, flickerOf, FLICKER, FIRE, TV } = await import('../src/world/roofsglow.js');
const { WINDOW_CELLS } = await import('../src/world/roofsparts.js');
const { build } = await import('../src/world/roofs.js');
const { createRoofsLife } = await import('../src/roofslife.js');

describe('the Rooftops warm window flicker (ROF-1)', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const panes = /** @type {THREE.Mesh} */ (scene.getObjectByName('roofsWindows'));
  const uniforms = () => area.eveningLights.windows.userData.flicker;

  it('marks the built panes: some wavering, a TV, most steady; no new mesh', () => {
    const a = panes.geometry.attributes.aFlick;
    expect(a.count).toBe(panes.geometry.attributes.position.count);
    const kinds = [];
    for (let i = 0; i < a.count; i += 4) {
      kinds.push(a.getX(i));
      for (let c = 1; c < 4; c++) expect([a.getX(i + c), a.getY(i + c)]).toEqual([a.getX(i), a.getY(i)]);
    }
    const count = (k) => kinds.filter((x) => x === k).length;
    expect(count(FIRE)).toBeGreaterThan(10);
    expect(count(TV)).toBeGreaterThan(2);
    expect(count(0)).toBeGreaterThan(count(FIRE));
  });

  it('only lit windows move, the same ones on every device, slowly', () => {
    WINDOW_CELLS.forEach((c, cell) => {
      const q = { x: 1.5, y: 3, z: -4, cell };
      const [kind] = flickerOf(q);
      expect(flickerOf(q)).toEqual(flickerOf(q));
      if (c.light === 'dark') expect(kind).toBe(0);
      if (c.light === 'tv') expect(kind).toBe(TV);
    });
    expect(FLICKER.tvRate).toBeLessThan(3);
    for (const r of FLICKER.fireRate) expect(r / (2 * Math.PI)).toBeLessThan(3);
  });

  it('patches the shader where three has its anchors', () => {
    const material = new THREE.MeshStandardMaterial();
    addWindowFlicker(new THREE.PlaneGeometry(), [{ x: 0, y: 0, z: 0, cell: 11 }], material);
    const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
    const shader = { vertexShader, fragmentShader, uniforms: {} };
    material.onBeforeCompile(/** @type {any} */ (shader), /** @type {any} */ (null));
    expect(shader.vertexShader).toContain('vFlick = mix(1.0, fk, uFlickAmp);');
    expect(shader.fragmentShader).toContain('totalEmissiveRadiance *= vFlick;');
  });

  it('runs on walk seconds, and holds still under reduced motion and on a low tier', () => {
    const run = (ctx) => {
      const life = createRoofsLife(area)({ scene: new THREE.Scene(), sun: { intensity: 1 }, fill: { intensity: 1 }, ...ctx });
      life.update(2, 0);
      const out = { t: uniforms().uFlickT.value, amp: uniforms().uFlickAmp.value };
      life.dispose();
      expect(uniforms().uFlickAmp.value).toBe(0);
      return out;
    };
    expect(run({ reducedMotion: false })).toEqual({ t: 2, amp: 1 });
    expect(run({ reducedMotion: true }).amp).toBe(0);
    expect(run({ tier: { name: 'low' } }).amp).toBe(0);
  });
});
