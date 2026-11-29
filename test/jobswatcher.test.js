import './helpers/jobtools.js';
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createWatcher } from '../src/jobs/watcher.js';
import { createWatcherLive } from '../src/jobs/watcherlive.js';

const mk = (o = {}) => createWatcher({ at: { x: 0, z: 0 }, yaws: [0, Math.PI / 2, Math.PI], seed: 7, ...o });
// run until the grace has passed with the cat standing still
const settle = (w, cat, n = 20) => { let s = false; for (let i = 0; i < n; i++) { w.tick(0.05); s = w.sees(cat); } return s; };

describe('watcher rhythm', () => {
  it('same seed gives the same rhythm, another seed differs', () => {
    const run = (seed) => { const w = mk({ seed }), out = []; for (let i = 0; i < 600; i++) { const s = w.tick(0.05); out.push(s.yaw.toFixed(3) + s.telling); } return out.join('|'); };
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
  });
  it('reset replays the same rhythm', () => {
    const w = mk(), a = []; for (let i = 0; i < 300; i++) a.push(w.tick(0.05).yaw);
    w.reset(); const b = []; for (let i = 0; i < 300; i++) b.push(w.tick(0.05).yaw);
    expect(b).toEqual(a);
  });
  it('telling holds for 0.8 s right before every turn begins', () => {
    const w = mk(); let tellRun = 0, turns = 0, prev = w.tick(0).yaw;
    for (let i = 0; i < 4000; i++) {
      const s = w.tick(0.01);
      if (s.telling) tellRun++;
      else if (tellRun) { // telling just ended: the yaw must be about to move, and the tell lasted ~0.8 s
        expect(tellRun * 0.01).toBeGreaterThan(0.75); expect(tellRun * 0.01).toBeLessThan(0.85);
        turns++; tellRun = 0;
      }
      if (s.telling) expect(Math.abs(s.yaw - prev)).toBeLessThan(1e-6); // never turns while telling
      prev = s.yaw;
    }
    expect(turns).toBeGreaterThan(3);
  });
  it('holds last between 3 and 5 s and the turn eases over about 0.6 s', () => {
    const w = mk(); const times = []; let last = 0, t = 0, moving = false, moveStart = 0, moves = [];
    let prev = w.tick(0).yaw;
    for (let i = 0; i < 6000; i++) {
      t += 0.01; const s = w.tick(0.01);
      const m = Math.abs(s.yaw - prev) > 1e-9;
      if (m && !moving) { moving = true; moveStart = t; times.push(t - last); }
      if (!m && moving) { moving = false; last = t; moves.push(t - moveStart); }
      prev = s.yaw;
    }
    for (const d of times.slice(1)) { expect(d).toBeGreaterThanOrEqual(2.95); expect(d).toBeLessThanOrEqual(5.05); }
    for (const d of moves) expect(d).toBeLessThan(0.7);
  });
});

describe('watcher sight', () => {
  it('a cat inside the cone and in view is seen, but only after the grace', () => {
    const w = mk({ yaws: [0] }); const cat = { x: 0, z: 5 };
    w.tick(0.1);
    expect(w.sees(cat)).toBe(false); // first frame in view
    w.tick(0.2); expect(w.sees(cat)).toBe(false); // 0.2 s in
    w.tick(0.1); expect(w.sees(cat)).toBe(true); // 0.3 s in
  });
  it('a one-frame clip never counts; leaving the cone resets the grace', () => {
    const w = mk({ yaws: [0] });
    w.tick(1); expect(w.sees({ x: 0, z: 5 })).toBe(false);
    w.tick(0.1); expect(w.sees({ x: 0, z: -5 })).toBe(false);
    w.tick(0.2); expect(w.sees({ x: 0, z: 5 })).toBe(false);
    w.tick(0.2); expect(w.sees({ x: 0, z: 5 })).toBe(false); // only 0.2 s since re-entry
    w.tick(0.1); expect(w.sees({ x: 0, z: 5 })).toBe(true);
  });
  it('stalking shrinks the depth to 4.2', () => {
    const w = mk({ yaws: [0] });
    expect(settle(w, { x: 0, z: 6, stalking: true })).toBe(false);
    expect(settle(w, { x: 0, z: 4, stalking: true })).toBe(true);
    expect(settle(w, { x: 0, z: 6, stalking: false })).toBe(true);
    expect(settle(w, { x: 0, z: 7.5, stalking: false })).toBe(false);
  });
  it('a cat up high is unseen', () => { expect(settle(mk({ yaws: [0] }), { x: 0, z: 3, high: true })).toBe(false); });
  it('a cat behind a hide is unseen; inside one too; beside it is seen', () => {
    const hides = [{ x: 0, z: 3, r: 0.8 }];
    expect(settle(mk({ yaws: [0], hides }), { x: 0, z: 5.5 })).toBe(false);
    expect(settle(mk({ yaws: [0], hides }), { x: 0.2, z: 3.1 })).toBe(false);
    expect(settle(mk({ yaws: [0], hides }), { x: 2, z: 5 })).toBe(true);
  });
  it('a cat outside the cone is unseen', () => {
    expect(settle(mk({ yaws: [0] }), { x: 5, z: 0 })).toBe(false);
    expect(settle(mk({ yaws: [0] }), { x: 0, z: -3 })).toBe(false);
    expect(settle(mk({ yaws: [0] }), { x: 2.5, z: 3.5 })).toBe(true); // 0.62 rad off axis, inside
    expect(settle(mk({ yaws: [0] }), { x: 3.5, z: 3.5 })).toBe(false); // 0.79 rad, outside
  });
});

