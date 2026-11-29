// The Treehouse, beauty pass 21: a dragonfly, a tree frog on the rail, and a stronger lit-jar glow (more painted lives in the same art Points).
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

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 21 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; one art Points of twenty-one slots', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.frog).toBe(20); expect(m.scene.children.length).toBe(5);
  });

  it('the lit jars glow with four glow slots, strongly but under full alpha', () => {
    const n = mk('high', false, 1, 23); const g = n.scene.getObjectByName('treehouse:festglow'); let mx = 0; let lit = 0;
    for (let t = 0; t < 14; t += 0.1) { n.fest.update(t, 0.1, WALK); const a = g.geometry.attributes.color.array; let c = 0; for (let i = 3; i < a.length; i += 4) { if (a[i] > 0.6 && g.geometry.attributes.position.array[(i - 3) / 4 * 3 + 1] > 0) c++; mx = Math.max(mx, a[i]); } lit = Math.max(lit, c); }
    expect(lit).toBeGreaterThanOrEqual(4); expect(mx).toBeLessThanOrEqual(1);
    const l = mk('lite', false, 1, 23); const gl = l.scene.getObjectByName('treehouse:festglow'); let c2 = 0; for (let t = 0; t < 14; t += 0.1) { l.fest.update(t, 0.1, WALK); const a = gl.geometry.attributes.color.array; let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.6 && gl.geometry.attributes.position.array[(i - 3) / 4 * 3 + 1] > 0) c++; c2 = Math.max(c2, c); }
    expect(c2).toBeLessThan(lit + 1);
  });

  it('the dragonfly darts about over the rail by day in the warm seasons; not at night or in winter', () => {
    const m = mk('high', false, 1, 12.5); const o = scan(m, N.ART.dragon, 4000);
    expect(o.seen).toBeGreaterThan(40); expect(o.cells.has(18)).toBe(true); expect(Math.max(...o.xs) - Math.min(...o.xs) + Math.max(...o.ys) - Math.min(...o.ys)).toBeGreaterThan(0.3);
    for (const [h, sd] of [[23, 1], [12.5, 3]]) { const q = mk('high', false, sd, h); expect(scan(q, N.ART.dragon, 4000, 0.2).seen, `${h} ${sd}`).toBe(0); }
  });

  it('the tree frog sits on the rail at gold hour or dawn, throat swelling; hops off when the cat is close', () => {
    const m = mk('high', false, 1, 19); const o = scan(m, N.ART.frog, 5000);
    expect(o.seen).toBeGreaterThan(30); expect(o.cells.has(19)).toBe(true); expect(o.cells.has(20)).toBe(true);
    for (const [h, sd] of [[12.5, 1], [23, 1], [19, 3]]) { const q = mk('high', false, sd, h); expect(scan(q, N.ART.frog, 5000, 0.2).seen, `${h} ${sd}`).toBe(0); }
    const c = mk('high', false, 1, 19); let first = null; let gone = -1; let t0 = -1;
    for (let t = 0; t < 5000 && gone < 0; t += 0.1) { const s = slot(c, N.ART.frog); c.fest.update(t, 0.1, s.a > 0.5 ? { x: s.x, y: s.y - 0.2, z: s.z + 0.5 } : WALK); const q = slot(c, N.ART.frog); if (q.a > 0.5 && !first) { first = q; t0 = t; } if (first && t - t0 > 10 && q.a === 0) gone = t - t0; }
    expect(gone).toBeGreaterThan(0); expect(gone).toBeLessThan(30);
  });

  it('reduced motion hides every pass 21 slot at every hour; lite keeps both', () => {
    for (const h of [3, 6.5, 12.5, 19.5, 22]) { const m = mk('high', true, 1, h); for (let t = 0; t < 30; t += 0.1) m.fest.update(t, 0.1, WALK); for (const i of [N.ART.dragon, N.ART.frog]) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
    expect(scan(mk('lite', false, 1, 12.5), N.ART.dragon, 4000).seen).toBeGreaterThan(0);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
