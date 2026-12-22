// The nature kit's ground (src/world/natureground*.js): same seed same result, triangle and draw caps per tier, LITE draws nothing, reduced motion holds still,
// dispose frees everything, update allocates nothing, the path is the calmest strip, every edge is soft, the grain fades with distance, and the material survives the walk's clone.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import * as K from '../src/world/natureground.js';
import { readSource } from './helpers/readsrc.js';

const BOX = { minX: -12, maxX: 12, minZ: -10, maxZ: 10 };
const PATHS = [{ w: 1.6, segs: [[-12, 0, 12, 0]] }];
const walls = (/** @type {number} */ x, /** @type {number} */ z) => z + 9;
const water = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - 7, z - 6) - 2;
const trees = [{ x: -6, z: 5, r: 0.4 }];
const recipe = (/** @type {Record<string, unknown>} */ more = {}) => ({ ground: /** @type {const} */ ('turf'), box: BOX, size: 96, seed: 5, paths: PATHS, walls, water, trees, ...more });
/** The map's texel at (x, z): [r, g, b, mode 0..255]. */
const texel = (/** @type {{ w: number, h: number, data: Uint8Array }} */ m, /** @type {number} */ x, /** @type {number} */ z) => {
  const i = Math.min(m.w - 1, Math.floor(((x - BOX.minX) / (BOX.maxX - BOX.minX)) * m.w)), j = Math.min(m.h - 1, Math.floor(((z - BOX.minZ) / (BOX.maxZ - BOX.minZ)) * m.h)), o = (j * m.w + i) * 4;
  return [m.data[o], m.data[o + 1], m.data[o + 2], m.data[o + 3]];
};
const flatPlane = () => { const g = new THREE.PlaneGeometry(24, 20, 4, 4); g.rotateX(-Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x7fa35e })); };
const scatter = (/** @type {number} */ n) => K.dressingPlacements({ box: BOX, seed: 9, tufts: n, stones: Math.round(n / 4), pebbles: Math.round(n / 2), paths: PATHS, walls, water, trees });

