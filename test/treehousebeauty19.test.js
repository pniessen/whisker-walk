// The Treehouse, beauty pass 19: a straw hive with bees, the mail by jay, a hedgehog (three more painted lives in the same art Points).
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
for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 19 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster, and keeps one art Points of nineteen slots', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, {}, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(m.scene.children.length).toBe(5);
  });

  it('a straw hive hangs from the oak all day and night (not in reduced motion), and three bees circle it by day in the warm seasons', () => {
    const m = mk('high', false, 1, {}, 12.5); const cells = new Set(); AT(m, 0, 20, 0.1, WALK);
    expect(slot(m, N.ART.hive).a).toBe(1); expect(slot(m, N.ART.hive).cell).toBe(6);
    for (let i = 0; i < 3; i++) { const s = slot(m, N.ART.bee + i); expect(s.a).toBeGreaterThan(0.9); expect(s.cell).toBe(7); }
    const b0 = slot(m, N.ART.bee); AT(m, 20, 21, 0.1, WALK); const b1 = slot(m, N.ART.bee); expect(Math.hypot(b1.x - b0.x, b1.z - b0.z)).toBeGreaterThan(0.05);
    const night = mk('high', false, 1, {}, 23); AT(night, 0, 10); expect(slot(night, N.ART.hive).a).toBe(1); for (let i = 0; i < 3; i++) expect(slot(night, N.ART.bee + i).a).toBe(0);
    const win = mk('high', false, 3, {}, 12.5); AT(win, 0, 10); for (let i = 0; i < 3; i++) expect(slot(win, N.ART.bee + i).a).toBe(0);
    const lite = mk('lite', false, 1, {}, 12.5); AT(lite, 0, 10); expect(slot(lite, N.ART.bee + 1).a).toBeGreaterThan(0.9); expect(slot(lite, N.ART.bee + 2).a).toBe(0);
    // hive and bees stay on the oak's side of the walk and never rise above the Crown
    const hv = slot(m, N.ART.hive); expect(Math.abs(hv.x)).toBeLessThan(4); expect(hv.y).toBeGreaterThan(0);
  });

  it('bees spread wider when she comes close to the hive', () => {
    const far = mk('high', false, 1, {}, 12.5); const close = mk('high', false, 1, {}, 12.5); let rf = 0; let rc = 0; const hv = (m) => slot(m, N.ART.hive);
    for (let t = 0; t < 30; t += 0.1) { far.fest.update(t, 0.1, WALK); close.fest.update(t, 0.1, { x: hv(close).x, y: 0, z: hv(close).z + 2.5 }); const h1 = hv(far); const h2 = hv(close);
      rf = Math.max(rf, Math.hypot(slot(far, N.ART.bee).x - h1.x, slot(far, N.ART.bee).z - h1.z)); rc = Math.max(rc, Math.hypot(slot(close, N.ART.bee).x - h2.x, slot(close, N.ART.bee).z - h2.z)); }
    expect(rc).toBeGreaterThan(rf);
  });

  it('the mail jay: rare, by day only, flies in, drops a letter that ends at the post box, and is never there at night', () => {
    const m = mk('high', false, 1, {}, 12.5); let seen = 0; let letterSeen = 0; let minLetterY = 99; let at = 0;
    for (let t = 0; t < 4000; t += 0.1) { m.fest.update(t, 0.1, WALK); const j = slot(m, N.ART.jay); const l = slot(m, N.ART.letter);
      if (j.a > 0.5) { seen++; expect(j.cell).toBe(8); } if (l.a > 0.5) { letterSeen++; expect(l.cell).toBe(9); minLetterY = Math.min(minLetterY, l.y); if (Math.abs(l.x - 4) < 0.6 && l.z > 22) at++; } }
    expect(seen).toBeGreaterThan(40); expect(seen).toBeLessThan(2400); expect(letterSeen).toBeGreaterThan(10); expect(minLetterY).toBeLessThan(2); expect(at).toBeGreaterThan(0);
    const q = mk('high', false, 1, {}, 23); let jm = 0; for (let t = 0; t < 4000; t += 0.2) { q.fest.update(t, 0.2, WALK); jm = Math.max(jm, slot(q, N.ART.jay).a, slot(q, N.ART.letter).a); } expect(jm).toBe(0);
  });

  it('the jay peeps once with the walk\'s own bird voice (optional: none without one)', () => {
    let birds = 0; const scene = new THREE.Scene(); const mkv = (voice) => F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf(F.SEASON_NAMES[1]), dotTexture: dot, voice, busy: () => false });
    void scene; const a = mkv({ chime: () => {}, bird: () => birds++, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }); const b = mkv(null);
    for (let t = 0; t < 4000; t += 0.1) { a.update(t, 0.1, WALK); b.update(t, 0.1, WALK); }
    expect(birds).toBeGreaterThan(0); expect(birds).toBeLessThan(40);
  });

  it('the hedgehog walks by at dusk or night (never by day or in winter) and rolls into a ball when she is near', () => {
    const FAR = { x: 14, y: 0, z: 25 }; const m = mk('high', false, 1, {}, 22); let walk = 0; let ball = 0; const xs = [];
    for (let t = 0; t < 6000; t += 0.1) { m.fest.update(t, 0.1, FAR); const s = slot(m, N.ART.hog); if (s.a > 0.5) { expect([10, 11]).toContain(s.cell); xs.push(s.x); if (s.cell === 10) walk++; else ball++; } }
    expect(walk).toBeGreaterThan(20); expect(ball).toBe(0); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3);
    const c = mk('high', false, 1, {}, 22); let cb = 0; let first = null;
    for (let t = 0; t < 6000; t += 0.1) { const s0 = slot(c, N.ART.hog); c.fest.update(t, 0.1, s0.a > 0.5 ? { x: s0.x, y: 0, z: s0.z + 1.2 } : FAR); const s = slot(c, N.ART.hog); if (s.a > 0.5 && s.cell === 11) { cb++; first ??= s.x; } }
    expect(cb).toBeGreaterThan(5);
    for (const [h, sd] of [[12.5, 1], [22, 3]]) { const q = mk('high', false, sd, {}, h); let mx = 0; for (let t = 0; t < 6000; t += 0.2) { q.fest.update(t, 0.2, FAR); mx = Math.max(mx, slot(q, N.ART.hog).a); } expect(mx, `${h} ${sd}`).toBe(0); }
  });

  it('reduced motion hides the hive, bees, jay, letter and hedgehog at every hour', () => {
    for (const h of [3, 12.5, 19.5, 22]) { const m = mk('high', true, 1, {}, h); AT(m, 0, 30, 0.1, NEAR); for (let i = 5; i < 12; i++) expect(slot(m, i).a, `${h} h slot ${i}`).toBe(0); }
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
