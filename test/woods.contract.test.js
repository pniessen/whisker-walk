// The Woods contract: every beauty pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const woods = await import('../src/world/woods.js');
const RB = await import('../src/world/woodsrockbark.js');

const built = (/** @type {unknown} */ quality) => { const scene = new THREE.Scene(); const area = woods.build(scene, quality === undefined ? {} : { water: { quality } }); return { scene, area }; };
const tris = (/** @type {THREE.Scene} */ scene) => { let n = 0; scene.traverse((o) => { if (o instanceof THREE.Mesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const painted = (/** @type {THREE.Scene} */ scene) => { /** @type {THREE.Mesh[]} */ const out = []; scene.traverse((o) => { if (o instanceof THREE.Mesh && o.userData.barkPainted) out.push(o); }); return out; };
const meshes = (/** @type {THREE.Scene} */ scene) => { let n = 0; scene.traverse((o) => { if (o instanceof THREE.Mesh) n++; }); return n; };

describe('The Woods beauty pass: rock and bark, round two (woodsrockbark.js): bark painted into the oak trunks', () => {
  const full = built(undefined), low = built({ name: 'low' }), lite = built({ name: 'lite' }), bare = built({ bare: true });

  it('is seeded: the same build paints the same map, and nothing draws Math.random in the source', () => {
    const a = RB.barkPixels(), b = RB.barkPixels();
    expect(Buffer.from(a.d).equals(Buffer.from(b.d))).toBe(true);
    expect(readSource('src/world/woodsrockbark.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });

  it('paints every oak trunk and no birch, with no new mesh, triangle, collider, perch or light', () => {
    const trunks = painted(full.scene);
    expect(trunks.length).toBeGreaterThan(20);
    for (const t of trunks) {
      expect(t.geometry).toBeInstanceOf(THREE.CylinderGeometry);
      expect(/** @type {THREE.MeshStandardMaterial} */ (t.material).vertexColors).toBe(false); // a birch's own vertex-coloured bark is left alone
      expect(/** @type {THREE.MeshStandardMaterial} */ (t.material).map).toBeTruthy();
    }
    expect(RB.oakTrunks(full.scene.children)).toHaveLength(0); // none left unpainted
    expect(tris(full.scene)).toBe(tris(lite.scene));
    expect(meshes(full.scene)).toBe(meshes(lite.scene));
    expect(full.scene.children.some((o) => o instanceof THREE.Light && o.name.startsWith('woods-rb'))).toBe(false);
    expect(full.area.colliders).toEqual(lite.area.colliders);
    expect(full.area.perches).toEqual(lite.area.perches);
  });

  it('keeps the trunk as bright as before: the colour is lifted by the map\'s own mean light', () => {
    const { mean } = RB.barkPixels();
    expect(mean).toBeGreaterThan(0.2);
    expect(mean).toBeLessThan(1);
    const plain = lite.scene.children.find((o) => o.userData.canopy);
    const dressed = full.scene.children.find((o) => o.userData.canopy);
    const m0 = /** @type {THREE.MeshStandardMaterial} */ (/** @type {THREE.Mesh} */ (plain?.children[0]).material), m1 = /** @type {THREE.MeshStandardMaterial} */ (/** @type {THREE.Mesh} */ (dressed?.children[0]).material);
    const lum = (/** @type {THREE.Color} */ c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    expect(Math.abs(lum(m1.color) * mean / lum(m0.color) - 1)).toBeLessThan(0.02);
  });

  it('LOW paints too (it costs nothing), LITE and bare paint none, and the tiers read the quality the way the fireflies do', () => {
    expect(painted(low.scene).length).toBe(painted(full.scene).length);
    expect(painted(lite.scene)).toHaveLength(0);
    expect(painted(bare.scene)).toHaveLength(0);
    expect(RB.rockBarkLevel({ rung: 7 })).toBe(0);
    expect(RB.rockBarkLevel({ rung: 3 })).toBe(1);
    expect(RB.rockBarkLevel(null)).toBe(1);
  });

  it('paints the south strip\'s oaks (z 50 to 90) with the same map and lift, a birch never, and none on LITE, at the same triangle count', async () => {
    const south = await import('../src/world/woodssouth.js');
    const oaks = south.southTrees().filter((t) => t.kind !== 'birch');
    expect(oaks.length).toBeGreaterThan(5);
    expect(oaks.every((t) => t.z >= 50 && t.z <= 90)).toBe(true);
    built(undefined); // a full tier: the strip follows it
    const tr = (/** @type {any} */ t) => /** @type {THREE.Mesh} */ (south.buildSouthTree(t, {}).children[0]);
    const core = painted(full.scene)[0], mat = (/** @type {THREE.Mesh} */ m) => /** @type {THREE.MeshStandardMaterial} */ (m.material);
    const first = tr(oaks[0]), other = tr(oaks[1]);
    expect(mat(first).map).toBe(mat(core).map); // one shared map: no new texture, no new upload
    expect(mat(other).map).toBe(mat(first).map);
    expect(first.userData.barkPainted).toBe(core.userData.barkPainted);
    const tri = (/** @type {THREE.Mesh} */ m) => m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    const paintedTris = tri(first);
    built({ name: 'lite' }); // LITE: nothing painted
    const bare = tr(oaks[0]);
    expect(mat(bare).map).toBeFalsy();
    expect(tri(bare)).toBe(paintedTris);
    built(undefined); // leave the strip as a full tier finds it
  });

  it('is still: nothing moves or is clocked, so reduced motion shows the same frame', () => {
    const src = readSource('src/world/woodsrockbark.js');
    expect(src).not.toMatch(/requestAnimationFrame|clock|\.update\s*=|onBeforeRender|reducedMotion/);
    for (const t of painted(full.scene)) expect(t.userData.update).toBeUndefined();
  });
});
