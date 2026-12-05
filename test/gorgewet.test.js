// The Gorge's wet seep streaks (beauty GRG-1): shader colour only.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { patchRockMaterial } from '../src/world/rockshade.js';
import { wetRock, ROCK_WET_FRAGMENT } from '../src/world/rockwet.js';

const rockOf = () => {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.BufferGeometry(), patchRockMaterial(new THREE.MeshStandardMaterial())));
  return group;
};
const compiled = (/** @type {THREE.Material} */ mat) => {
  const shader = /** @type {any} */ ({ ...THREE.ShaderLib.standard, uniforms: {} });
  mat.onBeforeCompile(shader, /** @type {any} */ (null));
  return shader.fragmentShader;
};
const matOf = (/** @type {THREE.Group} */ group) => /** @type {THREE.Material} */ (/** @type {THREE.Mesh} */ (group.children[0]).material);

describe('wet streaks on the Gorge rock', () => {
  it('wetRock gives the high tier the streaks, on top of the rock patch, as its own program', () => {
    for (const quality of [undefined, 'high', { name: 'high' }]) {
      const rock = rockOf();
      wetRock(rock, quality);
      const shader = compiled(matOf(rock));
      expect(shader).toContain('rwet');
      expect(shader).toContain('rockHash'); // the rock patch is still there
      expect(matOf(rock).customProgramCacheKey()).toBe('gorge-rock-v3-wet');
    }
  });

  it('the clear day keeps them', () => {
    const rock = rockOf();
    wetRock(rock, 'high');
    matOf(rock).userData.rockDay = true;
    expect(compiled(matOf(rock))).toContain('rwet');
    expect(matOf(rock).customProgramCacheKey()).toBe('gorge-rock-v3-day-wet');
  });

  it('the low tiers draw none', () => {
    for (const quality of ['low', { name: 'low' }]) {
      const rock = rockOf();
      wetRock(rock, quality);
      expect(compiled(matOf(rock))).not.toContain('rwet');
      expect(matOf(rock).customProgramCacheKey()).toBe('gorge-rock-v3');
    }
  });

  it('the streaks are still, branch-free arithmetic with no noise calls', () => {
    expect(ROCK_WET_FRAGMENT).toContain('rwet');
    expect(ROCK_WET_FRAGMENT).not.toMatch(/\bif\s*\(|\bfor\s*\(|\bsin\s*\(|\bvnoise\s*\(|texture|uTime/);
  });
});
