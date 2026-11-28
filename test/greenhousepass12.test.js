// Greenhouse beauty pass 12: seasons, three story props, the rainbow, the ladybirds. One pooled Points and one decal mesh; net-zero frame.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const S = await import('../src/world/greenhouseseasons.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 88, triangles: 59981 };
const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: S.createSeasons({ scene, ...o }) }; };
const run = (s, secs, o = {}) => { for (let i = 0; i < secs * 30; i++) s.update(1 / 30, { x: 0, y: 0, z: 30 }, o); };
const alphas = (s) => s.points.geometry.attributes.color.array;
const lit = (s) => { const a = alphas(s); let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.02) n++; return n; };

describe('pass 12: the frame stays net zero', () => {
  it('whole frame (build + life) has no more meshes or triangles than before, and no new caster', () => {
    const scene = new THREE.Scene(); const area = build(scene, {}); area.life({ scene, ground: { y: () => 0 } });
    let meshes = 0, tris = 0, casters = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.castShadow) casters++; });
    expect(meshes).toBeLessThanOrEqual(BEFORE.meshes); expect(tris).toBeLessThanOrEqual(BEFORE.triangles);
    expect(scene.getObjectByName('ghDecals').castShadow).toBe(false); expect(casters).toBeLessThanOrEqual(8);
  });
  it('uses no random number, no clock, no DataTexture', () => {
    expect(readFileSync(new URL('../src/world/greenhouseseasons.js', import.meta.url), 'utf8')).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
  });
  it('is a noCast normal-blend Points', () => {
    const { s } = mk(); expect(s.points.userData.noCast).toBe(true); expect(s.points.material.blending).toBe(THREE.NormalBlending);
  });
});

describe('the seasons and the props', () => {
  it('each season shows its own dots', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter']) { const { s } = mk({ season }); run(s, 3); expect(lit(s), season).toBeGreaterThan(8); }
  });
  it('the cups spin faster with more wind, and not at all in reduced motion', () => {
    const a = mk().s; run(a, 2, { wind: 0.1 }); const b = mk().s; run(b, 2, { wind: 0.9 }); expect(b.state.spin).toBeGreaterThan(a.state.spin * 1.5);
    const r = mk({ reducedMotion: true }).s; run(r, 2, { wind: 0.9 }); expect(r.state.spin).toBe(0);
  });
  it('the rainbow needs the sprinklers, a low sun and the walk\'s roll', () => {
    const on = (o, spray) => { const { s } = mk({ roll: 1, ...o }); run(s, 6, { spray }); return s.rainbowShown; };
    expect(on({ hour: 17 }, true)).toBe(true); expect(on({ hour: 12 }, true)).toBe(false); expect(on({ hour: 17 }, false)).toBe(false);
    const { s } = mk({ roll: 0, hour: 17 }); run(s, 6, { spray: true }); expect(s.rainbowShown).toBe(false);
  });
  it('the rainbow goes away again, and nothing grows', () => {
    const { s } = mk({ roll: 1, hour: 17 }); const n = s.points.geometry.attributes.position.array.length; run(s, 6, { spray: true }); run(s, 12, { spray: false }); expect(s.rainbowShown).toBe(false); expect(s.points.geometry.attributes.position.array.length).toBe(n);
  });
  it('lite has fewer dots; dispose frees both objects', () => {
    expect(mk({ lite: true }).s.points.geometry.attributes.position.count).toBeLessThan(mk().s.points.geometry.attributes.position.count);
    const { scene, s } = mk(); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0); s.update(1, null);
  });
});
