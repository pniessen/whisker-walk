// The Treehouse, beauty pass 26: a larger firefly keeper with an amber lantern, a hawk's shadow, a berry bush, a bluebird pair building a nest, and a cloud of pollen.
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

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 26 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; forty slots over thirty-seven cells, a per-point size attribute, two atlas rows', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 12.5); const g = art(m).geometry.attributes; expect(g.aCell.count).toBe(N.ART.slots); expect(g.aScale.count).toBe(N.ART.slots); expect(art(m).material.map.image.height).toBe(256); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  });

  it('the firefly keeper is drawn 1.4 times larger (cell 31)', () => {
    const m = mk('high', false, 1, 23.5); let sc = 0; for (let t = 0; t < 2500; t += 0.25) { m.fest.update(t, 0.25, WALK); if (slot(m, N.ART.keeper).a > 0.5) { sc = art(m).geometry.attributes.aScale.array[N.ART.keeper]; break; } } expect(sc).toBeCloseTo(1.4, 3);
  });

  it('a hawk shadow crosses by day (cell 32), never at night or in reduced motion', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.shadow, 2500, 0.25); expect(o.seen).toBeGreaterThan(20); expect([...o.cells]).toEqual([32]); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(8);
    expect(scan(mk('high', false, 1, 23.5), N.ART.shadow, 2500, 0.25).seen).toBe(0); expect(scan(mk('high', true, 1, 12.5), N.ART.shadow, 600, 0.25).seen).toBe(0);
  });

  it('the berry bush: mixed berries in summer (33), deep red in autumn (34), none in spring, winter or reduced motion', () => {
    expect([...scan(mk('high', false, 1, 12.5), N.ART.bush, 3, 0.5).cells]).toEqual([33]); expect([...scan(mk('high', false, 2, 12.5), N.ART.bush, 3, 0.5).cells]).toEqual([34]);
    for (const sd of [0, 3]) expect(scan(mk('high', false, sd, 12.5), N.ART.bush, 3, 0.5).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.bush, 3, 0.5).seen).toBe(0);
  });

  it('a bluebird pair builds a nest in spring (cells 35, 36), none in other seasons or reduced motion', () => {
    const m = mk('high', false, 0, 12.5); const o = seen(m, N.ART.nest, 1, 2500, 0.25); expect(o.n).toBeGreaterThan(30); expect([...o.cells]).toEqual([35]);
    const b = seen(mk('high', false, 0, 12.5), N.ART.bird, 2, 2500, 0.25); expect(b.n).toBeGreaterThan(20); expect([...b.cells]).toEqual([36]);
    for (const sd of [1, 2, 3]) expect(seen(mk('high', false, sd, 12.5), N.ART.nest, 3, 2500, 0.25).n, `season ${sd}`).toBe(0);
    expect(seen(mk('high', true, 0, 12.5), N.ART.nest, 3, 600, 0.25).n).toBe(0);
  });

  it('pollen drifts in spring days only, fewer grains on lite', () => {
    const cnt = (m) => { const P = m.scene.getObjectByName('treehouse:festsparks'); let best = 0; for (let t = 0; t < 2500; t += 0.25) { m.fest.update(t, 0.25, WALK); const c = P.geometry.attributes.color.array; const q = P.geometry.attributes.position.array; let n = 0; for (let i = 0; i < c.length; i += 4) if (Math.abs(c[i + 1] - 0.92) < 0.001 && Math.abs(c[i + 2] - 0.4) < 0.001 && c[i + 3] > 0.05 && q[i / 4 * 3 + 1] > 0) n++; best = Math.max(best, n); } return best; };
    expect(cnt(mk('high', false, 0, 12.5))).toBe(8); expect(cnt(mk('lite', false, 0, 12.5))).toBe(4); expect(cnt(mk('high', false, 1, 12.5))).toBe(0); expect(cnt(mk('high', true, 0, 12.5))).toBe(0); expect(cnt(mk('high', false, 0, 23.5))).toBe(0);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
