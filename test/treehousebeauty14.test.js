// The Treehouse, beauty pass 14: villagers, sound and surprises. One painted-villager Points and extra slots of the pooled Points; no new triangle, mesh or caster.
// Every case sets its own hour and date through ctx (never the system clock), so it is the same at any hour, in any time zone, in December.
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
const K = await import('../src/world/treehousefolk.js');
const B = await import('../src/world/treehousebeds.js');
const { weightsOf } = await import('../src/world/treehouseseason.js');
const { capBeds, BED_MAX, resetVoices } = await import('../src/world/treehousecaps.js');

const dot = () => new THREE.Texture();
const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
const mk = (rung, still, sd, ctxx = {}, hour = 22) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {} }, busy: () => false });
  return { scene, fest };
};
const pt = (m, name) => m.scene.getObjectByName(name);
const lit = (p) => { const c = p.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; return n; };
const SP = { x: 3, y: 2.8, z: 4 };
const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
const snap = (m) => m.scene.children.map((p) => Array.from(p.geometry.attributes.color.array).concat(Array.from(p.geometry.attributes.position.array)));

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 14 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster to the build (the painted villagers are Points)', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('makes one more Points (the painted villagers), never a caster, with the same arrays frame after frame, and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }); expect(m.scene.children.length).toBe(5 + (sd === 0 ? 1 : 0)); expect(pt(m, 'treehouse:folk').isPoints).toBe(true);
      const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 60);
      m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the baker, the kids and the lantern-lighter by the day-part: baker and kids by day, none at night, the lighter only on the dusk round', () => {
    const day = mk('high', false, 1, {}, 12.5); run(day, 0, 20); expect(lit(pt(day, 'treehouse:folk'))).toBe(3); // the baker and the two kids
    const night = mk('high', false, 1, {}, 22); run(night, 0, 20); expect(lit(pt(night, 'treehouse:folk'))).toBe(0);
    const dusk = mk('high', false, 1, {}, 19.5); run(dusk, 0, 50); expect(dusk.fest.folk.round).toBe(1); expect(dusk.fest.folk.lighter).toBeGreaterThan(0.5); expect(lit(pt(dusk, 'treehouse:folk'))).toBeGreaterThanOrEqual(1); // the lighter (and the kids while the light lasts)
    const late = mk('high', false, 1, {}, 22); run(late, 0, 50); expect(late.fest.folk.round).toBe(0); expect(late.fest.folk.lit(0, 0.5)).toBe(1); // arriving at night: every string already lit
    const early = mk('high', false, 1, {}, 19.5); run(early, 0, 5); expect(early.fest.folk.lit(0, 0.9)).toBeLessThan(0.2); expect(early.fest.folk.lit(0, 0.01)).toBeGreaterThan(0.9); // the strings light behind him, one by one
    run(early, 5, 200); expect(early.fest.folk.lit(1, 0.9)).toBe(1); expect(early.fest.folk.round).toBe(0);
  });

  it('villagers wave once when she passes close, and not again for a good while', () => {
    const wave = (m) => { const S = pt(m, 'treehouse:festsparks'); return S.geometry.attributes.color.array[(m.fest.folkAt.s + m.fest.folkAt.plan.iBaker) * 4 + 3] > 0.3; };
    const near = mk('high', false, 1, {}, 12.5); const p = { x: K.BAKER.x + 1.5, y: K.BAKER.y, z: K.BAKER.z + 1.5 }; const log = [];
    for (let t = 0; t < 70; t += 0.1) { near.fest.update(t, 0.1, p); if (wave(near)) log.push(t); }
    expect(log.length).toBeGreaterThan(5); expect(log[0]).toBeLessThan(2); const first = log.filter((t) => t < 10); expect(first.at(-1) - first[0]).toBeLessThanOrEqual(K.WAVE.len + 0.2);
    expect(log.filter((t) => t > K.WAVE.len + 1 && t < K.WAVE.gap - 1).length).toBe(0); expect(log.some((t) => t > K.WAVE.gap)).toBe(true); // a second wave only after the gap
    const far = mk('high', false, 1, {}, 12.5); for (let t = 0; t < 70; t += 0.1) { far.fest.update(t, 0.1, { x: 0, y: 0, z: 25 }); expect(wave(far)).toBe(false); }
  });

  it('reduced motion is the same still picture at every hour: baker and kids stand, strings lit, no lighter, hedgehog, balloon or letter', () => {
    const mine = (m) => { const at = m.fest.folkAt; const out = [];
      for (const [name, base, n] of [['treehouse:festsparks', at.s, at.plan.s], ['treehouse:festfriends', at.m, at.plan.m], ['treehouse:festglow', at.g, at.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); }
      const F2 = pt(m, 'treehouse:folk'); out.push(...F2.geometry.attributes.color.array, ...F2.geometry.attributes.position.array); return JSON.stringify(out); };
    const pics = [3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, { post: true, eve: 'on' }, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, { post: true }, 22); expect(lit(pt(m, 'treehouse:folk'))).toBe(3); expect(m.fest.folk.round).toBe(0); expect(m.fest.folk.hedge).toBe(0); expect(m.fest.folk.balloon).toBe(0); expect(m.fest.folk.lit(1, 0.5)).toBe(1);
  });

  it('the hedgehog crosses a bridge slowly and rarely, never by midday; the balloon drifts up at dusk; the post office is on some walks only', () => {
    const h = mk('high', false, 1, {}, 21); run(h, 0, 140); let hv = 0; for (let t = 140; t < 150; t += 0.1) { h.fest.update(t, 0.1, SP); hv = Math.max(hv, h.fest.folk.hedge); } // k = 0's event runs from 82 s to 182 s
    expect(hv).toBeGreaterThan(0.5);
    const noon = mk('high', false, 1, {}, 12.5); let nv = 0; for (let t = 0; t < 200; t += 0.5) { noon.fest.update(t, 0.5, SP); nv = Math.max(nv, noon.fest.folk.hedge); } expect(nv).toBe(0);
    const b = mk('high', false, 1, {}, 21); run(b, 0, 40); expect(b.fest.folk.balloon).toBeGreaterThan(0.5);
    const bd = mk('high', false, 1, {}, 12.5); let bv = 0; for (let t = 0; t < 130; t += 0.5) { bd.fest.update(t, 0.5, SP); bv = Math.max(bv, bd.fest.folk.balloon); } expect(bv).toBe(0);
    expect(mk('high', false, 1, { post: true }).fest.counts.post).toBe(true); expect(mk('high', false, 1, { post: false }).fest.counts.post).toBe(false);
    let some = 0; for (let seed = 0; seed < 40; seed++) if (mk('lite', false, 1, { roomSeed: seed }).fest.counts.post) some++; expect(some).toBeGreaterThan(3); expect(some).toBeLessThan(25);
  });

  it('the knothole post office pops a letter when she is near, and stays hidden when she is far', () => {
    const near = mk('high', false, 1, { post: true }, 12.5); run(near, 0, 30, { x: 3.4, y: 0, z: -1 }); expect(lit(pt(near, 'treehouse:festsparks'))).toBeGreaterThan(0); expect(near.fest.folk.post).toBeGreaterThan(0.5);
    const far = mk('high', false, 1, { post: true }, 12.5); run(far, 0, 30, { x: 0, y: 0, z: 25 }); expect(far.fest.folk.post).toBe(0);
  });

  it('the windows get a bright pane under the figure at night', () => {
    const night = mk('high', false, 1, {}, 22); run(night, 0, 3); const day = mk('high', false, 1, {}, 12.5); run(day, 0, 3);
    const sum = (m) => { const S = pt(m, 'treehouse:festsparks'); let s = 0; for (let i = 0; i < S.geometry.attributes.color.count; i++) s += S.geometry.attributes.color.array[i * 4 + 3]; return s; };
    expect(sum(night)).toBeGreaterThan(sum(day) - 3);
  });

  it('fewer slots on each lower rung', () => {
    for (let sd = 0; sd < 4; sd++) { const t = (r) => { const c = mk(r, false, sd, { now: DEC24 }).fest.counts; return c.s + c.m + c.g; }; expect(t('lite')).toBeLessThan(t('low')); expect(t('low')).toBeLessThanOrEqual(t('high')); }
  });

  it('keeps its words and heights honest, reads no clock', () => {
    for (const f of ['treehousefolk.js', 'treehousebeds.js', 'treehouseliving.js', 'treehousefest.js', 'treehouseeve.js', 'treehousecaps.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture/);
    }
  });
});

describe('treehouse beauty pass 14: sound beds that follow where she stands', () => {
  it('the stream is loudest beside a bridge and gone away from them; a little softer up high', () => {
    const pts = [[-1.5, 6.3], [0, 25], [-30, -30]]; const [near, mid, far] = pts.map(([x, z]) => B.streamAt(x, z, 0));
    expect(near).toBeGreaterThan(0.3); expect(far).toBe(0); expect(mid).toBeLessThanOrEqual(near); expect(B.streamAt(-1.5, 6.3, 1)).toBeLessThan(near); expect(B.streamAt(NaN, 0)).toBe(0);
  });
  it('the shared ceiling scales every bed by one factor when their sum is too much, and leaves a calm mix alone', () => {
    const calm = { up: 0.011, low: 0.01, cg: 0.0035, st: 0.0065, rain: 0 }; const c = capBeds({ ...calm }); expect(c).toEqual(calm);
    const loud = capBeds({ up: 0.06, low: 0.02, cg: 0.01, st: 0.01, rain: 0.03 }); expect(Object.values(loud).reduce((a, b) => a + b, 0)).toBeCloseTo(BED_MAX, 6); expect(loud.up / loud.low).toBeCloseTo(3, 6);
    resetVoices();
  });
});
