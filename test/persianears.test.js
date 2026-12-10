import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat, catStyle } from '../src/cat/model.js';
import { SKULL } from '../src/cat/torso.js';

// Persian: ears low and wide, not tiny. Only the Persian's ear options changed; every other breed's head and ear
// values are as they were before.
const OTHER_EARS = { tabby: undefined, siamese: 1.2, black: undefined, calico: undefined, mainecoon: undefined, zeetoo: undefined, robbie: undefined, d2: undefined, digit: 1.25 };

describe('the Persian\'s ears', () => {
  it('only the Persian has an ear set; the other breeds keep their ear size and no ear set', () => {
    for (const [breed, ears] of Object.entries(OTHER_EARS)) {
      const row = /** @type {any} */ (catStyle(breed));
      expect(row.earSet, breed).toBeUndefined();
      expect(row.ears, breed).toBe(ears);
    }
    expect(/** @type {any} */ (catStyle('persian')).earSet).toBeTruthy();
  });

  it('a Persian ear is not sunk under the head: its base sits on the skull, and it is wider-set than the default', () => {
    const cat = buildCat('persian');
    cat.updateMatrixWorld(true);
    const ear = cat.userData.parts.earR, head = cat.userData.parts.head;
    const [rx, ry] = [SKULL.R * SKULL.SCALE[0], SKULL.R * SKULL.SCALE[1]];
    const x = Math.abs(ear.position.x);
    const surfaceY = ry * Math.sqrt(1 - Math.min(1, (x / rx) ** 2));
    const box = new THREE.Box3().setFromObject(ear);
    expect(head).toBeTruthy();
    expect(ear.position.y).toBeGreaterThan(surfaceY); // the centre is above the skull line, so the base is not buried
    expect(x).toBeGreaterThan(0.132);                 // wider than the shared shell ear (SHELL_EAR.at)
    expect(box.max.y).toBeGreaterThan(box.min.y);
  });

  it('other breeds build the same ear positions as before (the shared shell-ear spot)', () => {
    for (const breed of ['tabby', 'siamese', 'mainecoon']) {
      const e = buildCat(breed).userData.parts.earR;
      expect([e.position.x, e.position.z]).toEqual([0.132, 0.004]);
    }
  });
});
