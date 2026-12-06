// Bulbs near the camera are not drawn (src/world/holidaydecor.js): the walk's tree fade takes away a crown the camera is in or beside,
// and the unlit bulbs left behind filled a phone screen with big dark diamonds. The one glow material drops the fragments nearer the
// camera than a few metres: no extra draw, no per-frame work.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));
const { setHolidayOverride } = await import('../src/holidays.js');

function dressed(id, areaData = {}) {
  setHolidayOverride({ holiday: 'christmas', night: null });
  try { return decor.dress(id, new THREE.Scene(), areaData, { pick: 'auto' }); } finally { setHolidayOverride(null); }
}
// the material's shader as three would hand it to onBeforeCompile
function compiled(material) {
  const shader = { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader, uniforms: {} };
  material.onBeforeCompile(shader, /** @type {any} */ (null));
  return shader;
}
const cutOf = (material) => Number(/vBulbDepth < ([\d.]+)/.exec(compiled(material).fragmentShader)?.[1] ?? NaN);
const glows = (r) => r.meshes.filter((m) => m.material.isMeshBasicMaterial);

describe('bulbs near the camera', () => {
  it('outdoors, nothing of the glow mesh is drawn within 4 m of the camera', () => {
    for (const id of ['neighborhood', 'park', 'woods']) {
      const [m] = glows(dressed(id));
      const s = compiled(m.material);
      expect(s.vertexShader).toContain('vBulbDepth = - mvPosition.z;');
      expect(s.fragmentShader).toMatch(/if \(vBulbDepth < 4\.0\) discard;/);
    }
  });
  it('indoors and in the cave, where the camera sits close, the cut is nearer than the cat', () => {
    for (const id of ['house', 'crystal']) {
      for (const m of glows(dressed(id))) expect(cutOf(m.material), id).toBe(1.5);
    }
  });
  it('the wheel and carousel bulbs are cut too, and programs are shared by distance only', () => {
    const turn = () => ({ turn: new THREE.Group() });
    const r = dressed('fair', { rides: { wheel: turn(), merryGoRound: turn() } });
    const list = glows(r);
    expect(list.length).toBe(3);
    for (const m of list) expect(cutOf(m.material)).toBe(4);
    expect(new Set(list.map((m) => m.material.customProgramCacheKey())).size).toBe(1);
    expect(glows(dressed('house'))[0].material.customProgramCacheKey()).not.toBe(list[0].material.customProgramCacheKey());
  });
  it('a hidden holiday find (made with the same kit) is left whole', () => {
    const kit = decor.KIT.makeKit();
    kit.at(0, 0, 0).bead(0.1, 0, 0, 0, decor.KIT.GOLD);
    const [m] = decor.KIT.meshesOf(kit.solid, kit.glow, 'holidayFind', { reducedMotion: true, sparse: true });
    expect(compiled(m.material).fragmentShader).not.toContain('vBulbDepth');
  });
});
