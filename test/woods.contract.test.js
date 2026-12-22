// The Woods contract: every beauty pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const woods = await import('../src/world/woods.js');
const RB = await import('../src/world/woodsrockbark.js');
const { segDist } = await import('../src/segdist.js');

const tris = (/** @type {THREE.Mesh} */ m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
const skins = (/** @type {THREE.Scene} */ scene) => scene.children.filter((o) => o.name === RB.RB.bark || o.name === RB.RB.stone);
const built = (/** @type {unknown} */ quality) => { const scene = new THREE.Scene(); const area = woods.build(scene, quality === undefined ? {} : { water: { quality } }); return { scene, area }; };
const total = (/** @type {THREE.Scene} */ scene) => skins(scene).reduce((n, m) => n + tris(/** @type {THREE.Mesh} */ (m)), 0);

describe('The Woods beauty pass: rock and bark (woodsrockbark.js)', () => {
  const full = built(undefined), low = built({ name: 'low' }), lite = built({ name: 'lite' }), bare = built({ bare: true });
  const spots = woods.woodsTreeSpots(), olds = woods.woodsOldOaks(spots), trees = spots.map((t, i) => ({ ...t, old: olds.has(i) }));

  it('is seeded: the same build gives the same skins, and nothing draws Math.random in the source', () => {
    const again = built(undefined);
    const pos = (/** @type {THREE.Scene} */ s) => skins(s).map((m) => Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array.slice(0, 300)));
    expect(JSON.stringify(pos(again.scene))).toBe(JSON.stringify(pos(full.scene)));
    expect(readSource('src/world/woodsrockbark.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });

  it('adds two merged meshes (bark, stone) out of the shadow pass, with no collider, perch or light', () => {
    const s = skins(full.scene);
    expect(s.map((m) => m.name).sort()).toEqual([RB.RB.bark, RB.RB.stone].sort());
    for (const m of s) { expect(m.castShadow).toBe(false); expect(m.userData.noCast).toBe(true); }
    expect(full.scene.children.some((o) => o instanceof THREE.Light && o.name.startsWith('woods-rb'))).toBe(false);
    const plain = new THREE.Scene(); const ref = woods.build(plain, { water: { quality: { name: 'lite' } } });
    expect(full.area.colliders).toEqual(ref.colliders);
    expect(full.area.perches).toEqual(ref.perches);
  });

  it('counts are capped: at most 2,500 triangles, one skin per chosen trunk, and the Great Oak is one of them', () => {
    expect(total(full.scene)).toBeLessThanOrEqual(2500);
    const picked = RB.chosenTrunks([...trees, { x: 9.6, z: 21.4, scale: 1.6, great: true }], woods.WOODS_PATHS);
    expect(picked.length).toBeLessThanOrEqual(RB.RB.trees);
    expect(picked.some((t) => t.great)).toBe(true);
  });

  it('keeps every skinned trunk off the paths and inside its own spot', () => {
    const picked = RB.chosenTrunks([...trees, { x: 9.6, z: 21.4, scale: 1.6, great: true }], woods.WOODS_PATHS);
    for (const t of picked) {
      const gap = Math.min(...woods.WOODS_PATHS.map((s) => segDist(t.x, t.z, s[0], s[1], s[2], s[3])));
      // the widest flare is 0.35 x 1.67 x scale from the trunk's middle, and the path is 3 m wide
      expect(gap).toBeGreaterThan(1.5 + 0.35 * 1.67 * t.scale);
    }
    const bark = /** @type {THREE.Mesh} */ (skins(full.scene).find((m) => m.name === RB.RB.bark));
    const p = bark.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const near = picked.some((t) => Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z) <= 0.35 * 1.67 * t.scale + 0.01);
      expect(near).toBe(true);
      expect(p.getY(i)).toBeGreaterThan(-0.2);
    }
  });

  it('LOW draws at most half, LITE and bare draw none, and the tiers read the quality the way the fireflies do', () => {
    expect(total(low.scene)).toBeGreaterThan(0);
    expect(total(low.scene)).toBeLessThanOrEqual(total(full.scene) * 0.5 + 400); // the one Lookout Rock stays on LOW (a landmark)
    expect(skins(lite.scene)).toHaveLength(0);
    expect(skins(bare.scene)).toHaveLength(0);
    expect(RB.rockBarkLevel({ rung: 7 })).toBe(0);
    expect(RB.rockBarkLevel({ rung: 3 })).toBe(0.5);
    expect(RB.rockBarkLevel(null)).toBe(1);
  });

  it('is still: nothing in the skins moves or is clocked, so reduced motion shows the same frame', () => {
    const src = readSource('src/world/woodsrockbark.js');
    expect(src).not.toMatch(/requestAnimationFrame|clock|\.update\s*=|onBeforeRender|reducedMotion/);
    for (const m of skins(full.scene)) expect(m.userData.update).toBeUndefined();
  });
});
