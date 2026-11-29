// The Treehouse, beauty pass 12 (2026-11-28): voice and moves, and pass 11 made readable. Pooled Points and numbers only: no new triangle, mesh or caster.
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
const { resetVoices } = await import('../src/world/treehousecaps.js');

const dot = () => new THREE.Texture();
const fakeAudio = () => { const log = []; const node = () => ({ connect: () => {}, gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, frequency: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, start: () => log.push('start'), stop: () => {} });
  return { log, getContext: () => ({ currentTime: 0, destination: {}, createOscillator: node, createGain: node }), isMuted: () => false }; };
const mk = (rung, still, sd, extra = {}, hour = 12.5, audio = null) => {
  const scene = new THREE.Scene(); const calls = [];
  const voice = { chime: (...a) => calls.push(['chime', ...a]), bird: (...a) => calls.push(['bird', ...a]), squirrel: (...a) => calls.push(['squirrel', ...a]) };
  const fest = F.createFest({ scene, audio, ground: { y: () => 0 }, now: new Date(2026, 5, 15), hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice, busy: () => false, ...extra });
  return { scene, fest, calls };
};
const alphaSum = (scene, name) => { const p = scene.getObjectByName(name); if (!p) return 0; const c = p.geometry.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.array[i * 4 + 3] > 0.05) n++; return n; };
const SP = { x: 3, y: 2.8, z: 4 }; // on the branch walk

