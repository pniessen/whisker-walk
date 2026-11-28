import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
stubCanvasDocument();
const { loadReefStages } = await import('../src/world/reefstages.js');
await loadReefStages();
const B = await import('../src/world/reefbeauty4.js');
const P = await import('../src/world/reefplan.js');
const D = await import('../src/world/reefdecor.js');
const { build } = await import('../src/world/reef.js');
const { measureWithLife } = await import('./helpers/lifebudget.js');

const lit = (pts, a, z) => { const c = pts.geometry.attributes.color.array; let n = 0; for (let i = a; i < z; i++) if (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] > 0.01) n++; return n; };
const sizes = (pts, a, z) => { const s = pts.geometry.attributes.aS.array; let n = 0; for (let i = a; i < z; i++) if (s[i] > 0.01) n++; return n; };
const cat = (x, z) => ({ x, y: P.reefY(x, z), z });

describe('reef beauty pass 4: the season', () => {
  it('weights add up to one and follow the calendar', () => {
    for (const d of ['2026-01-10', '2026-03-01', '2026-04-20', '2026-05-31', '2026-06-05', '2026-08-15', '2026-09-01', '2026-10-20', '2026-11-28', '2026-12-31']) {
      const w = B.seasonOf(new Date(d + 'T12:00:00')); expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5); expect(Math.min(...w)).toBeGreaterThanOrEqual(-1e-9);
    }
    const top = (d) => { const w = B.seasonOf(new Date(d + 'T12:00:00')); return B.SEASONS[w.indexOf(Math.max(...w))]; };
    expect([top('2026-04-20'), top('2026-07-20'), top('2026-10-20'), top('2026-01-20')]).toEqual(['spring', 'summer', 'autumn', 'winter']);
    expect(B.seasonWeights({ season: 'autumn' })).toEqual([0, 0, 1, 0]);
  });
  it('each season shows its own visitor and only that', () => {
    const want = { spring: [true, false, false, false], summer: [false, true, false, false], autumn: [false, false, true, false], winter: [false, false, false, true] };
    for (const s of B.SEASONS) {
      const scene = new THREE.Scene(); const b = B.createReefBeauty4({ scene, season: s, props: false });
      for (let i = 0; i < 40; i++) b.update(1 / 30, cat(0, 20));
      const A0 = B.CLOUD.n * 3; // spring clouds, summer shoal, aurora in the additive pool; leaves in the solid
      const spring = lit(b.adds, 16 + 36, 16 + 36 + A0); const summer = lit(b.adds, 16 + 36 + A0, 16 + 36 + A0 + 40); const aur = lit(b.adds, 16 + 36 + A0 + 40, 16 + 36 + A0 + 64);
      const leaves = sizes(b.solid, 0, B.LEAVES.n);
      expect([spring > 3, summer > 3, leaves > 3, aur > 3], s).toEqual(want[s]);
      b.dispose();
    }
  });
  it('winter slows the water; the others do not', () => {
    const mk = (s) => B.createReefBeauty4({ scene: new THREE.Scene(), season: s, props: false });
    expect(mk('winter').calm).toBeLessThan(0.8); expect(mk('summer').calm).toBe(1);
  });
});

describe('reef beauty pass 4: surprises', () => {
  it('a glint trail runs from her toward the nook, then goes out; none under reduced motion', () => {
    const b = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
    const c = cat(0, 36); b.update(1 / 30, c); b.force('trail');
    let most = 0; for (let i = 0; i < 150; i++) { b.update(1 / 30, c); most = Math.max(most, lit(b.adds, 0, B.TRAIL.n)); }
    expect(most).toBeGreaterThan(2); expect(b.state.trails).toBe(1);
    for (let i = 0; i < 300; i++) b.update(1 / 30, c);
    expect(lit(b.adds, 0, B.TRAIL.n)).toBe(0);
    const r = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', reducedMotion: true, props: false }); r.update(1 / 30, c); r.force('trail');
    for (let i = 0; i < 100; i++) r.update(1 / 30, c);
    expect(lit(r.adds, 0, B.TRAIL.n)).toBe(0);
  });
  it('a school gathers into a heart then an arrow, holds, and lets go', () => {
    const b = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
    const c = cat(0, 30); const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 3, 35); cam.lookAt(0, 1, 25); cam.updateMatrixWorld();
    const total = B.FORM.come + B.FORM.hold + B.FORM.go;
    for (let round = 0; round < 2; round++) {
      b.update(1 / 30, c, cam); b.force('form');
      let held = 0;
      for (let i = 0; i < (total + 1) * 30; i++) { b.update(1 / 30, c, cam); if (i === Math.round((B.FORM.come + 1) * 30)) held = lit(b.adds, 16, 16 + B.FORM.n); }
      expect(held).toBe(B.FORM.n); expect(lit(b.adds, 16, 16 + B.FORM.n)).toBe(0);
    }
    expect(b.state.formations).toBe(2);
  });
  it('the octopus shows from afar, ducks when she is close, blinks', () => {
    const b = B.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
    const eyes = 16 + 36 + B.CLOUD.n * 3 + 40 + 24;
    for (let i = 0; i < 90; i++) b.update(1 / 30, cat(B.OCTO.x + 7, B.OCTO.z));
    expect(b.state.octo).toBeGreaterThan(0.9);
    for (let i = 0; i < 120; i++) b.update(1 / 30, cat(B.OCTO.x + 1, B.OCTO.z + 1));
    expect(b.state.octo).toBeLessThan(0.1);
    expect(lit(b.adds, eyes, eyes + 2)).toBe(0);
  });
});

describe('reef beauty pass 4: story props and the budget', () => {
  it('props stand clear of colliders, decor and each other, and are low', () => {
    const sites = [...B.MARKERS, B.SHELF, B.HELMET, B.OCTO, B.NOOK];
    const col = P.reefColliders();
    for (const s of sites) expect(col.every((c) => Math.hypot(s.x - c.x, s.z - c.z) > c.r + 0.9), `${s.x},${s.z}`).toBe(true);
    for (const s of sites) expect(Math.abs(s.x) < 46 && s.z > -41 && s.z < 41).toBe(true);
    const d = D.scatterDecor(); const items = Object.entries(d).filter(([k]) => !['grass', 'grassPatches', 'ripple', 'anem'].includes(k)).flatMap(([, v]) => v);
    for (const s of [...B.MARKERS, B.HELMET, B.OCTO]) expect(items.filter((i) => Math.hypot(i.x - s.x, i.z - s.z) < 0.7).length, `${s.x},${s.z}`).toBe(0);
    sites.forEach((a, i) => sites.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2)));
  });
  it('props join the decor mesh (no new mesh, no caster) and the whole Reef has fewer triangles than before (45,574 + 27,054 = 72,628)', () => {
    const r = measureWithLife(build);
    expect(r.whole.meshes).toBeLessThanOrEqual(96); expect(r.whole.casters).toBeLessThanOrEqual(1);
    expect(r.whole.triangles).toBeLessThanOrEqual(72628);
  });
  it('the lite rung gets no props; the pools never cast', () => {
    const scene = new THREE.Scene(); const b = B.createReefBeauty4({ scene, rung: 'lite', props: false });
    expect(b.adds.userData.noCast && b.solid.userData.noCast).toBe(true); expect(b.counts.propTris).toBe(0);
    b.dispose();
  });
});