describe('watcher across the +-pi seam', () => {
  it('yaws [3, -3] turn the short way and sees() is right on both sides', () => {
    const w = mk({ yaws: [3, -3], seed: 3 });
    let min = 9, max = -9, prev = w.tick(0).yaw;
    for (let i = 0; i < 1500; i++) {
      const y = w.tick(0.01).yaw; // the long way would sweep through 0
      min = Math.min(min, Math.abs(y)); max = Math.max(max, Math.abs(y));
      expect(Math.abs(Math.atan2(Math.sin(y - prev), Math.cos(y - prev)))).toBeLessThan(0.1);
      prev = y;
    }
    expect(min).toBeGreaterThan(2.9);
    const a = mk({ yaws: [3], seed: 1 }), b = mk({ yaws: [-3], seed: 1 });
    const behind = { x: 0, z: -5 }; // yaw ~ +-pi: straight behind +z
    expect(settle(a, behind)).toBe(true); expect(settle(b, behind)).toBe(true);
    expect(settle(a, { x: 0, z: 5 })).toBe(false);
  });
});

describe('watcherlive', () => {
  const stub = () => ({ group: new THREE.Group(), lookAt: vi.fn(), act: vi.fn() });
  const setup = (o = {}) => {
    const scene = new THREE.Scene(), watcher = mk({ yaws: [0] }), actor = stub(), cues = { play: vi.fn() };
    const live = createWatcherLive({ scene, watcher, actor, reduced: true, cues, ...o });
    return { scene, watcher, actor, cues, live };
  };
  it('draws a flat transparent fan that is noMerge, shadowless and polygon-offset', () => {
    const { scene, live } = setup();
    const m = live.cone;
    expect(scene.children).toContain(m);
    expect(m.material.transparent).toBe(true); expect(m.material.depthWrite).toBe(false);
    expect(m.material.polygonOffset).toBe(true);
    expect(m.castShadow).toBe(false); expect(m.receiveShadow).toBe(false);
    expect(m.userData.noMerge).toBe(true);
    expect(m.material.isMeshBasicMaterial).toBe(true);
  });
  it('fan opacity is 0.18 near and unhidden, 0 when hidden or far', () => {
    const { live } = setup({ watcher: mk({ yaws: [0], hides: [{ x: 0, z: 3, r: 0.8 }] }) });
    live.update(0.1, { x: 2, z: 5 }, {});
    expect(live.cone.material.opacity).toBeCloseTo(0.18, 5);
    live.update(0.1, { x: 0, z: 5.5 }, {});
    expect(live.cone.material.opacity).toBe(0);
    live.update(0.1, { x: 2, z: 5 }, { high: true });
    expect(live.cone.material.opacity).toBe(0);
    live.update(0.1, { x: 20, z: 20 }, {});
    expect(live.cone.material.opacity).toBe(0);
  });
  it('the fan scale matches the real reach, stalking or not', () => {
    const { live } = setup();
    live.update(0.1, { x: 2, z: 5 }, { stalking: true });
    expect(live.cone.scale.x).toBeCloseTo(0.6, 5); expect(live.cone.scale.z).toBeCloseTo(0.6, 5);
    live.update(0.1, { x: 2, z: 5 }, { stalking: false });
    expect(live.cone.scale.x).toBeCloseTo(1, 5);
    const e = setup({ reduced: false }).live;
    e.update(0.02, { x: 2, z: 5 }, { stalking: true });
    expect(e.cone.scale.x).toBeLessThan(1); expect(e.cone.scale.x).toBeGreaterThan(0.6);
  });
  it('spotted plays once per sighting and re-arms when seen goes false', () => {
    const { live, actor, cues } = setup();
    for (let i = 0; i < 10; i++) live.update(0.05, { x: 0, z: 4 }, {});
    live.spotted(); live.spotted();
    expect(cues.play).toHaveBeenCalledTimes(1); expect(actor.act).toHaveBeenCalledTimes(1);
    live.update(0.05, { x: 20, z: 20 }, {});
    live.spotted();
    expect(cues.play).toHaveBeenCalledTimes(2);
  });
  it('the fan lies on the ground under the watcher', () => {
    const { live } = setup({ groundY: () => 2 });
    expect(live.cone.position.y).toBeCloseTo(2.04, 5);
  });
  it('the fan grows at once and eases only the shrink', () => {
    const { live } = setup({ reduced: false });
    for (let i = 0; i < 100; i++) live.update(0.05, { x: 2, z: 5 }, { stalking: true });
    expect(live.cone.scale.x).toBeCloseTo(0.6, 2);
    live.update(0.01, { x: 2, z: 5 }, {});
    expect(live.cone.scale.x).toBeCloseTo(1, 5);
  });
  it('the body is driven to the cone yaw (faceTo gets the look target)', () => {
    const faceTo = vi.fn();
    const { live, watcher } = setup({ actor: { group: new THREE.Group(), lookAt: vi.fn(), faceTo } });
    live.update(0.05, { x: 20, z: 20 }, {});
    const p = faceTo.mock.calls.at(-1)[0];
    expect(Math.atan2(p.x - watcher.at.x, p.z - watcher.at.z)).toBeCloseTo(live.cone.rotation.y, 5);
  });
  it('eases the fan when not reduced', () => {
    const { live } = setup({ reduced: false });
    live.update(0.05, { x: 2, z: 5 }, {});
    expect(live.cone.material.opacity).toBeGreaterThan(0);
    expect(live.cone.material.opacity).toBeLessThan(0.18);
  });
  it('update reports seen after the grace and drives the actor head', () => {
    const { live, actor } = setup();
    let r; for (let i = 0; i < 10; i++) r = live.update(0.05, { x: 0, z: 4 }, {});
    expect(r.seen).toBe(true);
    const p = actor.lookAt.mock.calls.at(-1)[0];
    expect(p.z).toBeGreaterThan(0); // facing yaw 0 = +z
  });
  it('the chin lift raises the look target during the tell (a pose under reduced motion)', () => {
    const { live, actor } = setup({ watcher: mk({ yaws: [0, 1] }) });
    let maxY = 0, minY = 9;
    for (let i = 0; i < 400; i++) { live.update(0.02, { x: 30, z: 30 }, {}); const y = actor.lookAt.mock.calls.at(-1)[0].y; maxY = Math.max(maxY, y); minY = Math.min(minY, y); }
    expect(maxY).toBeGreaterThan(minY + 0.5);
  });
  it('spotted plays the reaction once and one cue; no act() is fine', () => {
    const { live, actor, cues, watcher } = setup();
    expect(live.spotted()).toBeUndefined();
    expect(actor.act).toHaveBeenCalledWith('shoo'); expect(cues.play).toHaveBeenCalledTimes(1);
    expect(cues.play).toHaveBeenCalledWith('call', { x: watcher.at.x, y: 0.04, z: watcher.at.z });
    const bare = { group: new THREE.Group(), lookAt() {} };
    const l2 = createWatcherLive({ scene: new THREE.Scene(), watcher: mk(), actor: bare, reduced: true });
    expect(() => l2.spotted()).not.toThrow();
  });
  it('dispose removes the fan and frees geometry and material', () => {
    const { scene, live } = setup();
    const g = vi.spyOn(live.cone.geometry, 'dispose'), m = vi.spyOn(live.cone.material, 'dispose');
    live.dispose();
    expect(scene.children).not.toContain(live.cone);
    expect(g).toHaveBeenCalled(); expect(m).toHaveBeenCalled();
  });
});