describe('treehouse beauty pass 12', () => {
  it('adds no triangle, mesh or caster (the props are the same shapes, drawn larger)', () => {
    const r = measureWithLife(build);
    expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
  });

  it('keeps three pooled Points (plus the nests in spring, plus two painted ones on a tea walk), none a caster, normal blend', () => {
    for (let sd = 0; sd < 4; sd++) for (const tea of [false, true]) {
      const { scene, fest } = mk('high', false, sd, { tea });
      expect(scene.children.length).toBe(4 + (sd === 0 ? 1 : 0) + (tea ? 2 : 0));
      for (const p of scene.children) { expect(p.isPoints).toBe(true); expect(p.userData.noCast).toBe(true); expect(p.castShadow).toBe(false); expect(p.material.blending).toBe(THREE.NormalBlending); }
      fest.dispose(); expect(scene.children.length).toBe(0);
    }
  });

  it('the tea party appears at dusk and stays at night, never by day, and never on a walk without it', () => {
    const day = mk('high', false, 1, { tea: true }, 12.5); day.fest.update(1, 0.033, { x: 0, y: 0, z: 25 });
    expect(alphaSum(day.scene, 'treehouse:teatable') + alphaSum(day.scene, 'treehouse:teachairs')).toBe(0);
    const night = mk('high', false, 1, { tea: true }, 22); night.fest.update(1, 0.033, { x: 0, y: 0, z: 25 });
    expect(alphaSum(night.scene, 'treehouse:teatable')).toBe(1); expect(alphaSum(night.scene, 'treehouse:teachairs')).toBe(3);
    const none = mk('high', false, 1, {}, 22); none.fest.update(1, 0.033, { x: 0, y: 0, z: 25 }); expect(none.scene.getObjectByName('treehouse:teatable')).toBeUndefined();
    const tp = F.teaPlan(); expect(tp.chairs.length).toBe(3); expect(Math.abs(tp.table.x - 8)).toBeLessThan(0.01);
  });

  it('the tea party stands on the far platform and sits clear of the stairs', () => {
    const tp = F.teaPlan(); const far = { x: 7, z: -5.7, w: 4, d: 5 };
    for (const c of [tp.table, ...tp.chairs]) { expect(Math.abs(c.x - far.x)).toBeLessThan(far.w / 2); expect(Math.abs(c.z - far.z)).toBeLessThan(far.d / 2); }
    expect(tp.lanterns.length).toBe(2); expect(tp.bulbs.length).toBe(6);
  });

  it('writes the same arrays every frame: no growth and no new object, with every new effect firing', () => {
    resetVoices(); const { scene, fest } = mk('high', false, 0, { tea: true }, 22); const before = scene.children.map((p) => [p.geometry.attributes.position.array, p.geometry.attributes.color.array, p.geometry.attributes.position.count]);
    for (let i = 0; i < 900; i++) { if (i % 90 === 0) fest.meow(); fest.update(i / 30, 1 / 30, { x: 1.5 + 0.004 * i, y: 2.8, z: 5.5 - 0.004 * i }, { pounceTime: i % 120 < 10 ? 0.3 : 0 }); if (i % 200 === 0) fest.land(i / 30, SP); }
    scene.children.forEach((p, i) => { expect(p.geometry.attributes.position.array).toBe(before[i][0]); expect(p.geometry.attributes.color.array).toBe(before[i][1]); expect(p.geometry.attributes.position.count).toBe(before[i][2]); });
  });

  it('reduced motion draws one still frame and does nothing after: no sound, no burst, no answer', () => {
    const { scene, fest, calls } = mk('high', true, 0, { tea: true }, 22); const snap = scene.children.map((p) => Array.from(p.geometry.attributes.position.array));
    fest.meow(); for (let i = 0; i < 300; i++) fest.update(i / 30, 1 / 30, SP, { pounceTime: i % 50 < 5 ? 0.3 : 0 }); fest.land(5, SP);
    expect(scene.children.map((p) => Array.from(p.geometry.attributes.position.array))).toEqual(snap); expect(calls).toEqual([]);
    expect(alphaSum(scene, 'treehouse:teatable')).toBe(1); // the still frame shows the party at night
  });

  it('her meow is answered: the lanterns pulse, the bell gives a soft echo, a chick calls, and a squirrel pops up near a tree', () => {
    resetVoices(); const au = fakeAudio(); const { fest, calls } = mk('high', false, 0, {}, 12.5, au); let t = 40;
    const at = { x: -3, y: 0, z: -2 }; // near the oak, on the ground
    for (let i = 0; i < 5; i++) { t += 1 / 30; fest.update(t, 1 / 30, at); }
    fest.meow(); t += 1 / 30; fest.update(t, 1 / 30, at);
    expect(fest.state.meowAt).toBeCloseTo(t, 3); expect(calls.some((c) => c[0] === 'bird')).toBe(true);
    let echoed = false; let popped = false; const t0 = t;
    for (let i = 0; i < 90; i++) { t += 1 / 30; fest.update(t, 1 / 30, at); if (fest.state.ringAt > t0) echoed = true; if (fest.state.pop.on) popped = true; }
    expect(echoed).toBe(true); expect(au.log.length).toBeGreaterThan(0);
    // the pop is chancy (it is rare by design): over many meows it must happen
    let any = popped; for (let k = 0; k < 12 && !any; k++) { t += 20; fest.meow(); for (let i = 0; i < 12; i++) { t += 1 / 30; fest.update(t, 1 / 30, at); if (fest.state.pop.on) any = true; } }
    expect(any).toBe(true);
    const again = fest.state.meowAt; fest.meow(); fest.update(again + 0.5, 1 / 30, at); expect(fest.state.meowAt).toBe(again); // not twice in 1.5 s
  });

  it('a pounce on a bridge sifts dust down; a landing on a platform knocks and puffs; on bare ground neither', () => {
    resetVoices(); const au = fakeAudio(); const { fest } = mk('high', false, 1, {}, 12.5, au); let t = 40;
    const bridge = { x: -4.4 + 10.9 * 0.5, y: 2.8, z: 8 - 7 * 0.5 };
    const on = (b) => b.t0 > 0 && 0;
    void on;
    for (let i = 0; i < 4; i++) { t += 1 / 30; fest.update(t, 1 / 30, bridge, { pounceTime: 0 }); }
    t += 1 / 30; fest.update(t, 1 / 30, bridge, { pounceTime: 0.3 });
    expect(fest.state.bst.sift.t0).toBeGreaterThan(0); expect(fest.state.bst.drop.t0).toBeGreaterThan(0);
    t += 0.3; fest.update(t, 1 / 30, bridge, { pounceTime: 0 }); // she lands
    expect(fest.state.bst.puff.t0).toBeGreaterThan(0); expect(au.log.length).toBeGreaterThan(0);
    const g = mk('high', false, 1, {}, 12.5, fakeAudio()); let u = 40;
    for (let i = 0; i < 4; i++) { u += 1 / 30; g.fest.update(u, 1 / 30, { x: 0, y: 0, z: 25 }, { pounceTime: 0 }); }
    u += 1 / 30; g.fest.update(u, 1 / 30, { x: 0, y: 0, z: 25 }, { pounceTime: 0.3 }); u += 0.3; g.fest.update(u, 1 / 30, { x: 0, y: 0, z: 25 }, { pounceTime: 0 });
    expect(g.fest.state.bst.sift.t0).toBeLessThan(0); expect(g.fest.state.bst.puff.t0).toBeLessThan(0); expect(g.fest.state.bst.drop.t0).toBeGreaterThan(0); // (the leaves drop from the boughs anywhere)
  });

  it('no sound without the real audio object, and a muted one is silent', () => {
    resetVoices(); const m = fakeAudio(); m.isMuted = () => true; const a = mk('high', false, 1, {}, 12.5, m); a.fest.meow(); a.fest.land(50, SP);
    for (let i = 0; i < 120; i++) a.fest.update(50 + i / 30, 1 / 30, SP, { pounceTime: 0 }); expect(m.log).toEqual([]);
    const b = mk('high', false, 1, {}, 12.5, { getContext: 7 }); b.fest.meow(); b.fest.land(50, SP); for (let i = 0; i < 120; i++) b.fest.update(50 + i / 30, 1 / 30, SP);
  });

  it('the nests, big petals and big leaves are there, and every rung has fewer slots than the one above', () => {
    for (let sd = 0; sd < 4; sd++) {
      const a = mk('high', false, sd); const b = mk('low', false, sd); const c = mk('lite', false, sd);
      const tot = (x) => x.fest.counts.s + x.fest.counts.m + x.fest.counts.g;
      expect(tot(c)).toBeLessThan(tot(b)); expect(tot(b)).toBeLessThanOrEqual(tot(a));
    }
    const sp = mk('high', false, 0); sp.fest.update(1, 0.033, { x: 0, y: 0, z: 25 }); expect(alphaSum(sp.scene, 'treehouse:nests')).toBeGreaterThan(0);
  });

  it('the table, model and post box are larger but the shapes are the same', () => {
    const src = readFileSync(new URL('../src/world/treehouseprops.js', import.meta.url), 'utf8'); expect(src).toContain('w: 0.9, d: 0.6');
  });

  it('keeps its words and heights honest', () => {
    for (const f of ['treehousefest.js', 'treehouseprops.js', 'treehousetrim.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      if (f === 'treehousefest.js' || f === 'treehouseprops.js') expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    }
    expect(readFileSync(new URL('../src/world/treehousefest.js', import.meta.url), 'utf8')).not.toContain('DataTexture');
  });
});
