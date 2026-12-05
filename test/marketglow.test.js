import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createDuskGlow, glowPools, glowBulbs, GLOW_LOOK } from '../src/world/marketglow.js';
import { STALLS, CAFE, MARKET_BOUNDS, buntingPoint, POLE_H, MAST_TOP, FOUNTAIN, fromStall } from '../src/world/marketplan.js';

const shops = STALLS.filter((s) => s.w > 0);

describe('Market beauty MKT-2: string bulbs and light pools at dusk', () => {
  it('is on a dusk walk only, and not on the lite rung', () => {
    const scene = new THREE.Scene();
    expect(createDuskGlow(scene, { dusk: false })).toBe(null);
    expect(createDuskGlow(scene, { dusk: true, tier: { name: 'low' } })).toBe(null);
    expect(createDuskGlow(scene, { dusk: true, tier: { rung: 3 } })).toBe(null);
    expect(createDuskGlow(null, { dusk: true })).toBe(null);
    expect(scene.children.length).toBe(0);
  });
  it('is one additive mesh that casts nothing, and is gone after dispose', () => {
    const scene = new THREE.Scene();
    const glow = createDuskGlow(scene, { dusk: true });
    expect(scene.children).toEqual([glow.mesh]);
    expect(glow.mesh.castShadow).toBe(false);
    expect(glow.mesh.material.blending).toBe(THREE.AdditiveBlending);
    expect(glow.mesh.material.depthWrite).toBe(false);
    expect(glow.mesh.geometry.index.count / 3).toBeLessThan(2000);
    glow.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('pools under every stall and cafe table, inside the square', () => {
    expect(glowPools().length).toBe(shops.length + CAFE.tables.length);
    for (const p of glowPools()) {
      expect(p.x).toBeGreaterThan(MARKET_BOUNDS.minX);
      expect(p.x).toBeLessThan(MARKET_BOUNDS.maxX);
      expect(p.z).toBeGreaterThan(MARKET_BOUNDS.minZ);
      expect(p.z).toBeLessThan(MARKET_BOUNDS.maxZ);
    }
  });
  it('hangs every bulb just under a bunting string, well over her head', () => {
    const poles = shops.map((s) => ({ ...fromStall(s, -s.w / 2, -s.d / 2), y: POLE_H }));
    expect(buntingPoint(poles[0], 1)).toEqual({ x: FOUNTAIN.x, y: MAST_TOP, z: FOUNTAIN.z });
    const strings = poles.flatMap((a) => Array.from({ length: 401 }, (_, i) => buntingPoint(a, i / 400)));
    const bulbs = glowBulbs();
    expect(bulbs.length).toBeGreaterThan(40);
    for (const b of bulbs) {
      expect(b.y).toBeGreaterThan(3.5);
      expect(Math.min(...strings.map((p) => Math.hypot(p.x - b.x, p.y - GLOW_LOOK.drop - b.y, p.z - b.z)))).toBeLessThan(0.05);
    }
  });
  it('draws no random number of the walk\'s', () => {
    const scene = new THREE.Scene(); // (its own uuid, drawn before the count)
    const real = Math.random;
    let drawn = 0;
    Math.random = () => { drawn += 1; return real(); };
    try { createDuskGlow(scene, { dusk: true })?.dispose(); } finally { Math.random = real; }
    expect(drawn).toBe(0);
  });
});
