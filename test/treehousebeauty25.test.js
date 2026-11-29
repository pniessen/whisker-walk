// The Treehouse, beauty pass 25: a winter cocoa mug on the Crown hut's ledge, a dewy spiderweb at dawn, and a firefly keeper crossing the bridge at night (three more painted lives in the same art Points).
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
const JUN = new Date(2026, 5, 15, 12, 0);
const mk = (rung, still, sd, hour = 22) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
  return { scene, fest };
};
const art = (m) => m.scene.getObjectByName('treehouse:nookart');
const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
const WALK = { x: 0, y: 0, z: 25 };
const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

const seen = (m, i0, c, t1, step, at = WALK, pick = null) => { const o = { n: 0, cells: new Set(), max: 0 }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let any = 0; for (let i = i0; i < i0 + c; i++) { const s = slot(m, i); if (s.a > 0.5) { any++; o.cells.add(s.cell); } } if (any) o.n++; o.max = Math.max(o.max, any); } return o; };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 25 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; one art Points of thirty-five slots over thirty-two cells', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.mug).toBe(32); expect(N.ART.web).toBe(33); expect(N.ART.keeper).toBe(34); expect(m.scene.children.length).toBe(5);
  });

  it('the cocoa mug shows in winter only (cell 29), never in reduced motion', () => {
    const o = seen(mk('high', false, 3, 12.5), N.ART.mug, 1, 1500, 0.25); expect(o.n).toBeGreaterThan(20); expect([...o.cells]).toEqual([29]);
    for (const sd of [0, 1, 2]) expect(seen(mk('high', false, sd, 12.5), N.ART.mug, 1, 1500, 0.25).n, `season ${sd}`).toBe(0);
    expect(seen(mk('high', true, 3, 12.5), N.ART.mug, 1, 600, 0.25).n).toBe(0);
  });

  it('the dewy web hangs at dawn (cell 30), not by day or night, not in reduced motion', () => {
    const o = seen(mk('high', false, 1, 7), N.ART.web, 1, 20, 0.1); expect(o.n).toBeGreaterThan(100); expect([...o.cells]).toEqual([30]);
    expect(seen(mk('high', false, 1, 12.5), N.ART.web, 1, 20, 0.1).n).toBe(0); expect(seen(mk('high', false, 1, 23.5), N.ART.web, 1, 20, 0.1).n).toBe(0);
    expect(seen(mk('high', true, 1, 7), N.ART.web, 1, 20, 0.1).n).toBe(0);
  });

  it('the firefly keeper crosses on some dark nights only (cell 31), none by day or in reduced motion', () => {
    const o = seen(mk('high', false, 1, 23.5), N.ART.keeper, 1, 2500, 0.25); expect(o.n).toBeGreaterThan(30); expect([...o.cells]).toEqual([31]);
    expect(seen(mk('high', false, 1, 12.5), N.ART.keeper, 1, 2500, 0.25).n).toBe(0);
    expect(seen(mk('high', true, 1, 23.5), N.ART.keeper, 1, 600, 0.25).n).toBe(0);
    const m = mk('high', false, 1, 23.5); const xs = []; for (let t = 0; t < 2500; t += 0.25) { m.fest.update(t, 0.25, WALK); const s = slot(m, N.ART.keeper); if (s.a > 0.5) xs.push(s.x); } expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
