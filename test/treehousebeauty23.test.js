// The Treehouse, beauty pass 23: a pinwheel by the post box, and a woodpecker chick that looks out of the oak after each tap (two more painted lives in the same art Points).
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

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 23 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; one art Points of twenty-four slots', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.pinw).toBe(22); expect(N.ART.chick).toBe(23); expect(m.scene.children.length).toBe(5);
  });

  it('the pinwheel turns by day (both cells), also on lite, not at night, not in reduced motion', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.pinw, 60); expect(o.seen).toBeGreaterThan(400); expect(o.cells.has(22) && o.cells.has(23)).toBe(true);
    expect(scan(mk('lite', false, 1, 12.5), N.ART.pinw, 20).seen).toBeGreaterThan(100);
    expect(scan(mk('high', false, 1, 23.5), N.ART.pinw, 30).seen).toBe(0);
    for (const h of [3, 6.5, 12.5, 19.5, 23]) { const q = mk('high', true, 1, h); for (let t = 0; t < 30; t += 0.1) q.fest.update(t, 0.1, WALK); expect(slot(q, N.ART.pinw).a, `${h} h`).toBe(0); expect(slot(q, N.ART.chick).a, `${h} h`).toBe(0); }
  });

  it('the chick peeks after the parent taps (cell 24), only by day, hides when she is close', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.chick, 40); expect(o.seen).toBeGreaterThan(100); expect(o.cells.size).toBe(1); expect(o.cells.has(24)).toBe(true);
    expect(scan(mk('high', false, 1, 23.5), N.ART.chick, 40).seen).toBe(0);
    const peeks = []; const m = mk('high', false, 1, 12.5); for (let t = 0; t < 40; t += 0.1) { m.fest.update(t, 0.1, WALK); if (slot(m, N.ART.chick).a > 0.5) peeks.push(t % 9); } expect(Math.min(...peeks)).toBeGreaterThan(1.7);
    expect(scan(mk('high', false, 1, 12.5), N.ART.chick, 40, 0.1, { x: 0, y: 0, z: -2 }).seen).toBe(0);
  });

  it('the peep is the walk bird voice, optional and rare', () => {
    let n = 0; const scene = new THREE.Scene(); const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, voice: { chime: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {}, bird: (k) => { if (k >= 70) n++; } }, busy: () => false });
    for (let t = 0; t < 120; t += 0.1) fest.update(t, 0.1, { x: 0, y: 0, z: -9 }); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(8);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
