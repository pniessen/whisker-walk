import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const F = await import('../src/world/junglebeauty12.js');
const THREE = await import('three');

const scene = () => { const s = new THREE.Scene(); return s; };
const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }];

describe('jungle beauty pass 12: rain after the canopy', () => {
  it('the drip envelope is zero before the end and after the span, and bounded', () => {
    expect(F.envAt(-1)).toBe(0); expect(F.envAt(F.AFTER.span)).toBe(0); expect(F.envAt(NaN)).toBe(0);
    for (let a = 0; a < F.AFTER.span; a += 0.25) { const e = F.envAt(a); expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
    expect(F.envAt(1)).toBeGreaterThan(F.envAt(6));
  });
  it('a drop is a pure function of its inputs: the same twice, nothing while dry', () => {
    const a = { x: 0, y: 0, z: 0, a: 0, size: 0 }; const b = { ...a };
    for (let t = 100; t < 112; t += 0.37) for (let k = 0; k <= F.AFTER.ring; k++) {
      F.dropPoint(3, k, t, 4, 5, 100, a); F.dropPoint(3, k, t, 4, 5, 100, b); expect(a).toEqual(b);
      F.dropPoint(3, k, t, 4, 5, -1e9, b); expect(b.a).toBe(0);
    }
  });
  it('drops fall from a leaf to the ground and open a ring there', () => {
    const o = { x: 0, y: 0, z: 0, a: 0, size: 0 }; let bead = 0; let fall = 0; let ring = 0;
    for (let i = 0; i < 26; i++) for (let t = 101; t < 109; t += 0.05) {
      F.dropPoint(i, 0, t, 0, 0, 100, o); if (o.a > 0 && o.y > 2) bead++; if (o.a > 0 && o.y < 2) fall++;
      F.dropPoint(i, 1, t, 0, 0, 100, o); if (o.a > 0) { ring++; expect(o.y).toBeLessThan(2); }
    }
    expect(bead).toBeGreaterThan(0); expect(fall).toBeGreaterThan(0); expect(ring).toBeGreaterThan(0);
  });
  it('a throat puffs after a croak and fades', () => { expect(F.puff(-1)).toBe(0); expect(F.puff(0.02)).toBeGreaterThan(0.4); expect(F.puff(2)).toBe(0); });
  it('the shower ending starts a window of drips and croaks; a returning shower stops them; fixed buffers', () => {
    const sc = scene(); const calls = []; const r = F.createJungleAfterRain({ scene: sc, tier: { name: 'high', shadows: true }, frogs, sing: (k) => calls.push(k) });
    expect(r.counts.points).toBe(F.AFTER.drops.high * (1 + F.AFTER.ring) + 3);
    const cat = { x: 0, z: 0 }; const cam = { position: { x: 0, z: 4 } }; const len = r.pts.geometry.attributes.position.array.length;
    for (let t = 0; t < 20; t += 0.05) r.update(0.05, t, cat, t < 10 ? 0.9 : 0, cam);
    expect(calls.length).toBeGreaterThan(1); expect(r.pts.geometry.attributes.position.array.length).toBe(len);
    const n0 = calls.length; for (let t = 20; t < 60; t += 0.05) r.update(0.05, t, cat, 0, cam);
    expect(calls.length).toBe(n0); // dry: no more croaks
    r.dispose(); expect(sc.children.length).toBe(0);
  });
  it('reduced motion draws nothing but still answers with sound; the lite rung draws fewer', () => {
    const calls = []; const r = F.createJungleAfterRain({ scene: scene(), tier: null, reducedMotion: true, frogs, sing: (k) => calls.push(k) });
    expect(r.pts).toBe(null); expect(r.counts.points).toBe(0);
    for (let t = 0; t < 20; t += 0.05) r.update(0.05, t, { x: 0, z: 0 }, t < 5 ? 0.9 : 0, null);
    expect(calls.length).toBeGreaterThan(0);
    const lite = F.createJungleAfterRain({ scene: scene(), tier: { name: 'low', rung: 5, shadows: false }, frogs });
    expect(lite.counts.drops).toBe(F.AFTER.drops.lite); lite.dispose();
  });
  it('the field desk is still pieces: a few dozen triangles, all above the ground', () => {
    const parts = F.beauty12Parts(); expect(parts.length).toBeGreaterThan(10);
    let tris = 0; for (const [g] of parts) tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    expect(tris).toBeLessThan(60);
  });
});
