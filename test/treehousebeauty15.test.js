// The Treehouse, beauty pass 15: little living details and rare surprises. Pooled Points slots only; no triangle, mesh or caster.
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
const mk = (rung, still, sd, ctxx = {}, hour = 22, rec = []) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document, ...ctxx }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: (k) => rec.push(k), bird: () => {}, squirrel: () => {} }, busy: () => false });
  return { scene, fest };
};
const pt = (m, name) => m.scene.getObjectByName(name);
const alpha = (m, name, i) => pt(m, name).geometry.attributes.color.array[i * 4 + 3];
const SP = { x: 3, y: 2.8, z: 4 };
const run = (m, t0, t1, at = SP) => { for (let t = t0; t <= t1; t += 0.1) m.fest.update(t, 0.1, at); };
const sS = (m, k) => m.fest.nookAt.s + m.fest.nookAt.plan[k];

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 15 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster to the build', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('keeps the same arrays frame after frame and frees them', () => {
    for (let sd = 0; sd < 4; sd++) {
      const m = mk('high', false, sd, { now: DEC24 }); const before = m.scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array]);
      run(m, 0, 40); m.scene.children.forEach((p, i) => { expect(p.castShadow).toBe(false); expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); });
      m.fest.dispose(); expect(m.scene.children.length).toBe(0);
    }
  });

  it('the cat naps by day, is gone at night, and its Zs stop when she tiptoes close', () => {
    const day = mk('high', false, 1, {}, 12.5); run(day, 0, 12); expect(day.fest.nook.nap).toBeGreaterThan(0.8); expect(alpha(day, 'treehouse:festsparks', sS(day, 'iNap'))).toBeGreaterThan(0.8);
    const night = mk('high', false, 1, {}, 22); run(night, 0, 12); expect(night.fest.nook.nap).toBe(0); expect(alpha(night, 'treehouse:festsparks', sS(night, 'iNap'))).toBe(0);
    const zs = (m) => { let s = 0; for (let i = 0; i < 3; i++) s += alpha(m, 'treehouse:festsparks', sS(m, 'iZ') + i); return s; };
    const far = mk('high', false, 1, {}, 12.5); let far0 = 0; for (let t = 0; t < 12; t += 0.1) { far.fest.update(t, 0.1, SP); far0 = Math.max(far0, zs(far)); }
    const close = mk('high', false, 1, {}, 12.5); let c0 = 0; for (let t = 0; t < 12; t += 0.1) { close.fest.update(t, 0.1, { x: N.NAP.x + 0.5, y: N.NAP.y, z: N.NAP.z - 0.3 }); if (t > 2) c0 = Math.max(c0, zs(close)); }
    expect(far0).toBeGreaterThan(0.5); expect(c0).toBeLessThan(0.1);
  });

  it('the chime rings softly when she is near, through the caller voice if there is one, and works without one', () => {
    const rec = []; const m = mk('high', false, 1, {}, 12.5, rec); run(m, 0, 40, { x: N.CHIME.x, y: N.CHIME.y - 2, z: N.CHIME.z + 3 }); expect(rec.length).toBeGreaterThan(0);
    const rec2 = []; const far = mk('high', false, 1, {}, 12.5, rec2); run(far, 0, 40, { x: 0, y: 0, z: 25 }); expect(rec2.length).toBe(0);
    const mute = F.createFest({ scene: new THREE.Scene(), audio: null, ground: { y: () => 0 }, now: JUN, hour: 12.5, doc: document }, { rung: 'high', reducedMotion: false, season: weightsOf('summer'), dotTexture: dot, busy: () => false }); expect(() => { for (let t = 0; t < 40; t += 0.1) mute.update(t, 0.1, { x: N.CHIME.x, y: 0, z: N.CHIME.z + 3 }); }).not.toThrow(); mute.dispose();
  });

  it('the mouse peeks at dawn and dusk only and ducks when she comes close; the moth is a night thing; dew is a dawn thing', () => {
    const peek = (hour, at) => { const m = mk('high', false, 1, {}, hour); let v = 0; for (let t = 0; t < 600; t += 0.2) { m.fest.update(t, 0.2, at); v = Math.max(v, m.fest.nook.mouse); } return v; };
    expect(peek(6.3, SP)).toBeGreaterThan(0.5); expect(peek(12.5, SP)).toBe(0); expect(peek(6.3, { x: 1.6, y: 0, z: -3.1 })).toBeLessThan(0.05);
    const nm = mk('high', false, 1, {}, 22); run(nm, 0, 5); expect(nm.fest.nook.moth).toBeGreaterThan(0.7); const dm = mk('high', false, 1, {}, 12.5); run(dm, 0, 5); expect(dm.fest.nook.moth).toBe(0);
    const dw = mk('high', false, 1, {}, 6.3); run(dw, 0, 5); expect(dw.fest.nook.dew).toBeGreaterThan(0.3); expect(dm.fest.nook.dew).toBe(0);
  });

  it('a ladybird walks the rail on some walks, never at night; a shooting star crosses on some clear nights only, with one soft chime', () => {
    let lady = 0; const lm = mk('high', false, 1, {}, 12.5); for (let t = 0; t < 1500; t += 0.5) { lm.fest.update(t, 0.5, SP); lady = Math.max(lady, lm.fest.nook.lady); } expect(lady).toBeGreaterThan(0.5);
    let nl = 0; const nlm = mk('high', false, 1, {}, 22); for (let t = 0; t < 1500; t += 0.5) { nlm.fest.update(t, 0.5, SP); nl = Math.max(nl, nlm.fest.nook.lady); } expect(nl).toBe(0);
    const rec = []; const sm2 = mk('high', false, 1, {}, 23, rec); let st = 0; for (let t = 0; t < 1800; t += 0.1) { sm2.fest.update(t, 0.1, SP); st = Math.max(st, sm2.fest.nook.star); } expect(st).toBe(1); expect(rec.filter((k) => k === 78).length).toBeGreaterThan(0);
    const day = mk('high', false, 1, {}, 12.5); let ds = 0; for (let t = 0; t < 1800; t += 0.5) { day.fest.update(t, 0.5, SP); ds = Math.max(ds, day.fest.nook.star); } expect(ds).toBe(0);
  });

  it('reduced motion is the same still picture at every hour: the cat sleeps, the chime hangs, the ladybird rests, dew shows; no mouse, moth or star', () => {
    const mine = (m) => { const a = m.fest.nookAt; const out = []; for (const [name, base, n] of [['treehouse:festsparks', a.s, a.plan.s], ['treehouse:festfriends', a.m, a.plan.m], ['treehouse:festglow', a.g, a.plan.g]]) { const P = pt(m, name); for (let i = base; i < base + n; i++) out.push(...P.geometry.attributes.color.array.slice(i * 4, i * 4 + 4), ...P.geometry.attributes.position.array.slice(i * 3, i * 3 + 3)); } return JSON.stringify(out); };
    const pics = [3, 6.3, 12.5, 19.5, 22].map((h) => { const m = mk('high', true, 1, {}, h); run(m, 0, 30); return mine(m); });
    for (const p of pics) expect(p).toBe(pics[0]);
    const m = mk('high', true, 1, {}, 22); run(m, 0, 30); expect(m.fest.nook.mouse).toBe(0); expect(m.fest.nook.star).toBe(0); expect(m.fest.nook.moth).toBe(0); expect(m.fest.nook.nap).toBe(1);
  });

  it('fewer slots on each lower rung', () => {
    for (let sd = 0; sd < 4; sd++) { const t = (r) => { const c = mk(r, false, sd, { now: DEC24 }).fest.counts; return c.s + c.m + c.g; }; expect(t('lite')).toBeLessThan(t('low')); expect(t('low')).toBeLessThanOrEqual(t('high')); }
  });

  it('keeps its words and heights honest, reads no clock', () => {
    for (const f of ['treehousenook.js', 'treehousefolk.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture/);
    }
  });
});
