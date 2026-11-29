// The Treehouse, beauty pass 18: the flying squirrel is drawn (a painted cell in one small atlas Points), plus butterflies, a caterpillar and a hummingbird.
// Every case sets its hour and date through ctx (never the system clock), so it is the same at any hour, in any time zone, in December.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { measureWithLife } = await import('./helpers/lifebudget.js');
const { loadTreehouseStages } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build } = await import('../src/world/treehouse.js');
const F = await import('../src/world/treehousefest.js');
const N = await import('../src/world/treehousenook.js');
const { weightsOf } = await import('../src/world/treehouseseason.js');

const dot = () => new THREE.Texture();
const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], doc = document) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => rec.push('rustle'), rope: () => {}, glow: () => {} }, busy: () => false });
  return { scene, fest };
};
const art = (m) => m.scene.getObjectByName('treehouse:nookart');
const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
const WALK = { x: 0, y: 0, z: 25 }; const NEAR = { x: 0, y: 0, z: 4 };
const maxA = (m, i, t1, at = WALK, step = 0.2) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, slot(m, i).a); } return v; };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 18 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster to the build', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('one atlas Points of twelve slots: a CanvasTexture (never a DataTexture), normal blend, no caster, same arrays frame after frame, freed on dispose', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }, 12.5); const p = art(m); expect(p.isPoints).toBe(true); expect(p.castShadow).toBe(false); expect(p.material.blending).toBe(THREE.NormalBlending);
      expect(p.material.map.isCanvasTexture).toBe(true); expect(p.material.map.isDataTexture).toBeFalsy(); expect(p.geometry.attributes.aCell.count).toBe(N.ART.slots);
      const before = [p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.aCell.array];
      for (let t = 0; t < 120; t += 0.1) m.fest.update(t, 0.1, WALK);
      expect([p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.aCell.array]).toEqual(before); // (same objects)
      let disposed = 0; p.geometry.addEventListener('dispose', () => disposed++); p.material.map.addEventListener('dispose', () => disposed++);
      m.fest.dispose(); expect(disposed).toBe(2); expect(m.scene.children.length).toBe(0);
    }
  });

  it('without a canvas the painted Points is not made and the squirrel is still a few dots', () => {
    const keep = document; vi.stubGlobal('document', undefined); const m = mk('high', false, 1, {}, 23, [], null); vi.stubGlobal('document', keep); expect(art(m)).toBeUndefined(); const a = m.fest.nookAt; let seen = 0;
    for (let t = 0; t < 2400; t += 0.1) { m.fest.update(t, 0.1, NEAR); seen = Math.max(seen, m.scene.getObjectByName('treehouse:festsparks').geometry.attributes.color.array[(a.s + a.plan.iGlideS) * 4 + 3]); } expect(seen).toBeGreaterThan(0.5);
  });

  it('the flying squirrel is the painted cell 0, glides from the oak to the bridge at twilight or night and never by day', () => {
    const m = mk('high', false, 1, {}, 23); let seen = 0; let moved = 0; let first = null; const a = m.fest.nookAt;
    for (let t = 0; t < 2400; t += 0.1) { m.fest.update(t, 0.1, NEAR); const s = slot(m, N.ART.glide); if (s.a > 0.5) { seen++; expect(s.cell).toBe(0); if (!first) first = s; moved = Math.max(moved, Math.hypot(s.x - first.x, s.z - first.z)); const dots = m.scene.getObjectByName('treehouse:festsparks').geometry.attributes.color.array[(a.s + a.plan.iGlideS) * 4 + 3]; expect(dots).toBe(0); } }
    expect(seen).toBeGreaterThan(5); expect(moved).toBeGreaterThan(3); expect(maxA(mk('high', false, 1, {}, 12.5), N.ART.glide, 2400, NEAR)).toBe(0);
  });

  it('two butterflies open and fold their wings by day in summer, rise when she is close, and are gone at night and in winter', () => {
    const m = mk('high', false, 1, {}, 12.5); const cells = new Set(); let top = 0; let low = 99; const gy = 0;
    for (let t = 0; t < 40; t += 0.05) { m.fest.update(t, 0.05, WALK); const s = slot(m, N.ART.butt); expect(s.a).toBeGreaterThan(0.9); cells.add(s.cell); top = Math.max(top, s.y); low = Math.min(low, s.y); }
    expect([...cells].sort()).toEqual([1, 2]); expect(low).toBeGreaterThan(gy + 0.3);
    const shy = mk('high', false, 1, {}, 12.5); for (let t = 0; t < 8; t += 0.1) shy.fest.update(t, 0.1, { x: N.SHROOM.x + 2.6, y: 0, z: N.SHROOM.z + 0.2 }); expect(slot(shy, N.ART.butt).y).toBeGreaterThan(top - 0.3 + 0.4);
    expect(maxA(mk('high', false, 1, {}, 23), N.ART.butt, 60)).toBe(0); expect(maxA(mk('high', false, 3, {}, 12.5), N.ART.butt, 60)).toBe(0);
    const lite = mk('lite', false, 1, {}, 12.5); for (let t = 0; t < 10; t += 0.1) lite.fest.update(t, 0.1, WALK); expect(slot(lite, N.ART.butt).a).toBeGreaterThan(0.9); expect(slot(lite, N.ART.butt + 1).a).toBe(0);
  });

  it('a caterpillar inches along the first bridge rail by day (arched, then flat), not at night or in winter', () => {
    const m = mk('high', false, 1, {}, 12.5); const cells = new Set(); let on = 0;
    for (let t = 0; t < 1500; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.cat); if (s.a > 0.9) { on++; cells.add(s.cell); } }
    expect(on).toBeGreaterThan(30); expect([...cells].sort()).toEqual([4, 5]);
    expect(maxA(mk('high', false, 1, {}, 23), N.ART.cat, 1500)).toBe(0); expect(maxA(mk('high', false, 3, {}, 12.5), N.ART.cat, 1500)).toBe(0);
  });

  it('a hummingbird hovers by day, sometimes, and darts away if she comes close', () => {
    expect(maxA(mk('high', false, 1, {}, 12.5), N.ART.hum, 1500)).toBeGreaterThan(0.9); expect(maxA(mk('high', false, 1, {}, 23), N.ART.hum, 1500)).toBe(0); expect(maxA(mk('high', false, 3, {}, 12.5), N.ART.hum, 1500)).toBe(0);
    const m = mk('high', false, 1, {}, 12.5); let hov = null; let t = 0;
    for (; t < 1500 && !hov; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.hum); if (s.a > 0.95) hov = s; }
    expect(hov).not.toBeNull(); expect(hov.cell).toBe(3);
    for (let k = 0; k < 25; k++, t += 0.1) m.fest.update(t, 0.1, { x: hov.x, y: hov.y - 1.2, z: hov.z }); expect(slot(m, N.ART.hum).a).toBe(0);
  });

  it('reduced motion is the same still picture at every hour: none of the new things', () => {
    for (const h of [3, 12.5, 19.5, 22]) { const m = mk('high', true, 1, {}, h); for (let t = 0; t <= 30; t += 0.1) m.fest.update(t, 0.1, NEAR); for (let i = 0; i < 12; i++) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
