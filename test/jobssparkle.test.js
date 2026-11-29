import './helpers/jobtools.js';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { createSparkle, JOB_SPARKLE_COLOR, SPARKLE_POOL } from '../src/jobs/sparkle.js';

// No jsdom here: a stub canvas is enough for CanvasTexture.
let realDocument;
beforeEach(() => {
  realDocument = globalThis.document;
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
});
afterEach(() => { globalThis.document = realDocument; });

const pointsOf = (scene) => scene.children.find((c) => c.isPoints);
const alphaCount = (pts) => { const a = pts.geometry.attributes.color; let n = 0; for (let i = 0; i < a.count; i++) if (a.getW(i) > 0) n++; return n; };

describe('job sparkle', () => {
  it('exports a hex colour and a pool of at most 48', () => {
    expect(typeof JOB_SPARKLE_COLOR).toBe('number');
    expect(SPARKLE_POOL).toBeLessThanOrEqual(48);
  });

  it('is one Points: noMerge, no shadow, normal blending, no depth write, size-attenuated', () => {
    const scene = new THREE.Scene();
    createSparkle(scene, { reduced: false });
    const pts = pointsOf(scene);
    expect(scene.children.filter((c) => c.isPoints)).toHaveLength(1);
    expect(pts.userData.noMerge).toBe(true);
    expect(pts.castShadow).toBe(false);
    expect(pts.receiveShadow).toBe(false);
    expect(pts.material.blending).toBe(THREE.NormalBlending);
    expect(pts.material.depthWrite).toBe(false);
    expect(pts.material.sizeAttenuation).toBe(true);
    expect(pts.material.map.isCanvasTexture).toBe(true);
    expect(pts.geometry.attributes.position.count).toBeLessThanOrEqual(48);
  });

  it('never shows more than 48 points, however many ids ask', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: false });
    for (let i = 0; i < 20; i++) expect(() => s.show('t' + i, { x: i, y: 0, z: 0 })).not.toThrow();
    s.update(0.1);
    const pts = pointsOf(scene);
    expect(pts.geometry.attributes.position.count).toBeLessThanOrEqual(48);
    expect(alphaCount(pts)).toBeLessThanOrEqual(48);
  });

  it('hide frees points for reuse', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: true });
    for (let i = 0; i < 6; i++) s.show('a' + i, { x: i, y: 0, z: 0 });
    s.update(0.1);
    const pts = pointsOf(scene);
    const full = alphaCount(pts);
    expect(full).toBe(48);
    s.show('late', { x: 99, y: 0, z: 0 });
    s.update(0.1);
    expect(alphaCount(pts)).toBe(48); // degraded: no room, nothing thrown
    s.hide('a0'); s.update(0.1);
    expect(alphaCount(pts)).toBe(40);
    s.show('late', { x: 99, y: 0, z: 0 }); s.update(0.1);
    expect(alphaCount(pts)).toBe(48);
    const xs = pts.geometry.attributes.position;
    let near99 = 0; for (let i = 0; i < xs.count; i++) if (Math.abs(xs.getX(i) - 99) < 2) near99++;
    expect(near99).toBe(8);
  });

  it('show on an id already shown moves it, hide of an unknown id is harmless', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: true });
    s.show('a', { x: 0, y: 0, z: 0 }); s.show('a', { x: 50, y: 0, z: 0 }); s.update(0.1);
    expect(alphaCount(pointsOf(scene))).toBe(8);
    expect(() => s.hide('nope')).not.toThrow();
    expect(() => s.pulse('nope', 1)).not.toThrow();
  });

  it('drifts upward about a metre when motion is on', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: false });
    s.show('a', { x: 0, y: 0, z: 0 }); s.update(0.01);
    const pos = pointsOf(scene).geometry.attributes.position;
    const y0 = Array.from({ length: 8 }, (_, i) => pos.getY(i));
    s.update(0.5);
    const y1 = Array.from({ length: 8 }, (_, i) => pos.getY(i));
    expect(y1.some((y, i) => y > y0[i] + 0.05)).toBe(true);
    for (let k = 0; k < 200; k++) s.update(0.05);
    for (let i = 0; i < 8; i++) { expect(pos.getY(i)).toBeGreaterThanOrEqual(-0.01); expect(pos.getY(i)).toBeLessThanOrEqual(1.8); }
  });

  it('reduced motion: positions unchanged across updates', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: true });
    s.show('a', { x: 3, y: 1, z: 2 }); s.update(0.01);
    const pos = pointsOf(scene).geometry.attributes.position;
    const before = Array.from(pos.array);
    for (let k = 0; k < 40; k++) s.update(0.1);
    expect(Array.from(pos.array)).toEqual(before);
  });

  it('pulse raises brightness and is clamped to 0..1', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: true });
    s.show('a', { x: 0, y: 0, z: 0 }); s.update(0.1);
    const col = pointsOf(scene).geometry.attributes.color;
    const a0 = col.getW(0);
    s.pulse('a', 1); s.update(0.1);
    expect(col.getW(0)).toBeGreaterThan(a0);
    s.pulse('a', 9); s.update(0.1);
    expect(col.getW(0)).toBeLessThanOrEqual(1);
  });

  it('dispose removes the object and frees geometry, material and texture', () => {
    const scene = new THREE.Scene();
    const s = createSparkle(scene, { reduced: false });
    const pts = pointsOf(scene);
    const g = vi.spyOn(pts.geometry, 'dispose');
    const m = vi.spyOn(pts.material, 'dispose');
    const t = vi.spyOn(pts.material.map, 'dispose');
    s.show('a', { x: 0, y: 0, z: 0 });
    s.dispose();
    expect(pointsOf(scene)).toBeUndefined();
    expect(g).toHaveBeenCalled(); expect(m).toHaveBeenCalled(); expect(t).toHaveBeenCalled();
    expect(() => { s.update(0.1); s.show('b', { x: 0, y: 0, z: 0 }); s.hide('b'); s.dispose(); }).not.toThrow();
  });
});
