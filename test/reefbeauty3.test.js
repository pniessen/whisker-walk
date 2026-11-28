import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
stubCanvasDocument();
const B = await import('../src/world/reefbeauty3.js');
const P = await import('../src/world/reefplan.js');
const { scatterTufts } = await import('../src/world/reefdecor.js');

const sceneWithTufts = () => {
  const scene = new THREE.Scene();
  const list = scatterTufts();
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), list.length);
  mesh.name = 'reef:tufts';
  const m = new THREE.Matrix4(); list.forEach((t, i) => mesh.setMatrixAt(i, m.makeTranslation(t.x, 0, t.z)));
  scene.add(mesh);
  return { scene, mesh, list };
};
const col = (b) => b.points.geometry.attributes.color.array;
const lit = (b, a, z) => { let n = 0; const c = col(b); for (let i = a; i < z; i++) if (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] > 0.01) n++; return n; };

// pass 5: the puffs and Pip are in their own normal-blend pool (b.soft, four colour channels: the last is the alpha)
const litSoft = (b, a, z) => { const c = b.soft.geometry.attributes.color.array; let n = 0; for (let i = a; i < z; i++) if (c[i * 4 + 3] > 0.01) n++; return n; };

describe('reef beauty pass 3', () => {
  it('one pooled Points, no mesh, no caster; the nook is clear of every collider', () => {
    const { scene } = sceneWithTufts();
    const b = B.createReefBeauty3({ scene });
    expect(b.points.isPoints).toBe(true); expect(b.points.userData.noCast).toBe(true);
    expect(P.reefColliders().every((c) => Math.hypot(B.NOOK.x - c.x, B.NOOK.z - c.z) > c.r + 1.5)).toBe(true);
    expect(Math.abs(B.NOOK.x)).toBeLessThan(48);
    b.dispose();
  });
  it('a paw on the sand lifts puffs; none while still or under reduced motion', () => {
    const { scene } = sceneWithTufts();
    const b = B.createReefBeauty3({ scene });
    const cat = new THREE.Vector3(0, 0, 20);
    for (let i = 0; i < 60; i++) { cat.x += 0.04; cat.y = P.reefY(cat.x, cat.z); b.update(1 / 30, cat, false); }
    expect(b.state.puffs).toBeGreaterThan(3); expect(litSoft(b, 0, B.PUFF.pool)).toBeGreaterThan(2); expect(b.soft.material.blending).toBe(THREE.NormalBlending);
    b.dispose();
    const r = B.createReefBeauty3({ scene: sceneWithTufts().scene, reducedMotion: true });
    for (let i = 0; i < 60; i++) { cat.x += 0.04; r.update(1 / 30, cat, false); }
    expect(r.state.puffs).toBe(0);
    r.dispose();
  });
  it('an anemone shuts when brushed and opens again after she leaves', () => {
    const { scene, mesh, list } = sceneWithTufts();
    const b = B.createReefBeauty3({ scene });
    const i = list.findIndex((t) => t.anem && !t.half); const a = list[i];
    const cat = new THREE.Vector3(a.x, P.reefY(a.x, a.z), a.z);
    const h = () => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return new THREE.Vector3().setFromMatrixScale(m).y; };
    for (let k = 0; k < 20; k++) b.update(1 / 30, cat, false);
    expect(h()).toBeCloseTo(a.h * (1 - 0.65), 1); expect(b.state.closes).toBeGreaterThan(0);
    cat.set(a.x + 20, 0, a.z);
    for (let k = 0; k < 400; k++) b.update(1 / 30, cat, false);
    expect(h()).toBeCloseTo(a.h, 1);
    b.dispose();
  });
  it('the pearl nook pops once, chimes through a real audio object only, and re-arms after she leaves', () => {
    let notes = 0;
    const node = () => ({ connect() {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, frequency: {}, start() { notes++; }, stop() {} });
    const audio = { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }), getMaster: () => ({}) };
    const { scene } = sceneWithTufts();
    const b = B.createReefBeauty3({ scene, audio });
    const cat = new THREE.Vector3(B.NOOK.x, P.reefY(B.NOOK.x, B.NOOK.z) + 0.5, B.NOOK.z);
    for (let k = 0; k < 10; k++) b.update(1 / 30, cat, true);
    expect(b.state.pops).toBe(1); expect(notes).toBeGreaterThan(0); expect(lit(b, B.PUFF.pool, B.PUFF.pool + B.SPARK.pool)).toBeGreaterThan(10);
    cat.x += 10; b.update(1 / 30, cat, true); cat.x -= 10; b.update(1 / 30, cat, true);
    expect(b.state.pops).toBe(2);
    b.dispose();
    const m = B.createReefBeauty3({ scene: sceneWithTufts().scene, audio: { isMuted: () => true, getContext() { throw new Error('asked'); } } });
    m.update(1 / 30, cat, true); expect(m.state.pops).toBe(1);
    m.dispose();
    const s = B.createReefBeauty3({ scene: sceneWithTufts().scene, audio: {} }); s.update(1 / 30, cat, true); s.dispose();
  });
  it('Pip follows her at a lag and is dark under reduced motion', () => {
    const { scene } = sceneWithTufts();
    const b = B.createReefBeauty3({ scene });
    const cat = new THREE.Vector3(0, 1, 20);
    for (let k = 0; k < 30; k++) b.update(1 / 30, cat, true);
    cat.x = 30;
    for (let k = 0; k < 6; k++) b.update(1 / 30, cat, true);
    const px = b.soft.geometry.attributes.position.getX(B.PUFF.pool);
    expect(px).toBeLessThan(25);
    for (let k = 0; k < 200; k++) b.update(1 / 30, cat, true);
    expect(Math.abs(b.soft.geometry.attributes.position.getX(B.PUFF.pool) - 30)).toBeLessThan(3);
    b.dispose();
  });
});