describe('nature kit: ground, the painted floor', () => {
  it('paints the same bytes from the same seed, other bytes from another, and never more than 1024 texels a side', () => {
    const a = K.paintBytes(recipe()), b = K.paintBytes(recipe()), c = K.paintBytes(recipe({ seed: 6 }));
    expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(true);
    expect(Buffer.from(a.data).equals(Buffer.from(c.data))).toBe(false);
    const big = K.paintBytes(recipe({ size: 4096, paths: [], trees: [], zones: [], defaults: false }));
    expect(Math.max(big.w, big.h)).toBe(K.MAX_MAP);
    expect(K.MAX_MAP).toBeLessThanOrEqual(1024);
    for (const name of Object.keys(K.GROUNDS)) expect(Buffer.from(K.patternBytes(/** @type {any} */ (name), 64).data).equals(Buffer.from(K.patternBytes(/** @type {any} */ (name), 64).data)), name).toBe(true);
  });
  it('keeps the path the calmest strip: its texture mode is lowest and its colour varies least along it', () => {
    const m = K.paintBytes(recipe());
    const along = (/** @type {number} */ z) => Array.from({ length: 20 }, (_, k) => texel(m, -10 + k, z));
    const spread = (/** @type {number[][]} */ row) => { const l = row.map((t) => t[0] + t[1] + t[2]); return Math.max(...l) - Math.min(...l); };
    const path = along(0), field = along(-4.5);
    expect(Math.max(...path.map((t) => t[3]))).toBeLessThan(Math.min(...field.map((t) => t[3])));
    expect(spread(path)).toBeLessThan(spread(field));
  });
  it('blends every zone softly: no jump between neighbouring texels across a path edge, a wall foot or a tree foot', () => {
    const m = K.paintBytes(recipe({ size: 256 }));
    let worst = 0;
    for (let j = 1; j < m.h; j++) for (let i = 1; i < m.w; i++) {
      const o = (j * m.w + i) * 4, l = (j * m.w + i - 1) * 4, d = ((j - 1) * m.w + i) * 4;
      for (let q = 0; q < 4; q++) worst = Math.max(worst, Math.abs(m.data[o + q] - m.data[l + q]), Math.abs(m.data[o + q] - m.data[d + q]));
    }
    expect(worst).toBeLessThan(40); // a hard edge (a line) would jump by the whole difference between two grounds, well over a hundred
  });
  it('paints scree at the wall foot, a wet edge at the water and litter at the tree foot (the default zones), and none of them with defaults off', () => {
    const m = K.paintBytes(recipe()), bare = K.paintBytes(recipe({ defaults: false, paths: [] }));
    expect(texel(m, 0, -9.6)[3]).toBeGreaterThan(texel(bare, 0, -9.6)[3]); // stony mode at the wall foot
    const lum = (/** @type {number[]} */ t) => t[0] + t[1] + t[2];
    expect(lum(texel(m, 7, 3.6))).not.toBe(lum(texel(bare, 7, 3.6)));
    expect(lum(texel(m, -6, 5.6))).not.toBe(lum(texel(bare, -6, 5.6)));
  });
  it('lays its own surface on rolling heights (one draw, polygon-offset), or paints a world mesh with no new draw and gives the old material back', () => {
    const heightAt = (/** @type {number} */ x, /** @type {number} */ z) => Math.sin(x * 0.4) + Math.cos(z * 0.3);
    const own = K.makePaintedGround(recipe({ heightAt, cell: 2 }));
    const pos = own.object.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 7) expect(pos.getY(i)).toBeCloseTo(heightAt(pos.getX(i), pos.getZ(i)) + 0.004, 4);
    expect(own.stats.draws).toBe(1);
    expect(own.material.polygonOffset).toBe(true);
    own.dispose();
    const plane = flatPlane(), before = plane.material;
    const on = K.makePaintedGround(recipe({ onto: plane }));
    expect(plane.material).toBe(on.material);
    expect(on.stats.draws).toBe(0);
    on.dispose();
    expect(plane.material).toBe(before);
  });
  it('keeps its patch through a clone (the walk tints a clone of the ground at dusk and in rain), sharing the textures and the uniforms', () => {
    const p = K.makePaintedGround(recipe({ onto: flatPlane() })), copy = /** @type {K.PaintedGroundMaterial} */ (p.material.clone());
    expect(copy).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(copy.ngUniforms).toBe(p.material.ngUniforms);
    expect(copy.customProgramCacheKey()).toBe(p.material.customProgramCacheKey());
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>' };
    copy.onBeforeCompile(/** @type {any} */ (shader), /** @type {any} */ (null));
    expect(shader.fragmentShader).toContain('ngPat');
    expect(Object.keys(shader.uniforms)).toContain('ngMap');
    copy.dispose(); p.dispose();
  });
  it('fades the grain out with distance from the eye, and takes a grain strength from 0 to 1 (0.5 by default)', () => {
    expect(K.GRAIN_FADE[0]).toBeGreaterThan(2);
    expect(K.GRAIN_FADE[1]).toBeLessThan(30);
    const src = readSource('src/world/naturegroundmat.js');
    expect(src).toMatch(/smoothstep\( ngFade\.x, ngFade\.y, length\( vViewPosition \) \)/);
    expect(src).toMatch(/LinearMipmapLinearFilter/);
    const g = (/** @type {number | undefined} */ grain) => { const p = K.makePaintedGround(recipe({ onto: flatPlane(), grain })), v = p.material.ngUniforms.ngGrain.value; p.dispose(); return v; };
    expect(g(undefined)).toBeCloseTo(g(0.5), 6);
    expect(g(0)).toBe(0);
    expect(g(1)).toBeGreaterThan(g(0.5));
    expect(g(7)).toBe(g(1));
  });
  it('tiers: LOW keeps the pattern with less grain, LITE shows the colours only (no pattern, no grain)', () => {
    const p = K.makePaintedGround(recipe({ onto: flatPlane() })), U = p.material.ngUniforms;
    const high = U.ngGrain.value;
    p.setTier({ name: 'low', rung: 3 });
    expect(U.ngAmt.value.z).toBe(1);
    expect(U.ngGrain.value).toBeLessThan(high);
    p.setTier({ name: 'low', label: 'lite', rung: 5 });
    expect(U.ngAmt.value.z).toBe(0);
    expect(U.ngGrain.value).toBe(0);
    p.dispose();
  });
  it('holds still (reduced motion or not, update changes nothing) and frees its textures, material and own geometry on dispose', () => {
    const p = K.makePaintedGround(recipe({ reducedMotion: true }));
    const U = p.material.ngUniforms, snap = JSON.stringify([U.ngAmt.value, U.ngGrain.value, U.ngBox.value]);
    for (let t = 0; t < 30; t += 0.5) p.update(t, { x: t, z: 0 });
    expect(JSON.stringify([U.ngAmt.value, U.ngGrain.value, U.ngBox.value])).toBe(snap);
    /** @type {string[]} */ const freed = [];
    U.ngMap.value.addEventListener('dispose', () => freed.push('map'));
    U.ngPat.value.addEventListener('dispose', () => freed.push('pattern'));
    p.material.addEventListener('dispose', () => freed.push('material'));
    p.object.geometry.addEventListener('dispose', () => freed.push('geometry'));
    p.dispose();
    expect(freed.sort()).toEqual(['geometry', 'map', 'material', 'pattern']);
    expect(() => p.dispose()).not.toThrow();
  });
});

