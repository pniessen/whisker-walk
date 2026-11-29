// The Treehouse, beauty pass 34: a grasshopper sits and leaps through the clearing's south-east grass on summer and autumn days, hopping away fast if she comes close; the beetle, ants and turtle behave as before.
// Every case sets its hour and date through ctx (never the system clock), so it is the same at any hour, in any time zone, in December.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { setBareGate } from '../src/render/baregate.js';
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

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 34 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; one more slot, two more cells, read from the exported constants', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.hopper).toBe(N.ART.slots - 1); expect(N.ART.cells).toBeGreaterThan(55); expect(N.ART.cells).toBeLessThanOrEqual(64);
    expect(m.scene.children.length).toBe(5); expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending); expect(art(m).castShadow).toBe(false);
  });

  it('the grasshopper (cells 54-55) hops east by day in summer and autumn, sitting then leaping; never in spring, winter, at night or in reduced motion', () => {
    for (const sd of [1, 2]) {
      const o = scan(mk('high', false, sd, 12.5), N.ART.hopper, 4000); expect(o.seen, `s${sd}`).toBeGreaterThan(20); expect(o.cells.has(54)).toBe(true); expect(o.cells.has(55)).toBe(true); expect([...o.cells].every((c) => c === 54 || c === 55)).toBe(true);
      expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2); expect(Math.min(...o.xs)).toBeGreaterThan(0.9); expect(Math.max(...o.xs)).toBeLessThan(8.1); expect(Math.min(...o.ys)).toBeGreaterThan(0); expect(Math.max(...o.ys)).toBeGreaterThan(Math.min(...o.ys) + 0.2);
    }
    for (const sd of [0, 3]) expect(scan(mk('high', false, sd, 12.5), N.ART.hopper, 4000).seen).toBe(0);
    expect(scan(mk('high', false, 1, 23.5), N.ART.hopper, 4000).seen).toBe(0);
    expect(scan(mk('high', true, 1, 12.5), N.ART.hopper, 600).seen).toBe(0); expect(scan(mk('lite', false, 1, 12.5), N.ART.hopper, 4000).seen).toBeGreaterThan(20);
  });

  it('a close cat makes it hop on faster; the beetle, ants and turtle are unchanged', () => {
    const run = (near) => { const m = mk('high', false, 1, 12.5); const adv = []; let last = null; for (let t = 0; t < 4000; t += 0.25) { const s0 = slot(m, N.ART.hopper); m.fest.update(t, 0.25, near && s0.a > 0.5 ? { x: s0.x + 0.5, y: 0, z: 31, ok: true } : WALK); const q = slot(m, N.ART.hopper); if (q.a > 0.5) { if (last !== null && q.x > last) adv.push(q.x - last); last = q.x; } else last = null; } return adv.reduce((a, b) => a + b, 0) / Math.max(1, adv.length); };
    expect(run(true)).toBeGreaterThan(run(false));
    const o = scan(mk('high', false, 1, 12.5), N.ART.beetle, 4000); expect(o.seen).toBeGreaterThan(20);
    expect(scan(mk('high', false, 1, 12.5), N.ART.ants, 4000).seen).toBeGreaterThan(20);
  });

  it('is the same at every hour for reduced motion, and the walk hides it on the bare rung', () => {
    const m = mk('high', false, 1, 12.5); setBareGate(THREE.Points, true, m.scene); try { expect(art(m).visible).toBe(false); } finally { setBareGate(THREE.Points, false); }
    for (const h of [6.5, 12.5, 23.5]) expect(scan(mk('high', true, 1, h), N.ART.hopper, 300).seen).toBe(0);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
