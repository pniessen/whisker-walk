// The Treehouse, beauty pass 24: a flock of chickadees on the rail, a mice tea party at the oak's roots, and autumn leaves (three more painted lives in the same art Points).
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

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 24 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; one art Points of thirty-five slots over thirty-two cells', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(m.scene.children.length).toBe(5);
  });

  it('chickadees arrive by day (three on high, two on lite), hop, and go; none at night or in reduced motion', () => {
    const o = seen(mk('high', false, 3, 12.5), N.ART.dee, 3, 900, 0.2); expect(o.n).toBeGreaterThan(40); expect(o.max).toBe(3); expect([...o.cells]).toEqual([25]);
    expect(seen(mk('lite', false, 3, 12.5), N.ART.dee, 3, 900, 0.2).max).toBe(2);
    expect(seen(mk('high', false, 3, 23.5), N.ART.dee, 3, 900, 0.2).n).toBe(0);
    for (const h of [3, 6.5, 12.5, 19.5, 23]) { const q = mk('high', true, 3, h); for (let t = 0; t < 30; t += 0.1) q.fest.update(t, 0.1, WALK); for (let i = 24; i < 32; i++) expect(slot(q, i).a, `${h} h slot ${i}`).toBe(0); }
  });

  it('a close cat sends the flock off early', () => {
    const m = mk('high', false, 3, 12.5); let t = 0; for (; t < 900; t += 0.2) { m.fest.update(t, 0.2, WALK); if (slot(m, N.ART.dee).a > 0.5 && slot(m, N.ART.dee).y > -100) break; }
    for (let u = 0; u < 4; u += 0.2, t += 0.2) m.fest.update(t, 0.2, WALK); const p = slot(m, N.ART.dee + 1); expect(p.a).toBeGreaterThan(0.5);
    const at = { x: p.x, y: p.y - 0.8, z: p.z }; for (let u = 0; u < 4; u += 0.2, t += 0.2) m.fest.update(t, 0.2, at); for (let i = 0; i < 3; i++) expect(slot(m, N.ART.dee + i).a, `bird ${i}`).toBeLessThan(0.05);
  });

  it('the tea party shows at dawn or dusk (cell 26, with steam), never at night, hides when she is close', () => {
    const o = seen(mk('high', false, 1, 6.5), N.ART.tea, 1, 1500, 0.25); expect(o.n).toBeGreaterThan(30); expect([...o.cells]).toEqual([26]);
    expect(seen(mk('high', false, 1, 12.5), N.ART.tea, 1, 1500, 0.25).n).toBe(0); expect(seen(mk('high', false, 1, 23.5), N.ART.tea, 1, 1500, 0.25).n).toBe(0);
    expect(seen(mk('high', false, 3, 6.5), N.ART.tea, 1, 1500, 0.25).n).toBe(0);
    const near = { x: -2.0, y: 0, z: -6 + Math.sqrt(5) + 0.5 }; expect(seen(mk('high', false, 1, 6.5), N.ART.tea, 1, 1500, 0.25, near).n).toBe(0);
  });

  it('leaves fall in autumn only (four on high, two on lite), alternate face and edge, and are none in reduced motion', () => {
    const o = seen(mk('high', false, 2, 12.5), N.ART.leaf - 0, 4, 120, 0.1); expect(o.max).toBe(4); expect(o.cells.has(27) && o.cells.has(28)).toBe(true);
    expect(seen(mk('lite', false, 2, 12.5), N.ART.leaf, 4, 120, 0.1).max).toBe(2);
    for (const sd of [0, 1, 3]) expect(seen(mk('high', false, sd, 12.5), N.ART.leaf, 4, 120, 0.1).n, `season ${sd}`).toBe(0);
    expect(seen(mk('high', false, 2, 23.5), N.ART.leaf, 4, 120, 0.1).n).toBe(0);
    expect(seen(mk('high', true, 2, 12.5), N.ART.leaf, 4, 60, 0.1).n).toBe(0);
  });

  it('the chickadee call is the walk bird voice, optional and rare', () => {
    let n = 0; const scene = new THREE.Scene(); const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('autumn'), dotTexture: dot, voice: { chime: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {}, bird: (k) => { if (k >= 1000) n++; } }, busy: () => false });
    for (let t = 0; t < 1200; t += 0.2) fest.update(t, 0.2, { x: 0, y: 0, z: 2 }); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(10);
    const q = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('autumn'), dotTexture: dot, voice: null, busy: () => false }); for (let t = 0; t < 300; t += 0.2) q.update(t, 0.2, WALK);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
