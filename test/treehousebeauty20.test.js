// The Treehouse, beauty pass 20: two firefly jars on the bridge rail, a squirrel burying an acorn, a snail on the rail (three more painted lives in the same art Points).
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

const AT = (m, a, b, step = 0.1, pos = WALK, rec) => { for (let t = a; t < b; t += step) { m.fest.update(t, step, pos); if (rec) rec(t); } };
for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 20 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster, and keeps one art Points of nineteen slots', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, {}, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(m.scene.children.length).toBe(5);
  });

  it('two jars hang dim by day and light up (fireflies blinking) from dusk to night; one jar on lite', () => {
    const d = mk('high', false, 1, {}, 12.5); AT(d, 0, 10);
    for (let i = 0; i < 2; i++) { expect(slot(d, N.ART.jar + i).a).toBe(1); expect(slot(d, N.ART.jar + i).cell).toBe(12); expect(slot(d, N.ART.jarLit + i).a).toBe(0); }
    const n = mk('high', false, 1, {}, 23); let lo = 9; let hi = 0; for (let t = 0; t < 12; t += 0.1) { n.fest.update(t, 0.1, WALK); const a = slot(n, N.ART.jarLit).a; lo = Math.min(lo, a); hi = Math.max(hi, a); }
    expect(slot(n, N.ART.jarLit).cell).toBe(13); expect(hi).toBeGreaterThan(0.8); expect(hi - lo).toBeGreaterThan(0.1);
    const j = slot(n, N.ART.jar); expect(j.y).toBeGreaterThan(0); expect(Math.abs(j.x)).toBeLessThan(12);
    const lite = mk('lite', false, 1, {}, 23); AT(lite, 0, 5); expect(slot(lite, N.ART.jar).a).toBe(1); expect(slot(lite, N.ART.jar + 1).a).toBe(0); expect(slot(lite, N.ART.jarLit + 1).a).toBe(0);
  });

  it('the squirrel buries an acorn: rare, by day, upright then digging, leaves a mound; never at night or in winter', () => {
    const m = mk('high', false, 2, {}, 12.5); const cells = new Set(); let seen = 0; let mound = 0;
    for (let t = 0; t < 4000; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.squirrel); if (s.a > 0.5) { seen++; cells.add(s.cell); } if (slot(m, N.ART.mound).a > 0.5) { mound++; expect(slot(m, N.ART.mound).cell).toBe(17); } }
    expect(seen).toBeGreaterThan(40); expect(seen).toBeLessThan(4500); expect(cells.has(14)).toBe(true); expect(cells.has(15)).toBe(true); expect(mound).toBeGreaterThan(10);
    for (const [h, sd] of [[23, 2], [12.5, 3]]) { const q = mk('high', false, sd, {}, h); let mx = 0; for (let t = 0; t < 4000; t += 0.2) { q.fest.update(t, 0.2, WALK); mx = Math.max(mx, slot(q, N.ART.squirrel).a, slot(q, N.ART.mound).a); } expect(mx, `${h} ${sd}`).toBe(0); }
  });

  it('a cat close to the digging squirrel sends it off early with no mound', () => {
    const m = mk('high', false, 2, {}, 12.5); let start = -1; let sawMound = 0; let gone = false;
    for (let t = 0; t < 4000 && !gone; t += 0.1) { const s0 = slot(m, N.ART.squirrel); m.fest.update(t, 0.1, s0.a > 0.5 && t - (start < 0 ? t : start) < 6 ? { x: s0.x, y: 0, z: s0.z + 0.8 } : WALK); const s = slot(m, N.ART.squirrel); if (s.a > 0.5 && start < 0) start = t; if (slot(m, N.ART.mound).a > 0.1) sawMound++; if (start >= 0 && t - start > 8 && s.a === 0) gone = true; }
    expect(start).toBeGreaterThan(0); expect(gone).toBe(true); expect(sawMound).toBe(0);
  });

  it('the squirrel chirps once per visit with the walk\'s own voice (optional: none without one)', () => {
    let n = 0; const mkv = (voice) => F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf(F.SEASON_NAMES[2]), dotTexture: dot, voice, busy: () => false });
    const a = mkv({ chime: () => {}, bird: () => {}, squirrel: () => n++, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }); const b = mkv(null);
    for (let t = 0; t < 1500; t += 0.1) { a.update(t, 0.1, WALK); b.update(t, 0.1, WALK); }
    expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(40);
  });

  it('the snail inches along the second rail at dawn or gold hour, not by noon, at night or in winter', () => {
    const m = mk('high', false, 1, {}, 6.5); let seen = 0; const xs = []; for (let t = 0; t < 4000; t += 0.1) { m.fest.update(t, 0.1, WALK); const s = slot(m, N.ART.snail); if (s.a > 0.5) { seen++; expect(s.cell).toBe(16); xs.push(s.x + s.z); } }
    expect(seen).toBeGreaterThan(30); expect(Math.abs(xs.at(-1) - xs[0])).toBeGreaterThan(0.01);
    for (const [h, sd] of [[12.5, 1], [23, 1], [6.5, 3]]) { const q = mk('high', false, sd, {}, h); let mx = 0; for (let t = 0; t < 4000; t += 0.2) { q.fest.update(t, 0.2, WALK); mx = Math.max(mx, slot(q, N.ART.snail).a); } expect(mx, `${h} ${sd}`).toBe(0); }
  });

  it('reduced motion hides every pass 20 slot at every hour', () => {
    for (const h of [3, 6.5, 12.5, 19.5, 22]) { const m = mk('high', true, 1, {}, h); AT(m, 0, 30, 0.1, NEAR); for (let i = 12; i < 21; i++) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
