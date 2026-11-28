// Greenhouse beauty pass 11: the garden grows with her. Two pooled Points; no mesh, triangle or caster.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const G = await import('../src/world/greenhousegrow.js');
const { build } = await import('../src/world/greenhouse.js');

const BEFORE = { meshes: 74, triangles: 58693 };
const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, g: G.createGrow({ scene, ...o }) }; };
const walk = (g, secs, from, to, o = {}) => { const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { const u = i / n; g.update(1 / 30, { x: from[0] + (to[0] - from[0]) * u, y: 0, z: from[1] + (to[1] - from[1]) * u }, o); } };
const alpha = (g, i) => g.points.geometry.attributes.color.array[i * 4 + 3];

describe('pass 11: the build', () => {
  it('adds no mesh and no triangle', () => {
    const scene = new THREE.Scene(); build(scene, {});
    let meshes = 0, triangles = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; });
    expect(meshes).toBeLessThanOrEqual(BEFORE.meshes); expect(triangles).toBeLessThanOrEqual(BEFORE.triangles);
  });
  it('uses no random number, no clock and no DataTexture', () => {
    const src = readFileSync(new URL('../src/world/greenhousegrow.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
  });
  it('is two noCast normal-blend Points', () => {
    const { g } = mk();
    for (const p of [g.points, g.prints]) { expect(p.isPoints).toBe(true); expect(p.castShadow).toBe(false); expect(p.userData.noCast).toBe(true); expect(p.material.blending).toBe(THREE.NormalBlending); }
  });
});

describe('memory and progress', () => {
  it('more buds show on later visits, and the same ones come first', () => {
    expect(G.budsShown(0)).toBeLessThan(G.budsShown(3)); expect(G.budsShown(3)).toBeLessThan(G.budsShown(6)); expect(G.budsShown(99)).toBe(28);
    const shown = (v) => { const { g } = mk({ visits: v }); g.update(1 / 30, { x: 0, y: 0, z: 0 }); return g.bud.map((b, i) => alpha(g, i) > 0 ? i : -1).filter((i) => i >= 0); };
    const a = shown(0), b = shown(4); expect(b.length).toBeGreaterThan(a.length); for (const i of a) expect(b).toContain(i);
  });
  it('a bud opens as she passes and stays open', () => {
    const { g } = mk({ visits: 6 }); const b = g.bud[0];
    walk(g, 0.2, [200, 200], [200, 200]); expect(b.open).toBe(0);
    walk(g, 2, [b.x, b.z], [b.x, b.z]); expect(b.open).toBe(1);
    walk(g, 1, [200, 200], [200, 200]); expect(b.open).toBe(1);
  });
  it('the tray comes up over minutes', () => {
    const { g } = mk(); const size = () => g.points.geometry.attributes.aSize.array[28 + 10];
    walk(g, 20, [0, 0], [0, 0]); const early = size(); walk(g, 200, [0, 0], [0, 0]); expect(size()).toBeGreaterThan(early + 0.1);
  });
  it('the vine reaches toward her when near and lets go when away', () => {
    const { g } = mk(); walk(g, 10, [-8, 26], [-8, 26]); const near = g.state.vine; expect(near).toBeGreaterThan(0.3);
    walk(g, 40, [30, 0], [30, 0]); expect(g.state.vine).toBeLessThan(near * 0.2);
  });
});

describe('prints, rings and the butterfly', () => {
  it('prints are a ring of at most 48 that dry out in about a minute, only on the tiles', () => {
    const { g } = mk(); walk(g, 20, [0, -2], [0, -16]); walk(g, 20, [0, -16], [0, -2]); expect(g.state.prints).toBeGreaterThan(48); expect(g.printCount).toBeLessThanOrEqual(48); expect(g.printCount).toBeGreaterThan(20);
    const { g: h } = mk(); walk(h, 10, [30, -20], [30, -40]); expect(h.state.prints).toBe(0); // off the tiles
    walk(g, 62, [0, -2], [0, -2]); expect(g.printCount).toBe(0); expect(g.prints.visible).toBe(false);
    expect(g.prints.geometry.attributes.position.count).toBe(48);
  });
  it('a held can drips rings (at most 4), none in reduced motion', () => {
    const { g } = mk(); walk(g, 3, [0, -5], [0, -5], { held: true }); let n = 0; const a = g.points.geometry.attributes.color.array; for (let i = 0; i < a.length / 4; i++) if (a[i * 4 + 3] > 0.01 && Math.abs(g.points.geometry.attributes.position.array[i * 3 + 1] - 0.05) < 0.01) n++;
    expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(24);
    const r = mk({ reducedMotion: true }).g; walk(r, 3, [0, -5], [0, -5], { held: true }); const b = r.points.geometry.attributes.color.array; for (let i = 0; i < b.length / 4; i++) if (Math.abs(r.points.geometry.attributes.position.array[i * 3 + 1] - 0.05) < 0.01) expect(b[i * 4 + 3]).toBe(0);
  });
  it('the butterfly learns the bench she lingers at, and lifts off when she comes close', () => {
    const { g } = mk(); const b = G.BENCHES.find((x) => x.id === 'sunny');
    walk(g, 2, [b.x + 2.5, b.z], [b.x + 2.5, b.z], { idle: 3 }); expect(g.favourite).toBeNull();
    walk(g, 5, [b.x + 2.5, b.z], [b.x + 2.5, b.z], { idle: 3 }); expect(g.favourite).toBe('sunny');
    const last = g.points.geometry.attributes.position.array.length / 3 - 1, pos = g.points.geometry.attributes.position.array;
    expect(pos[last * 3 + 1]).toBeCloseTo(b.top, 3);
    walk(g, 1, [b.x + 1, b.z], [b.x + 1, b.z], { idle: 0 }); expect(g.state.bf.mode).toBe('fly'); expect(pos[last * 3 + 1]).toBeGreaterThan(b.top + 0.3);
  });
  it('lite has fewer slots; dispose frees both Points', () => {
    expect(mk({ lite: true }).g.points.geometry.attributes.position.count).toBeLessThan(mk().g.points.geometry.attributes.position.count);
    const { scene, g } = mk(); expect(scene.children.length).toBe(2); g.dispose(); expect(scene.children.length).toBe(0); g.update(1, { x: 0, y: 0, z: 0 });
  });
  it('nothing grows: slot arrays keep their size over a long walk', () => {
    const { g } = mk(); const n = g.points.geometry.attributes.position.array.length; walk(g, 300, [0, 0], [10, -30], { held: true }); expect(g.points.geometry.attributes.position.array.length).toBe(n);
  });
});
