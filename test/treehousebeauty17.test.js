// The Treehouse, beauty pass 17: little living details and rare surprises. Pooled Points slots only; no triangle, mesh or caster.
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
const N = await import('../src/world/treehousenook.js');
const { weightsOf } = await import('../src/world/treehouseseason.js');

const dot = () => new THREE.Texture();
const JUN = new Date(2026, 5, 15, 12, 0); const DEC24 = new Date(2026, 11, 24, 20, 0);
const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = [], extra = {}) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => rec.push('bird'), squirrel: () => {}, tap: () => rec.push('tap'), tok: () => rec.push('tok'), rustle: () => rec.push('rustle'), rope: () => rec.push('rope'), glow: () => rec.push('glow'), ...extra }, busy: () => false });
  return { scene, fest };
};
const pt = (m, name) => m.scene.getObjectByName(name);
const alpha = (m, name, i) => pt(m, name).geometry.attributes.color.array[i * 4 + 3];
const SP = { x: 3, y: 2.8, z: 4 };
const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
const sS = (m, k) => m.fest.nookAt.s + m.fest.nookAt.plan[k];

const maxOf = (m, key, t1, step, at = SP) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, m.fest.nook[key]); } return v; };


const spots = (m, k) => { const a = m.fest.nookAt; const P = pt(m, 'treehouse:festfriends'); return P.geometry.attributes.position.array.slice((a.m + a.plan[k]) * 3, (a.m + a.plan[k]) * 3 + 3); };
const WALK = { x: 0, y: 0, z: 25 };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 17 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster to the build', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('keeps the same arrays frame after frame and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }, 22); const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 60); m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the pass 16 woodpecker body is gone: no second bird beside pass 5\'s', () => {
    const m = mk('high', false, 1, {}, 12.5); run(m, 0, 40, WALK); const a = m.fest.nookAt; expect(a.plan.iWood).toBeUndefined();
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'wood', 800, 0.2)).toBeGreaterThan(0.8); expect(maxOf(mk('high', false, 1, {}, 23), 'wood', 800, 0.2)).toBe(0);
  });

  it('a spider lowers on a thread by day, and climbs back fast when she comes close', () => {
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'spider', 800, 0.2)).toBeGreaterThan(0.9); expect(maxOf(mk('high', false, 1, {}, 23), 'spider', 800, 0.2)).toBe(0);
    const m = mk('high', false, 1, {}, 12.5); let lowest = 99; let top = 0;
    for (let t = 0; t < 800; t += 0.1) { m.fest.update(t, 0.1, WALK); if (m.fest.nook.spider > 0.95) { const y = spots(m, 'iSpiderM')[1]; lowest = Math.min(lowest, y); top = Math.max(top, y); } }
    expect(top - lowest).toBeGreaterThan(0.5);
  });

  it('a feather drifts down where the blue bird flew off, and settles', () => {
    const m = mk('high', false, 1, {}, 12.5); let seen = 0; let bt = -1; let f = 0;
    for (let t = 0; t < 800 && bt < 0; t += 0.2) { m.fest.update(t, 0.2, WALK); if (m.fest.nook.bird > 0.9) { bt = t; const p = spots(m, 'iBird'); bt = [t, p]; } }
    expect(bt).not.toBe(-1); const [t0, p] = bt; for (let t = t0; t < t0 + 3; t += 0.1) m.fest.update(t, 0.1, { x: p[0], y: p[1] - 0.5, z: p[2] });
    for (let t = t0 + 3; t < t0 + 12; t += 0.1) { m.fest.update(t, 0.1, { x: p[0], y: p[1] - 0.5, z: p[2] }); f = Math.max(f, m.fest.nook.feather); }
    expect(f).toBeGreaterThan(0.5); for (let t = t0 + 12; t < t0 + 20; t += 0.1) m.fest.update(t, 0.1, WALK); expect(m.fest.nook.feather).toBe(0);
  });

  it('glow mushrooms breathe at night only, spores rise and one ping sounds when she is near', () => {
    const rec = []; const near = mk('high', false, 1, {}, 23, rec); const s0 = near.fest.nookAt; let max = 0; let spore = 0;
    for (let t = 0; t < 25; t += 0.1) { near.fest.update(t, 0.1, { x: N.SHROOM.x, y: 0, z: N.SHROOM.z + 0.8 }); max = Math.max(max, near.fest.nook.shroom); spore = Math.max(spore, alpha(near, 'treehouse:festsparks', s0.s + s0.plan.iSpore)); }
    expect(max).toBeGreaterThan(0.9); expect(spore).toBeGreaterThan(0.1); expect(rec.filter((k) => k === 'glow').length).toBe(1);
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'shroom', 60, 0.2)).toBe(0);
  });

  it('a flying squirrel glides from the oak to the first bridge at twilight or night, sometimes; never by day, nothing without a voice breaks', () => {
    const rec = []; const m = mk('high', false, 1, {}, 23, rec); let seen = 0; let moved = 0; let first = null;
    for (let t = 0; t < 2400; t += 0.1) { m.fest.update(t, 0.1, { x: 0, y: 0, z: 4 }); if (m.fest.nook.glide > 0.5) { seen++; const p = spots(m, 'iGlideM'); if (!first) first = [...p]; moved = Math.max(moved, Math.hypot(p[0] - first[0], p[2] - first[2])); } }
    expect(seen).toBeGreaterThan(5); expect(moved).toBeGreaterThan(3); expect(rec).toContain('rustle');
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'glide', 2400, 0.2, { x: 0, y: 0, z: 4 })).toBe(0);
    const mute = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 23, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, busy: () => false }); expect(() => { for (let t = 0; t < 600; t += 0.1) mute.update(t, 0.1, { x: 0, y: 0, z: 4 }); }).not.toThrow(); mute.dispose();
  });

  it('reduced motion is the same still picture at every hour: none of the new things', () => {
    const mine = (m) => { const a = m.fest.nookAt; const out = []; for (const [name, base, n] of [['treehouse:festsparks', a.s, a.plan.s], ['treehouse:festfriends', a.m, a.plan.m], ['treehouse:festglow', a.g, a.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); } return out.join(','); };
    const pics = [3, 6.3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, {}, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, {}, 22); run(m, 0, 30); for (const key of ['spider', 'feather', 'shroom', 'glide', 'wood']) expect(m.fest.nook[key], key).toBe(0);
  });

  it('keeps its words honest, reads no clock', () => {
    for (const f of ['treehousenook.js', 'treehousenooksound.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
