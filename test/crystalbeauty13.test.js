// The Crystal Cave, beauty pass 13 (2026-11-28): readability and a growing cave. Sprouts, a lullaby and a falling star are more slots of the pooled crystal:echo Points; no triangle, mesh or caster.
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { measureWithLife } = await import('./helpers/lifebudget.js');
const { build } = await import('../src/world/crystal.js');
const E = await import('../src/world/crystalecho.js');
const G = await import('../src/world/crystalgrow.js');
const S = await import('../src/world/crystalseason.js');
const { calm } = await import('../src/world/crystalcalm.js');

const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
const at = (iso) => () => new Date(iso);
const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, now: at('2026-12-21T12:30:00'), holidayDecor: 'off', ...o }); return { scene, v }; };
const stay = (v, t0, x, z, s) => { let t = t0; for (let i = 0; i < Math.round(s * 30); i++) { t += 1 / 30; v.update(1 / 30, t, { x, y: 0, z }, null, null); } return t; };
const lit = (v, t, a, b) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1 }; let n = 0; for (let i = a; i < b; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };
const base = (v) => v.points.geometry.attributes.position.count - v.grow.n - v.fest.n;
afterEach(() => { vi.useRealTimers(); calm.reset(); });

// every check runs with the system clock at noon and at night: nothing here may depend on the hour
for (const hour of ['2026-12-21T12:00:00', '2026-12-21T22:00:00']) {
  describe(`crystal beauty pass 13 (clock ${hour})`, () => {
    it('adds no caster and no triangles, and stays inside its row', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const r = measureWithLife(build); console.log('PASS13 whole', JSON.stringify(r.whole));
      expect(r.whole.meshes).toBeLessThanOrEqual(32); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBeLessThanOrEqual(42200);
    });
    it('a place she lingers sprouts a small cluster that grows over about a minute, then chimes once; at most 24 sprouts and the pool never grows', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const rings = []; const { v } = mk({ audio: mkAudio(rings), now: at(hour) }); const n = v.points.geometry.attributes.position.count; const b = base(v);
      let t = stay(v, 0, 0, 8, 3); expect(v.grow.st.planted).toBe(0);
      t = stay(v, t, 0, 8, 4); expect(v.grow.st.planted).toBe(1);
      const early = lit(v, t, b, b + 3); expect(early).toBeGreaterThan(0);
      const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1 }; v.at(b, t, o); const y0 = o.y;
      const r0 = rings.length; t = stay(v, t, 0, 8, 62); v.at(b, t, o); expect(o.y).toBeGreaterThan(y0 + 0.2); expect(v.grow.st.chimes).toBe(1); expect(rings.length).toBeGreaterThan(r0);
      t = stay(v, t, 0, 8, 20); expect(v.grow.st.chimes).toBe(1); // once
      expect(v.points.geometry.attributes.position.count).toBe(n); v.dispose();
    });
    it('twenty-four sprouts at most: a long walk of lingering reuses the ring', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const { v } = mk({ now: at(hour) }); let t = 0; for (let k = 0; k < 20; k++) t = stay(v, t, -20 + (k % 8) * 5, 10 - Math.floor(k / 8) * 5, 7);
      expect(v.grow.st.planted).toBeGreaterThan(8); expect(v.grow.cl.length).toBeLessThanOrEqual(8); expect(G.CG.clusters.high * G.CG.perCluster).toBeLessThanOrEqual(24);
      expect(lit(v, t, base(v), base(v) + 24)).toBeLessThanOrEqual(24); v.dispose();
    });
    it('the lullaby: the crystals dim after a long stillness, a falling star crosses once, it returns only after she walks away', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const { v } = mk({ now: at(hour) }); const g = v.grow; const b = base(v);
      let t = stay(v, 0, 5, 5, 15); expect(g.st.lulls).toBe(0); expect(g.st.dim).toBe(1);
      t = stay(v, t, 5, 5, 8); expect(g.st.lulls).toBe(1);
      t = stay(v, t, 5, 5, 8); expect(g.st.dim).toBeLessThan(0.8); expect(lit(v, t, b + G.CG.clusters.high * 3, b + v.grow.n)).toBeGreaterThan(2);
      t = stay(v, t, 5, 5, 30); expect(g.st.lulls).toBe(1); expect(lit(v, t, b + 24, b + g.n)).toBe(0);
      t = stay(v, t, 5, 5, 20); expect(g.st.lulls).toBe(1); // still there: not again
      t = stay(v, t, -12, 18, 2); expect(g.st.dim).toBeGreaterThan(0.8); t = stay(v, t, -12, 18, 22); expect(g.st.lulls).toBe(2);
      v.dispose();
    });
    it('reduced motion: the lullaby and the sprouts still happen, the star does not travel', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const a = mk({ now: at(hour), reducedMotion: true }).v; const nb = base(a);
      let t = stay(a, 0, 5, 5, 20.5); expect(a.grow.st.lulls).toBe(1); t = stay(a, t, 5, 5, 8);
      expect(a.grow.st.planted).toBeGreaterThan(0); expect(lit(a, t, nb + 24, nb + 25 + 7)).toBe(0); expect(lit(a, t, nb + 24 + 8, nb + a.grow.n)).toBeGreaterThan(0); a.dispose();
    });
    it('the strengthened season and the cat-head outline read', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const w = S.glowTint(1); const c = S.glowTint(0); expect(w[0] - c[0]).toBeGreaterThan(0.5); expect(c[2] - w[2]).toBeGreaterThan(0.6);
      const { v } = mk({ now: at(hour) }); expect(v.ext.o0.t + 12).toBe(v.ext.o0.l); expect(v.ext.n - v.ext.o0.l).toBe(18); v.dispose();
    });
    it('the bare rung builds nothing and the lite rung is smaller', () => {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour));
      const bare = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 6 } }); expect(bare.points).toBeNull(); bare.dispose();
      const lite = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 5, name: 'low' } }); const hi = mk().v;
      expect(lite.points.geometry.attributes.position.count).toBeLessThan(hi.points.geometry.attributes.position.count); lite.dispose(); hi.dispose();
    });
  });
}
