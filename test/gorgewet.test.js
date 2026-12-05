// The Gorge's wet seep streaks (beauty GRG-1): shader colour only.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  patchRockMaterial, wetRock, ROCK_FRAGMENT, ROCK_DAY_FRAGMENT, ROCK_WET_FRAGMENT,
} from '../src/world/rockshade.js';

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
const matOf = (group) => /** @type {THREE.Mesh} */ (group.children[0]).material;

describe('wet streaks on the Gorge rock', () => {
  it('wetRock gives the high tier the streaks and its own program', () => {
    for (const quality of [undefined, 'high', { name: 'high' }]) {
      const rock = rockOf();
      wetRock(rock, quality);
      const mat = /** @type {THREE.Material} */ (matOf(rock));
      expect(compiled(mat)).toContain('rwet');
      expect(mat.customProgramCacheKey()).toBe('gorge-rock-v3-wet');
    }
  });

  it('the clear day keeps them', () => {
    const rock = rockOf();
    wetRock(rock, 'high');
    const mat = /** @type {THREE.Material} */ (matOf(rock));
    mat.userData.rockDay = true;
    expect(compiled(mat)).toContain('rwet');
    expect(mat.customProgramCacheKey()).toBe('gorge-rock-v3-day-wet');
  });

  it('the low tiers draw none', () => {
    for (const quality of ['low', { name: 'low' }]) {
      const rock = rockOf();
      wetRock(rock, quality);
      const mat = /** @type {THREE.Material} */ (matOf(rock));
      expect(compiled(mat)).not.toContain('rwet');
      expect(mat.customProgramCacheKey()).toBe('gorge-rock-v3');
    }
  });

  it('unmarked rock is dry, and the streaks are still, branch-free arithmetic', () => {
    expect(ROCK_FRAGMENT).not.toContain('rwet');
    expect(ROCK_DAY_FRAGMENT).not.toContain('rwet');
    expect(ROCK_WET_FRAGMENT).toContain('rwet');
    expect(ROCK_WET_FRAGMENT).not.toMatch(/\bif\s*\(|\bfor\s*\(|\bsin\s*\(|texture|uTime/);
    expect(ROCK_WET_FRAGMENT.match(/\bvnoise\s*\(/g)).toHaveLength(ROCK_FRAGMENT.match(/\bvnoise\s*\(/g)?.length ?? 0);
  });
});
