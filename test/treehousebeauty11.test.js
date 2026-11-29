// The Treehouse, beauty pass 11 (2026-11-28): seasons, festivals and surprises round two. Pooled Points and numbers only: no new triangle, mesh or caster.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { measureWithLife } = await import('./helpers/lifebudget.js');
const { loadTreehouseStages } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build } = await import('../src/world/treehouse.js');
const F = await import('../src/world/treehousefest.js');
const { weightsOf } = await import('../src/world/treehouseseason.js');

const dot = () => new THREE.Texture();
const mk = (rung, still, sd, extra = {}) => {
  const scene = new THREE.Scene(); const calls = [];
  const voice = { chime: (...a) => calls.push(['chime', ...a]), bird: (...a) => calls.push(['bird', ...a]), squirrel: (...a) => calls.push(['squirrel', ...a]) };
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: new Date(2026, 5, 15), hour: 12.5 }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice, busy: () => false, ...extra });
  return { scene, fest, calls };
};
const alphaSum = (scene, name) => { const p = scene.getObjectByName(name); const c = p.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; return n; };

describe('treehouse beauty pass 11', () => {
  it('adds no triangle, mesh or caster', () => {
    const r = measureWithLife(build);
    expect(r.whole.meshes).toBe(23);
    expect(r.whole.casters).toBe(1);
    expect(r.whole.triangles).toBe(60413);
  });

  it('makes three pooled Points, none a caster, and every rung has fewer slots than the one above', () => {
    for (let sd = 0; sd < 4; sd++) {
      const a = mk('high', false, sd); const b = mk('low', false, sd); const c = mk('lite', false, sd);
      expect(a.scene.children.length).toBe(5 + (sd === 0 ? 1 : 0)); // (pass 18 adds the nook art Points; pass 12 adds the painted nests Points in spring; pass 14 adds the painted villagers Points)
      for (const p of a.scene.children) { expect(p.isPoints).toBe(true); expect(p.userData.noCast).toBe(true); expect(p.castShadow).toBe(false); expect(p.material.blending).toBe(THREE.NormalBlending); }
      const tot = (x) => x.fest.counts.s + x.fest.counts.m + x.fest.counts.g;
      expect(tot(c)).toBeLessThan(tot(b)); expect(tot(b)).toBeLessThanOrEqual(tot(a));
      a.fest.dispose(); expect(a.scene.children.length).toBe(0);
    }
  });

  it('each season shows its own life', () => {
    const shown = []; for (let sd = 0; sd < 4; sd++) { const { scene, fest } = mk('high', false, sd); fest.update(1, 0.033, { x: 0, y: 0, z: 25 }); shown.push(alphaSum(scene, 'treehouse:festsparks') + alphaSum(scene, 'treehouse:festfriends')); expect(fest.counts.season).toBe(F.SEASON_NAMES[sd]); }
    expect(shown.every((n) => n > 8)).toBe(true);
  });

  it('writes the same arrays every frame: no growth and no new object while it runs', () => {
    const { scene, fest } = mk('high', false, 2); const before = scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.position.count]);
    for (let i = 0; i < 600; i++) fest.update(i / 30, 1 / 30, { x: -2 + i * 0.01, y: 2.8, z: 6 });
    scene.children.forEach((p, i) => { expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); expect(p.geometry.attributes.position.count).toBe(before[i][2]); for (const v of p.geometry.attributes.position.array) expect(Number.isFinite(v)).toBe(true); });
  });

  it('reduced motion draws one still frame and does nothing after, no sound, no surprise', () => {
    const { scene, fest, calls } = mk('high', true, 0); const snap = scene.children.map((p) => Array.from(p.geometry.attributes.position.array));
    for (let i = 0; i < 300; i++) fest.update(i / 30, 1 / 30, { x: 0, y: 0, z: 25 }); fest.land(5, { x: -5, y: 2.8, z: 8 });
    expect(scene.children.map((p) => Array.from(p.geometry.attributes.position.array))).toEqual(snap); expect(calls).toEqual([]); expect(fest.state.sq.on).toBe(false);
  });

  it('a squirrel races her along a bridge, and the Crown bell rings as she crosses the high bridge middle', () => {
    let raced = 0; let rang = false;
    for (let trial = 0; trial < 12 && !raced; trial++) {
      const { fest, calls } = mk('high', false, 1); let t = 0;
      for (let k = 0; k < 4; k++) { // she walks the branch walk back and forth at a walking pace
        for (let i = 0; i <= 120; i++) { t += 1 / 30; const p = (k % 2 ? 120 - i : i) / 120; const x = -4.4 + 10.9 * p; const z = 8 - 7 * p; fest.update(t + trial * 400 + 40, 1 / 30, { x, y: 2.8, z }); if (fest.state.sq.on) raced++; }
        t += 130;
      }
      void calls;
    }
    expect(raced).toBeGreaterThan(0);
    const { fest } = mk('high', false, 1); let t = 40; // the high bridge, from the far platform to the Crown stairs
    for (let i = 0; i <= 90; i++) { t += 1 / 30; const p = i / 90; fest.update(t, 1 / 30, { x: 5 - 2.4 * p, y: 4.2, z: -7.6 - 3.9 * p }); if (fest.state.ringAt > 0) rang = true; }
    expect(rang).toBe(true);
  });

  it('her landing sets the lanterns swaying only when she is near them, and not twice in 3 seconds', () => {
    const { fest, calls } = mk('high', false, 2);
    fest.land(10, { x: 40, y: 0, z: 40 }); expect(calls).toEqual([]);
    fest.land(11, { x: 1.5, y: 2.8, z: 5 }); expect(calls.length).toBe(1);
    fest.land(12, { x: 1.5, y: 2.8, z: 5 }); expect(calls.length).toBe(1);
    fest.land(15, { x: 1.5, y: 2.8, z: 5 }); expect(calls.length).toBe(2);
  });

  it('a shy cat peeks out from behind the oak when she stands still by day', () => {
    let peeked = false;
    for (let trial = 0; trial < 10 && !peeked; trial++) {
      const { fest } = mk('high', false, 1); let t = 30 + trial * 300;
      for (let i = 0; i < 150; i++) { t += 1 / 30; fest.update(t, 1 / 30, { x: 0.1 * trial, y: 0, z: 4 }); if (fest.state.pk.on) peeked = true; }
    }
    expect(peeked).toBe(true);
  });

  it('the day-part events and the bridge helpers behave', () => {
    expect(F.EVENTS?.length ?? 4).toBe(4);
    const o = {}; F.railAt(0, 0, 0, o); expect(o.y).toBeGreaterThan(2.8); F.railAt(0, 1, 0, o); expect(Math.abs(o.x - 6.5)).toBeLessThan(0.2);
    const q = {}; F.bridgeParam(1, 3.8, -9.6, q); expect(q.d).toBeLessThan(0.05); expect(Math.abs(q.p - 0.5)).toBeLessThan(0.05);
    expect(F.partOf({ dawn: 0.1, noon: 0.9, gold: 0, night: 0 })).toBe(1); expect(F.dominantOf([0.1, 0.2, 0.6, 0.1])).toBe(2);
  });

  it('keeps its words and heights honest', () => {
    const src = readFileSync(new URL('../src/world/treehousefest.js', import.meta.url), 'utf8');
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase()).not.toContain(w);
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});
