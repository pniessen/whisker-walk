// The Treehouse, beauty pass 28: a far hot-air balloon by day; a winter cardinal on the first bridge's rail.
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
const mk = (rung, still, sd, hour = 12.5, calls = null) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: (n) => calls?.push(n), squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
  return { scene, fest };
};
const art = (m) => m.scene.getObjectByName('treehouse:nookart');
const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2], sc: g.aScale.array[i] }; };
const WALK = { x: 0, y: 0, z: 25 };
const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 28 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; forty-four slots over forty-three cells', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.balloon).toBe(42); expect(N.ART.cardinal).toBe(43); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending);
  });

  it('a far balloon drifts across the sky by day (cell 40), in every season, not at night or in reduced motion', () => {
    for (const sd of [0, 1, 2, 3]) { const o = scan(mk('high', false, sd), N.ART.balloon, 4000); expect(o.seen, `season ${sd}`).toBeGreaterThan(20); expect([...o.cells]).toEqual([40]); expect(Math.max(...o.xs) - Math.min(...o.xs), `season ${sd}`).toBeGreaterThan(20); }
    expect(scan(mk('high', false, 1, 23.5), N.ART.balloon, 4000).seen).toBe(0); expect(scan(mk('high', true, 1), N.ART.balloon, 600).seen).toBe(0);
    expect(scan(mk('lite', false, 1), N.ART.balloon, 4000).seen).toBeGreaterThan(0);
  });

  it('a cardinal lands on the rail on winter days (cells 41, 42), sings once, and flies off early if she comes close', () => {
    const calls = []; const o = scan(mk('high', false, 3, 12.5, calls), N.ART.cardinal, 4000); expect(o.seen).toBeGreaterThan(20); expect(o.cells.has(41)).toBe(true); expect(o.cells.has(42)).toBe(true); expect([...o.cells].every((c) => c === 41 || c === 42)).toBe(true); expect(calls.length).toBeGreaterThan(0);
    for (const sd of [0, 1, 2]) expect(scan(mk('high', false, sd), N.ART.cardinal, 4000).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', false, 3, 23.5), N.ART.cardinal, 4000).seen).toBe(0); expect(scan(mk('high', true, 3), N.ART.cardinal, 600).seen).toBe(0);
    const m = mk('high', false, 3); let first = -1; let t = 0; for (; t < 4000 && first < 0; t += 0.25) { m.fest.update(t, 0.25, WALK); if (slot(m, N.ART.cardinal).a > 0.5) first = t; }
    expect(first).toBeGreaterThan(-1); for (let u = 0; u < 2.5; u += 0.25) m.fest.update(t + u, 0.25, WALK); t += 2.5; const p = slot(m, N.ART.cardinal); let gone = -1; for (let u = 0; u < 12 && gone < 0; u += 0.25) { m.fest.update(t + u, 0.25, { x: p.x - 1, y: p.y - 0.5, z: p.z + 1, ok: true }); if (slot(m, N.ART.cardinal).a < 0.05) gone = u; }
    expect(gone).toBeGreaterThan(-1); expect(gone).toBeLessThan(10);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
