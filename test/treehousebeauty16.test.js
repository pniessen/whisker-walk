// The Treehouse, beauty pass 16: little living details and rare surprises. Pooled Points slots only; no triangle, mesh or caster.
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
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => rec.push('bird'), squirrel: () => {}, tap: () => rec.push('tap'), tok: () => rec.push('tok'), rustle: () => rec.push('rustle'), rope: () => rec.push('rope'), ...extra }, busy: () => false });
  return { scene, fest };
};
const pt = (m, name) => m.scene.getObjectByName(name);
const alpha = (m, name, i) => pt(m, name).geometry.attributes.color.array[i * 4 + 3];
const SP = { x: 3, y: 2.8, z: 4 };
const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
const sS = (m, k) => m.fest.nookAt.s + m.fest.nookAt.plan[k];

const maxOf = (m, key, t1, step, at = SP) => { let v = 0; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); v = Math.max(v, m.fest.nook[key]); } return v; };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 16 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster to the build', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('keeps the same arrays frame after frame and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }, 12.5); const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 60); m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('a woodpecker taps the oak by day only, with its knocking, and flits away when she comes close', () => {
    const rec = []; const day = mk('high', false, 1, {}, 12.5, rec); expect(maxOf(day, 'wood', 800, 0.2)).toBeGreaterThan(0.8); expect(rec).toContain('tap');
    expect(maxOf(mk('high', false, 1, {}, 22), 'wood', 800, 0.2)).toBe(0);
    expect(maxOf(mk('high', false, 1, {}, 12.5), 'wood', 800, 0.2, { x: N.WOOD.x, y: 0, z: N.WOOD.z + 1.5 })).toBeLessThan(0.05);
  });

  it('an acorn drops by her on some walks with a tok, never at night', () => {
    const rec = []; expect(maxOf(mk('high', false, 1, {}, 12.5, rec), 'acorn', 800, 0.1)).toBeGreaterThan(0.9); expect(rec).toContain('tok');
    expect(maxOf(mk('high', false, 1, {}, 23), 'acorn', 800, 0.2)).toBe(0);
  });

  it('a blue bird hops along the rail by day, chirps, and flies off when she comes near', () => {
    const rec = []; expect(maxOf(mk('high', false, 1, {}, 12.5, rec), 'bird', 800, 0.2)).toBeGreaterThan(0.8); expect(rec).toContain('bird');
    expect(maxOf(mk('high', false, 1, {}, 23), 'bird', 800, 0.2)).toBe(0);
    const near = mk('high', false, 1, {}, 12.5); let before = 0; let after = 0; let seen = 0;
    for (let t = 0; t < 800; t += 0.2) { near.fest.update(t, 0.2, { x: 0, y: 0, z: 25 }); if (near.fest.nook.bird > 0.9) { seen = t; break; } }
    expect(seen).toBeGreaterThan(0); const bp = pt(near, 'treehouse:festfriends').geometry.attributes.position.array; const at = near.fest.nookAt.m + near.fest.nookAt.plan.iBird; before = bp[at * 3 + 1];
    const k = [bp[at * 3], bp[at * 3 + 1], bp[at * 3 + 2]]; for (let t = seen; t < seen + 3; t += 0.1) near.fest.update(t, 0.1, { x: k[0], y: k[1] - 0.5, z: k[2] }); after = near.fest.nook.bird; expect(after).toBe(0); expect(before).toBeGreaterThan(-100);
  });

  it('the chime reads stronger: a wide swing, a second note, a gust of leaves with a rustle, and it rings as she passes; works without a voice', () => {
    const rec = []; const m = mk('high', false, 1, {}, 12.5, rec); let sw = 0; let gust = 0; for (let t = 0; t < 60; t += 0.1) { m.fest.update(t, 0.1, { x: N.CHIME.x, y: N.CHIME.y - 2, z: N.CHIME.z + 3 }); sw = Math.max(sw, m.fest.nook.chime); gust = Math.max(gust, m.fest.nook.gust); }
    expect(sw).toBeGreaterThan(0.7); expect(gust).toBe(1); expect(rec).toContain('rustle'); expect(rec.filter((k) => k === 71).length).toBeGreaterThan(0); expect(rec.filter((k) => k === 62).length).toBeGreaterThan(0);
    const glow = pt(m, 'treehouse:festglow'); expect(glow.geometry.attributes.color.array.length).toBeGreaterThan(0);
    const rec2 = []; const pass = mk('high', false, 1, {}, 12.5, rec2); for (let t = 0; t < 6; t += 0.1) pass.fest.update(t, 0.1, { x: N.CHIME.x, y: N.CHIME.y - 2, z: N.CHIME.z + 2 }); expect(rec2.filter((k) => k === 62).length).toBe(1);
    const mute = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, busy: () => false }); expect(() => { for (let t = 0; t < 60; t += 0.1) mute.update(t, 0.1, { x: N.CHIME.x, y: 0, z: N.CHIME.z + 3 }); }).not.toThrow(); mute.dispose();
  });

  it('the shooting star has a longer tail, a bigger burst and a three-note shimmer; lite has fewer slots', () => {
    const rec = []; const sm2 = mk('high', false, 1, {}, 23, rec); for (let t = 0; t < 1800; t += 0.1) sm2.fest.update(t, 0.1, SP);
    expect(rec.filter((k) => k === 78).length).toBeGreaterThan(0); expect(rec.filter((k) => k === 85).length).toBeGreaterThan(0); expect(rec.filter((k) => k === 90).length).toBeGreaterThan(0);
    const hi = sm2.fest.nookAt.plan; const lo = mk('lite', false, 1, {}, 23).fest.nookAt.plan; expect(hi.nStar).toBeGreaterThan(6); expect(hi.nWish).toBeGreaterThan(3); expect(lo.nStar).toBeLessThan(hi.nStar); expect(lo.nWish).toBeLessThan(hi.nWish);
  });

  it('a rope creaks once in a while as she crosses the bridge', () => {
    const rec = []; const m = mk('high', false, 1, {}, 12.5, rec); const l = [-3.0, 3.0]; for (let t = 0; t < 60; t += 0.1) m.fest.update(t, 0.1, { x: l[0], y: 0, z: l[1] }); const none = rec.filter((k) => k === 'rope').length; expect(none).toBe(0);
    const R = F.railAt(0, 0.5, 0, {}); const on = mk('high', false, 1, {}, 12.5, rec); for (let t = 0; t < 60; t += 0.1) on.fest.update(t, 0.1, { x: R.x, y: R.y - 0.93, z: R.z }); const n = rec.filter((k) => k === 'rope').length; expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(6);
  });

  it('reduced motion is the same still picture at every hour: no new creature, no gust, no acorn, no star; the chime hangs', () => {
    const mine = (m) => { const a = m.fest.nookAt; const out = []; for (const [name, base, n] of [['treehouse:festsparks', a.s, a.plan.s], ['treehouse:festfriends', a.m, a.plan.m], ['treehouse:festglow', a.g, a.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); } return JSON.stringify(out); };
    const pics = [3, 6.3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, {}, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, {}, 12.5); run(m, 0, 30); for (const key of ['wood', 'acorn', 'bird', 'gust', 'star', 'mouse', 'moth']) expect(m.fest.nook[key], key).toBe(0); expect(m.fest.nook.chime).toBe(0);
  });

  it('fewer slots on each lower rung', () => {
    for (let sd = 0; sd < 4; sd++) { const t = (r) => { const c = mk(r, false, sd, { now: DEC24 }).fest.counts; return c.s + c.m + c.g; }; expect(t('lite')).toBeLessThan(t('low')); expect(t('low')).toBeLessThanOrEqual(t('high')); }
  });

  it('keeps its words honest, reads no clock', () => {
    for (const f of ['treehousenook.js', 'treehousenooksound.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture/);
    }
  });
});
