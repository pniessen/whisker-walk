// The Treehouse, beauty pass 22: a dragonfly, a tree frog on the rail, and a stronger lit-jar glow (more painted lives in the same art Points).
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

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 22 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; one art Points of twenty-two slots', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 23); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.jarmoth).toBe(21); expect(m.scene.children.length).toBe(5);
  });

  it('a pale moth circles the first jar while the jars are lit; not by day, and not in reduced motion', () => {
    const m = mk('high', false, 1, 23); const o = scan(m, N.ART.jarmoth, 4000);
    expect(o.seen).toBeGreaterThan(40); expect(o.cells.has(21)).toBe(true); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(0.3);
    expect(scan(mk('high', false, 1, 12.5), N.ART.jarmoth, 4000, 0.2).seen).toBe(0);
    for (const h of [3, 6.5, 12.5, 19.5, 23]) { const q = mk('high', true, 1, h); for (let t = 0; t < 60; t += 0.1) q.fest.update(t, 0.1, WALK); expect(slot(q, N.ART.jarmoth).a, `${h} h`).toBe(0); }
    expect(scan(mk('lite', false, 1, 23), N.ART.jarmoth, 4000).seen).toBeGreaterThan(0);
  });

  it('the shared helpers leave the earlier lives as they were (dragonfly, frog, jars still show)', () => {
    expect(scan(mk('high', false, 1, 12.5), N.ART.dragon, 4000).seen).toBeGreaterThan(40);
    expect(scan(mk('high', false, 1, 19), N.ART.frog, 5000).seen).toBeGreaterThan(30);
    expect(scan(mk('high', false, 1, 23), N.ART.jarLit, 20).seen).toBeGreaterThan(50);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
