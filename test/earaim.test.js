import { describe, it, expect } from 'vitest';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { aimEars } from '../src/cat/earaim.js';
import { PERSONALITIES } from '../src/cat/brain.js';

describe('the cat notices: ears', () => {
  it.each(Object.keys(PERSONALITIES).filter((b) => b !== 'hagrid'))('%s pricks and turns toward a target', (breed) => {
    const c = buildCat(breed); animateCat(c, 'idle', 0.4, 0, false, 0);
    const { earL, earR } = c.userData.parts; const z0 = [earL.rotation.z, earR.rotation.z];
    aimEars(c, { x: -4, y: 0, z: -1 }, 1);
    expect(earL.rotation.y).toBeGreaterThan(0.05); expect(earR.rotation.y).toBeGreaterThan(0.05);
    expect(Math.abs(earL.rotation.z)).toBeLessThan(Math.abs(z0[0])); expect(Math.abs(earR.rotation.z)).toBeLessThan(Math.abs(z0[1]));
  });
  it('turns the other way for a target on the right', () => {
    const c = buildCat('tabby'); animateCat(c, 'idle', 0.4, 0, false, 0);
    aimEars(c, { x: 4, y: 0, z: -1 }, 1);
    expect(c.userData.parts.earL.rotation.y).toBeLessThan(-0.05);
  });
  it('weight 0 or no target writes nothing; Hagrid does not throw and is untouched', () => {
    const c = buildCat('tabby'); animateCat(c, 'idle', 0.4, 0, false, 0);
    const { earL } = c.userData.parts; const r = earL.rotation.toArray().slice(0, 3);
    aimEars(c, { x: -4, y: 0, z: -1 }, 0); aimEars(c, null, 1);
    expect(earL.rotation.toArray().slice(0, 3)).toEqual(r);
    const h = buildCat('hagrid'); animateCat(h, 'idle', 0.4, 0, false, 0);
    const hr = h.userData.parts.earL.rotation.toArray().slice(0, 3);
    expect(() => aimEars(h, { x: -4, y: 0, z: -1 }, 1)).not.toThrow();
    expect(h.userData.parts.earL.rotation.toArray().slice(0, 3)).toEqual(hr);
    expect(() => aimEars({ userData: { parts: {} }, position: {}, rotation: {} }, { x: 1, z: 1 }, 1)).not.toThrow();
  });
  it('a perk expires: the pose is back to the animator\'s once the weight is 0', () => {
    const c = buildCat('tabby'); animateCat(c, 'idle', 0.4, 0, false, 0); const z = c.userData.parts.earL.rotation.z;
    aimEars(c, { x: -4, y: 0, z: -1 }, 1);
    animateCat(c, 'idle', 0.4, 0, false, 0); aimEars(c, { x: -4, y: 0, z: -1 }, 0);
    expect(c.userData.parts.earL.rotation.z).toBe(z);
  });
});
