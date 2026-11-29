// The Treehouse, beauty pass 29: a winter flurry by day; a glowing fairy ring of toadstools on rare nights.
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
const fl = (m, i0, n, t1, step = 0.25, at = WALK) => { const o = { seen: 0, ys: [], cells: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let c = 0; for (let j = 0; j < n; j++) { const s = slot(m, i0 + j); if (s.a > 0.5) { c++; o.cells.add(s.cell); o.ys.push(s.y); } } if (c) o.seen++; } return o; };
const scan = (m, slotI, t1, step = 0.25, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [], sc: new Set() }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); o.sc.add(s.sc); } } return o; };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 29 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; slot and cell counts read from the constants', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.flake).toBe(44); expect(N.ART.ring).toBe(50); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending);
  });

  it('a flurry of six flakes (cell 43) falls on winter days only, never at night or in reduced motion', () => {
    const o = fl(mk('high', false, 3), N.ART.flake, 6, 4000); expect(o.seen).toBeGreaterThan(20); expect([...o.cells]).toEqual([43]); expect(Math.max(...o.ys) - Math.min(...o.ys)).toBeGreaterThan(3);
    for (const sd of [0, 1, 2]) expect(fl(mk('high', false, sd), N.ART.flake, 6, 4000).seen, `season ${sd}`).toBe(0);
    expect(fl(mk('high', false, 3, 23.5), N.ART.flake, 6, 4000).seen).toBe(0); expect(fl(mk('high', true, 3), N.ART.flake, 6, 600).seen).toBe(0);
    expect(fl(mk('lite', false, 3), N.ART.flake, 6, 4000).seen).toBeGreaterThan(0);
  });

  it('a ring of six glowing toadstools (cell 44) shows on rare nights in every season, not by day or in reduced motion, and swells when she steps inside', () => {
    for (const sd of [0, 1, 2, 3]) { const o = fl(mk('high', false, sd, 23.5), N.ART.ring, 6, 4000); expect(o.seen, `season ${sd}`).toBeGreaterThan(20); expect([...o.cells]).toEqual([44]); }
    expect(fl(mk('high', false, 1, 12.5), N.ART.ring, 6, 4000).seen).toBe(0); expect(fl(mk('high', true, 1, 23.5), N.ART.ring, 6, 600).seen).toBe(0);
    const grow = (inside) => { const m = mk('high', false, 1, 23.5); let best = 0; for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.ring); const cen = { x: s0.x - 1.15 * Math.cos(0.1), z: s0.z - 1.15 * Math.sin(0.1) }; m.fest.update(t, 0.25, inside && s0.a > 0.5 ? { x: cen.x, y: s0.y, z: cen.z, ok: true } : WALK); for (let j = 0; j < 6; j++) { const q = slot(m, N.ART.ring + j); if (q.a > 0.5) best = Math.max(best, q.sc); } } return best; };
    expect(grow(true)).toBeGreaterThan(grow(false) + 0.05);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
