// The playthings kit at work (src/world/lively/play.js): every kind builds, answers three presses differently, pays the 'play' award once, keeps still
// under reduced motion, and leaves the scene clean.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { withPlaythings, PLAY_REACH } from '../src/world/lively/play.js';
import { PLAY_KINDS, playColliders, playPerches } from '../src/world/lively/playshape.js';
import { lazyPlaythings } from '../src/world/lively/playlazy.js';

const mat = new THREE.MeshStandardMaterial();
const ids = PLAY_KINDS.map((kind, i) => ({ id: `t-${kind}`, kind, x: i * 30, z: 0, looks: kind === 'telescope' ? ['far'] : undefined }));

function make(/** @type {boolean} */ reducedMotion) {
  const scene = new THREE.Group();
  /** @type {string[]} */
  const awards = [];
  const log = { awardOnce: (/** @type {string} */ type, /** @type {string} */ key) => { awards.push(`${type}:${key}`); return 1; } };
  const plan = { id: 'test', playthings: ids, scenics: [{ id: 'far', x: 500, z: 0, label: 'the far hill' }] };
  const life = withPlaythings({ update() {}, dispose() {} }, plan, { scene, log, reducedMotion }, mat, []);
  return { scene, awards, life };
}

describe('the playthings kit at work', () => {
  it('builds every kind, shows its prompts in reach and none out of it, and pays the play award once each', () => {
    const { scene, awards, life } = make(false);
    expect(scene.children.length).toBe(PLAY_KINDS.length);
    for (const p of ids) {
      const near = { x: p.x + PLAY_REACH - 0.3, z: p.z };
      life.update?.(0.016, 0, near, null, {});
      /** @type {Set<string>} */
      const said = new Set();
      for (let i = 0; i < 3; i++) {
        if (p.kind === 'ball' && i > 0) { // a kicked ball has rolled: she goes after it, and it is reached where it lies
          const root = scene.getObjectByName(`lively:play:${p.id}`);
          const far = (root?.children ?? []).reduce((m, o) => (Math.hypot(o.position.x, o.position.z) > Math.hypot(m.x, m.z) ? o.position : m), new THREE.Vector3());
          near.x = p.x + far.x + 1; near.z = p.z + far.z;
        }
        const words = life.promptAt?.(near);
        expect(typeof words, p.kind).toBe('string');
        said.add(String(words));
        life.interact?.();
        for (let f = 0; f < 30; f++) life.update?.(0.05, f * 0.05, near, null, {});
      }
      expect(said.size, `${p.kind} says the same thing on every press`).toBeGreaterThan(1);
      expect(life.promptAt?.({ x: p.x + 15, z: p.z + 15 }) ?? null).toBe(null);
    }
    expect(awards.length).toBe(PLAY_KINDS.length);
    expect(new Set(awards).size).toBe(PLAY_KINDS.length);
    expect(awards.every((a) => a.startsWith('play:plaything-test-'))).toBe(true);
    life.dispose?.();
    expect(scene.children.length).toBe(0);
  });

  it('under reduced motion every press still answers and nothing throws', () => {
    const { awards, life } = make(true);
    for (const p of ids) {
      const near = { x: p.x + 1, z: p.z };
      life.update?.(0.016, 0, near, null, {});
      life.promptAt?.(near);
      life.interact?.();
      for (let f = 0; f < 20; f++) life.update?.(0.05, f * 0.05, near, null, {});
    }
    expect(awards.length).toBe(PLAY_KINDS.length);
    life.dispose?.();
  });

  it('a second cat nearby does not throw, and a plan with none leaves the life untouched', () => {
    const { life } = make(false);
    const p = ids.find((q) => q.kind === 'seesaw') ?? ids[0];
    life.second?.({ x: p.x + 1, z: p.z, speed: 0 }, {});
    life.update?.(0.016, 0, { x: p.x - 1, z: p.z }, null, {});
    life.promptAt?.({ x: p.x - 1, z: p.z });
    life.interact?.();
    life.dispose?.();
    const bare = { update() {}, dispose() {} };
    expect(withPlaythings(bare, { id: 'x' }, {}, mat, [])).toBe(bare);
  });

  it('joins a world\'s life when its lazy chunk arrives, its solids and seats join the walk\'s lists and leave them, and a walk that ends first builds nothing', async () => {
    const scene = new THREE.Group();
    const plan = { id: 'test', playthings: ids.slice(0, 3) };
    const life = lazyPlaythings({ update() {}, dispose() {} }, plan, { scene }, mat, []);
    expect(life.promptAt?.({ x: 0.5, z: 0 })).toBe(null);
    await life.ready;
    expect(scene.children.length).toBe(3);
    expect(typeof life.promptAt?.({ x: 0.5, z: 0 })).toBe('string');
    const own = { x: 99, z: 99, r: 1 };
    const areaData = { colliders: [own], perches: [] };
    const s = { areaData };
    const held = areaData.colliders;
    life.update?.(0.016, 1, { x: 0, z: 0 }, null, s);
    life.update?.(0.016, 1.1, { x: 0, z: 0 }, null, s);
    expect(areaData.colliders.length).toBe(1 + playColliders(plan.playthings).length);
    expect(areaData.perches.length).toBe(playPerches(plan.playthings).length);
    life.dispose?.();
    expect(scene.children.length).toBe(0);
    expect(areaData.colliders).toEqual([own]);
    expect(areaData.colliders).toBe(held);
    expect(areaData.perches).toEqual([]);
    const early = lazyPlaythings({ update() {}, dispose() {} }, plan, { scene }, mat, []);
    early.dispose?.();
    await early.ready;
    expect(scene.children.length).toBe(0);
  });
});
