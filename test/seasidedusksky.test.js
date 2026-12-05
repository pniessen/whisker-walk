// SEA-3: the Seaside's dusk sky asks sky.js for the warm low-sun band.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { build } = await import('../src/world/seaside.js');

describe('seaside: the dusk sky', () => {
  it('opts in to a low-sun band warmer (more red than blue) than its horizon', () => {
    const { skyDusk } = build(new THREE.Scene(), {});
    expect(skyDusk.warm).toBeTypeOf('number');
    const redOverBlue = (hex) => (hex >> 16) - (hex & 255);
    expect(redOverBlue(skyDusk.warm)).toBeGreaterThan(redOverBlue(skyDusk.horizon));
  });
});