describe('nature kit: ground, the dressing', () => {
  it('scatters the same places from the same seed, never on a path or in water, and thicker at the path and wall edges', () => {
    const a = scatter(200), b = scatter(200);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(200);
    for (const p of a) {
      expect(K.pathGap(PATHS, p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(0);
      expect(water(p.x, p.z)).toBeGreaterThan(0.5);
    }
    const tufts = a.filter((p) => p.kind === 'tuft');
    const edge = tufts.filter((p) => Math.abs(p.z) < 3 || p.z < -7).length / 9, open = tufts.filter((p) => Math.abs(p.z) >= 3 && p.z >= -7).length / 11; // tufts per metre of depth
    expect(edge).toBeGreaterThan(open);
  });
  it('is one mesh, one draw, under its triangle caps on HIGH, about half on LOW, nothing on LITE', () => {
    const placements = scatter(900);
    const high = K.makeGroundDressing({ placements, seed: 3 });
    const low = K.makeGroundDressing({ placements, seed: 3, tier: { name: 'low', rung: 3 } });
    const lite = K.makeGroundDressing({ placements, seed: 3, tier: 'lite' });
    expect(high.stats.draws).toBe(1);
    expect(/** @type {THREE.Mesh} */ (high.object).isMesh).toBe(true);
    const cap = K.DRESS_CAPS.tuft * K.DRESS_TRIANGLES.tuft + K.DRESS_CAPS.stone * K.DRESS_TRIANGLES.stone + K.DRESS_CAPS.pebble * K.DRESS_TRIANGLES.pebble;
    expect(high.stats.triangles).toBeLessThanOrEqual(cap);
    expect(high.stats.triangles).toBe(/** @type {THREE.Mesh} */ (high.object).geometry.attributes.position.count / 3);
    for (const k of /** @type {const} */ (['tuft', 'stone', 'pebble'])) expect(placements.filter((p) => p.kind === k).length).toBeGreaterThan(0);
    expect(low.stats.count / high.stats.count).toBeGreaterThan(0.35);
    expect(low.stats.count / high.stats.count).toBeLessThan(0.65);
    expect(lite.stats).toEqual({ count: 0, triangles: 0, draws: 0 });
    expect(/** @type {THREE.Group} */ (lite.object).children).toHaveLength(0);
    for (const d of [high, low, lite]) d.dispose();
  });
  it('builds the same geometry from the same seed, holds still, and stands every piece on the heights given (stones sunk into the slope)', () => {
    const heightAt = (/** @type {number} */ x, /** @type {number} */ z) => 0.3 * x + Math.sin(z);
    const placements = K.dressingPlacements({ box: BOX, seed: 4, tufts: 20, stones: 10, pebbles: 10, heightAt });
    const a = K.makeGroundDressing({ placements, seed: 2, heightAt, reducedMotion: true }), b = K.makeGroundDressing({ placements, seed: 2, heightAt });
    const pa = /** @type {THREE.Mesh} */ (a.object).geometry.attributes.position.array, pb = /** @type {THREE.Mesh} */ (b.object).geometry.attributes.position.array;
    expect(Buffer.from(pa.buffer).equals(Buffer.from(pb.buffer))).toBe(true);
    const snap = Float32Array.from(pa);
    for (let t = 0; t < 10; t += 0.25) a.update(t, { x: 0, z: t });
    expect(Buffer.from(pa.buffer).equals(Buffer.from(snap.buffer))).toBe(true);
    const g = /** @type {THREE.Mesh} */ (a.object).geometry;
    g.computeBoundingBox();
    expect(/** @type {THREE.Box3} */ (g.boundingBox).max.y).toBeLessThan(0.3 * BOX.maxX + 1 + 0.6);
    for (const p of placements) expect(p.y).toBeCloseTo(heightAt(p.x, p.z), 2);
    a.dispose(); b.dispose();
  });
  it('frees its geometry and material on dispose, and update allocates nothing', () => {
    const d = K.makeGroundDressing({ placements: scatter(60), seed: 1 }), m = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>} */ (d.object);
    /** @type {string[]} */ const freed = [];
    m.geometry.addEventListener('dispose', () => freed.push('geometry'));
    m.material.addEventListener('dispose', () => freed.push('material'));
    const p = K.makePaintedGround(recipe({ onto: flatPlane() })), cat = { x: 0, z: 0 };
    for (let i = 0; i < 50; i++) { d.update(i * 0.016, cat); p.update(i * 0.016, cat); }
    const before = process.memoryUsage().heapUsed;
    for (let i = 50; i < 20050; i++) { cat.x += 0.0001; d.update(i * 0.016, cat); p.update(i * 0.016, cat); }
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(3_000_000);
    d.dispose(); p.dispose();
    expect(freed.sort()).toEqual(['geometry', 'material']);
  });
});

describe('nature kit: ground, the rules', () => {
  it('draws no random number, reads no clock of its own, adds no light, no collider and no see-through layer, and each file stays under 500 lines', () => {
    for (const f of ['natureground', 'naturegroundlooks', 'naturegroundpaint', 'naturegroundmat', 'naturegrounddress']) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random|Date\.now\(\)\s*[-+*/]|new THREE\.\w*Light|transparent:\s*true|colliders?\s*[:=]/);
      expect(src.split('\n').length, f).toBeLessThan(500);
    }
  });
});
