// The Crystal Cave, beauty pass 14 (2026-11-28): festive evenings, her voice and moves, a calm aurora, and pass 13 made readable. More slots of the pooled crystal:echo Points (crystalfest.js), a sprite atlas,
// the lullaby's dim routed through the big pillars' own uniform, a softer and longer falling star, crystal-shaped sprouts. No triangle, mesh or caster.
// Nothing here reads the clock: every check runs with the system clock at noon, at 22:00 and on 24 December at 22:00 (and the suite under TZ=UTC), as GitHub's runner may run at any hour.
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { measureWithLife } = await import('./helpers/lifebudget.js');
const { build } = await import('../src/world/crystal.js');
const E = await import('../src/world/crystalecho.js');
const F = await import('../src/world/crystalfest.js');
const G = await import('../src/world/crystalgrow.js');
const { drawGreats } = await import('../src/world/crystalparts.js');
const P = await import('../src/world/crystalplan.js');
const { STATUE } = await import('../src/world/crystaltalesplan.js');
const { planDecor } = await import('../src/world/crystaldecor.js');
const { calm } = await import('../src/world/crystalcalm.js');
const { bus } = await import('../src/events.js');
const { festivalOf: marketFest } = await import('../src/world/marketfest.js');

const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
const D = (m, d) => new Date(2026, m - 1, d, 12, 0, 0);
const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, now: () => D(12, 24), ...o }); return { scene, v }; };
const stay = (v, t0, x, z, s, session = null) => { let t = t0; for (let i = 0; i < Math.round(s * 30); i++) { t += 1 / 30; v.update(1 / 30, t, { x, y: P.crystalY(x, z), z }, null, session); } return t; };
const lit = (v, t, a, b) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 }; let n = 0; for (let i = a; i < b; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };
const fb = (v) => v.points.geometry.attributes.position.count - v.fest.n; // the festive layer is the last block of the Points
const flit = (v, t, from, to) => lit(v, t, fb(v) + from, fb(v) + to);
afterEach(() => { vi.useRealTimers(); calm.reset(); });

// the system clock at noon, at night and on 24 December at night: nothing here may depend on it
for (const hour of ['2026-06-03T12:00:00', '2026-06-03T22:00:00', '2026-12-24T22:00:00']) {
  describe(`crystal beauty pass 14 (system clock ${hour})`, () => {
    const clock = () => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(hour)); };

    it('adds no caster and no triangles, and stays inside its row', () => {
      clock(); const r = measureWithLife(build); console.log('PASS14 whole', JSON.stringify(r.whole));
      expect(r.whole.meshes).toBeLessThanOrEqual(32); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBeLessThanOrEqual(42200);
    });

    it('the festival is the game\'s own rule (the Market\'s): off shows none, a chosen holiday outside its window falls back, harvest in autumn', () => {
      clock();
      for (const pick of ['auto', 'off', 'christmas', 'hanukkah']) for (const [m, d] of [[1, 15], [6, 10], [10, 20], [11, 28], [12, 3], [12, 6], [12, 24], [12, 30]]) {
        const now = D(m, d); const a = F.festivalOf(pick, now, F.autumnOf(now)); const b = marketFest(pick, now, m >= 9 && m <= 11 ? 'autumn' : 'summer');
        expect(a?.kind ?? null, `${pick} ${m}/${d}`).toBe(b?.kind ?? null);
      }
      expect(F.festivalOf('off', D(12, 24), null)).toBe(null); expect(F.festivalOf('off', D(10, 20), 'autumn')).toBe(null);
      expect(F.festivalOf('auto', D(12, 24), null).christmas).toBe(true); expect(F.festivalOf('auto', D(6, 15), null)).toBe(null); expect(F.festivalOf('auto', D(10, 20), 'autumn').kind).toBe('harvest');
    });

    it('a festive walk lights the crystal tree, an Off walk and a summer walk show none; the cave\'s glow shimmers only when festive', () => {
      clock();
      const fest = mk({ now: () => D(12, 24) }).v; const off = mk({ now: () => D(12, 24), holidayDecor: 'off' }).v; const sum = mk({ now: () => D(6, 10) }).v; const aut = mk({ now: () => D(10, 20) }).v; const han = mk({ now: () => D(12, 6), holidayDecor: 'hanukkah' }).v; const both = mk({ now: () => D(12, 6) }).v;
      let t = stay(fest, 0, 0, 20, 2); stay(off, 0, 0, 20, 2); stay(sum, 0, 0, 20, 2); stay(aut, 0, 0, 20, 2); stay(han, 0, 0, 20, 2);
      const treeEnd = fest.fest.o.m; // the tree, its lights, its star, its sparkles and the hero glints
      expect(flit(fest, t, 0, treeEnd)).toBeGreaterThan(18); expect(flit(off, t, 0, treeEnd)).toBe(0); expect(flit(sum, t, 0, treeEnd)).toBe(0); expect(flit(aut, t, 0, treeEnd)).toBeGreaterThan(18); expect(flit(han, t, 0, treeEnd)).toBeGreaterThan(18);
      expect(fest.fest.fest.kind).toBe('christmas'); expect(han.fest.fest.kind).toBe('hanukkah'); expect(both.fest.fest.kind).toBe('both'); expect(both.fest.n).toBe(han.fest.n); expect(aut.fest.fest.kind).toBe('harvest'); expect(off.fest.fest).toBe(null);
      const t0 = F.festTint(fest.fest.fest, 0, false, []); const t1 = F.festTint(fest.fest.fest, 9, false, []); expect(Math.abs(t0[0] - t1[0]) + Math.abs(t0[1] - t1[1])).toBeGreaterThan(0.2);
      expect(F.festTint(null, 5, false, [0, 0, 0])).toEqual([1, 1, 1]);
      for (const f of [fest, han, aut]) for (const k of f.fest.tint) { expect(k).toBeGreaterThan(0.6); expect(k).toBeLessThan(1.4); } // gentle
      for (const v of [fest, off, sum, aut, han, both]) v.dispose();
    });

    it('reduced motion keeps the festive lights and the glow still, the same on every system clock, and draws no puff, ear flick or drift', () => {
      clock();
      const snap = () => { const { v } = mk({ now: () => D(12, 24), reducedMotion: true }); stay(v, 0, 0, 20, 1); const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 }; const r = []; for (let i = 0; i < v.fest.n; i++) { v.fest.at(i, 500 + i * 0.37, o); r.push([o.x, o.y, o.z, o.a, o.s, o.h]); } const tint = [...v.fest.tint]; v.dispose(); return { r, tint }; };
      const a = snap(); vi.setSystemTime(new Date('2026-12-24T12:00:00')); const b = snap(); vi.setSystemTime(new Date('2026-12-24T22:00:00')); const c = snap(); vi.setSystemTime(new Date('2026-06-03T03:00:00')); const d = snap();
      expect(b).toEqual(a); expect(c).toEqual(a); expect(d).toEqual(a);
      const { v } = mk({ now: () => D(12, 24), reducedMotion: true }); const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 };
      let t = stay(v, 0, STATUE.x - 2, STATUE.z, 1); bus.emit('pounce:land', {}); bus.emit('tip:did', { id: 'chat' }); t = stay(v, t, STATUE.x - 2, STATUE.z, 0.2);
      expect(flit(v, t, v.fest.o.p, v.fest.o.q)).toBe(0); expect(flit(v, t, v.fest.o.e, v.fest.o.a)).toBe(0);
      v.fest.at(v.fest.o.l + 2, 10, o); const x0 = o.x; v.fest.at(v.fest.o.l + 2, 40, o); expect(o.x).toBe(x0); v.dispose();
    });

    it('a meow: the nearest crystal rings one pure note, the bats call back; once per gap, and silent when muted', () => {
      clock(); const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const f = v.fest;
      let t = stay(v, 0, 0, 20, 1); expect(f.st.meows).toBe(0);
      bus.emit('tip:did', { id: 'call' }); const r0 = rings.length; t = stay(v, t, 0, 20, 0.6); expect(f.st.rings).toBe(1); expect(rings.length).toBeGreaterThan(r0);
      expect(flit(v, t - 0.2, f.o.m, f.o.b)).toBeGreaterThan(0); // the crystals' glints
      bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 0.1); expect(f.st.meows).toBe(1); // inside the gap
      t = stay(v, t, 0, 20, 0.6); expect(f.st.chirps).toBe(1); expect(flit(v, t, f.o.b, f.o.p)).toBeGreaterThan(0); // a glint at each roost
      t = stay(v, t, 0, 20, 2); bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 0.2); expect(f.st.meows).toBe(2);
      const muted = { isMuted: () => true, getContext: () => { throw new Error('asked for a context while muted'); } }; const q = mk({ audio: muted }).v; bus.emit('tip:did', { id: 'call' }); stay(q, 0, 0, 20, 2); expect(q.fest.st.meows).toBe(1); expect(q.fest.st.rings).toBe(0);
      v.dispose(); q.dispose();
    });

    it('a landing sends a puff of crystal dust; a landing by a stalagmite (or on a stepping crystal) plinks one note, one at a time', () => {
      clock(); const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const f = v.fest; const sg = planDecor('high').stag[0];
      let t = stay(v, 0, 0, 20, 1); bus.emit('pounce:land', {}); const r0 = rings.length; t = stay(v, t, 0, 20, 0.3);
      expect(f.st.puffs).toBe(1); expect(flit(v, t, f.o.p, f.o.q)).toBeGreaterThan(2); expect(f.st.plinks).toBe(0); expect(rings.length).toBe(r0); // far from every stalagmite: dust, no note
      t = stay(v, t, 0, 20, 1.5); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.2); bus.emit('pounce:land', {}); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.2); expect(f.st.plinks).toBe(1); expect(rings.length).toBeGreaterThan(r0);
      bus.emit('pounce:land', {}); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.3); expect(f.st.plinks).toBe(1); // a second landing inside the gap: no second plink
      t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 1); bus.emit('pounce:land', {}); t = stay(v, t, sg.x * 0.92, sg.z * 0.92, 0.2); expect(f.st.plinks).toBe(2);
      const perched = mk({ audio: mkAudio([]) }).v; let u = stay(perched, 0, 0, 20, 0.5, { perched: true }); bus.emit('pounce:land', {}); u = stay(perched, u, 0, 20, 0.2, { perched: true }); expect(perched.fest.st.plinks).toBe(1);
      v.dispose(); perched.dispose();
    });

    it('calling or chatting near the sleeping stone cat makes its ears twitch (not far away, not again for 4 s)', () => {
      clock(); const { v } = mk(); const f = v.fest; let t = stay(v, 0, STATUE.x - 2.5, STATUE.z, 0.5);
      bus.emit('tip:did', { id: 'chat' }); t = stay(v, t, STATUE.x - 2.5, STATUE.z, 0.15); expect(f.st.ears).toBe(1); expect(flit(v, t, f.o.e, f.o.a)).toBeGreaterThan(0);
      bus.emit('tip:did', { id: 'chat' }); t = stay(v, t, STATUE.x - 2.5, STATUE.z, 0.5); expect(f.st.ears).toBe(1);
      t = stay(v, t, STATUE.x - 2.5, STATUE.z, 4); expect(flit(v, t, f.o.e, f.o.a)).toBe(0);
      t = stay(v, t, STATUE.x - 30, STATUE.z, 0.5); bus.emit('tip:did', { id: 'call' }); t = stay(v, t, STATUE.x - 30, STATUE.z, 0.3); expect(f.st.ears).toBe(1);
      const tip = F.earTip(-1); expect(Math.hypot(tip.x - STATUE.x, tip.z - STATUE.z)).toBeLessThan(1.6); v.dispose();
    });

    it('the aurora comes now and then (not in the first 50 s), lasts about 38 s, never during the lullaby; reduced motion hangs it still', () => {
      clock(); const { v } = mk(); const f = v.fest; let t = stay(v, 0, 10, 24, 3); expect(f.st.auroras).toBe(0);
      expect(F.auroraEnv(-1)).toBe(0); expect(F.auroraEnv(15)).toBeGreaterThan(0.99); expect(F.auroraEnv(F.CF.auroraLen + 1)).toBe(0); expect(F.auroraNext(100, 1)).toBeGreaterThanOrEqual(200); expect(F.auroraNext(100, 1)).toBeLessThanOrEqual(320);
      f.st.aurNext = 0; t = stay(v, t, 10, 24, 12); expect(f.st.auroras).toBe(1); expect(flit(v, t, f.o.a, f.n)).toBeGreaterThan(10);
      const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 }; f.at(f.o.a + 6, t, o); expect(o.h).toBe(4); expect(o.y).toBeGreaterThan(P.crystalY(o.x, o.z) + 6); // up under the dome
      t = stay(v, t, 10, 24, F.CF.auroraLen); expect(flit(v, t, f.o.a, f.n)).toBe(0); expect(f.st.aurNext).toBeGreaterThan(t);
      const g = mk({}).v; g.grow.st.lull = 0.5; let u = 0; g.fest.st.aurNext = 0; g.fest.step(0.03, 1, { x: 0, z: 20, y: 0 }, null, { lull: 0.5, fx: 0, fz: -1 }); expect(g.fest.st.auroras).toBe(0); // the lullaby is on: wait
      g.fest.step(0.03, 2, { x: 0, z: 20, y: 0 }, null, { lull: 0, fx: 0, fz: -1 }); expect(g.fest.st.auroras).toBe(1); u += 1; g.dispose();
      const r = mk({ reducedMotion: true }).v; r.fest.st.aurNext = 0; let w = stay(r, 0, 10, 24, 12); const p0 = {}; const p1 = {}; r.fest.at(r.fest.o.a + 5, w, o); Object.assign(p0, o); r.fest.at(r.fest.o.a + 5, w + 7, o); Object.assign(p1, o); expect(p1.x).toBe(p0.x); expect(p1.y).toBe(p0.y);
      v.dispose(); r.dispose();
    });

    it('the lullaby dims the big pillars through their own uniform, and the walk\'s end puts it back', () => {
      clock(); const scene = new THREE.Scene(); const greats = drawGreats([{ k: P.scatterClusters()[0], i: 0, g: 0 }]); scene.add(greats); const u = greats.material.userData.great.uDim; expect(u.value).toBe(1);
      const v = E.createCrystalEcho({ scene, now: () => D(12, 24), holidayDecor: 'off' }); let t = stay(v, 0, 5, 5, 28); t = stay(v, t, 5, 5, 8);
      expect(v.grow.st.dim).toBeLessThan(0.6); expect(u.value).toBeLessThan(0.6); expect(u.value).toBe(v.grow.st.dim);
      for (let i = 0; i < 90; i++) { t += 1 / 30; v.update(1 / 30, t, { x: 5 - i * 0.2, y: P.crystalY(5 - i * 0.2, 5), z: 5 }, null, null); } expect(u.value).toBeGreaterThan(0.8); // she walks off: the lights come back v.dispose(); expect(u.value).toBe(1);
    });

    it('the falling star is softer and longer, melts away when close, and the sprouts are crystal-shaped sprites from a CanvasTexture atlas that is freed with the walk', () => {
      clock(); expect(G.CG.starLen).toBeGreaterThanOrEqual(12); expect(G.CG.trail.high).toBeGreaterThanOrEqual(14);
      const { v } = mk({ holidayDecor: 'off' }); const g = v.grow; const gb = v.points.geometry.attributes.position.count - v.fest.n - g.n; const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1, h: 0 };
      let t = stay(v, 0, 5, 5, 20.5); t = stay(v, t, 5, 5, 3 + 6); // the star, mid-crossing
      g.at(G.CG.clusters.high * 3, t, o); expect(o.a).toBeGreaterThan(0); expect(o.a).toBeLessThanOrEqual(0.7); expect(o.s).toBeLessThan(2.3);
      g.cam.x = o.x; g.cam.y = o.y - 1; g.cam.z = o.z; g.at(G.CG.clusters.high * 3, t, o); expect(o.a).toBeLessThan(0.1); // right beside the camera: gone
      g.cam.x = 1e5; g.cam.y = 0; g.cam.z = 1e5;
      t = stay(v, 0, 0, 8, 1); t = stay(v, t, 0, 8, 6); g.at(0, t, o); expect(o.h).toBe(1); expect(v.points.geometry.attributes.aShape.array[gb]).toBe(1);
      const map = v.points.material.map; expect(map.isCanvasTexture).toBe(true); const spy = vi.spyOn(map, 'dispose'); v.dispose(); expect(spy).toHaveBeenCalled();
    });

    it('the bare rung builds nothing and the lite rung draws fewer slots', () => {
      clock(); const bare = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 6 } }); expect(bare.points).toBeNull(); bare.dispose();
      const lite = E.createCrystalEcho({ scene: new THREE.Scene(), tier: { rung: 5, name: 'low' }, now: () => D(12, 24) }); const hi = mk().v;
      expect(lite.fest.n).toBeLessThan(hi.fest.n); expect(lite.points.geometry.attributes.position.count).toBeLessThan(hi.points.geometry.attributes.position.count); lite.dispose(); hi.dispose();
    });
  });
}
