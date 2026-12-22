import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { build } = await import('../src/world/neighborhood.js');
const { surfaceProps, tileMetres } = await import('../src/render/materials.js');
const { setTextureTier, getTextureTier } = await import('../src/render/textures.js');
const { createWind } = await import('../src/render/wind.js');

// Every mesh added straight to the scene root, by the width of its plane. The
// three surfaced ground-level strips are told apart by exactly that: the lawn
// is 120 across, a street is 5, a pavement is 1.2.
const planesOfWidth = (scene, w) => scene.children.filter(
  (o) => o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width === w,
);
const built = () => {
  const scene = new THREE.Scene();
  build(scene);
  return scene;
};

// ---------------------------------------------------------------------------
// v20 — the surface/wind pass, applied to the Cozy Neighborhood.
//
// These cases pin the two things a materials pass can get wrong while still
// looking like an art decision rather than a bug:
//
//   * TILE DENSITY. repeatFor() used to live in textures.js keyed on TEXTURE
//     names, so a preset name fell through to a plausible [1, 1] and rendered
//     a surface at several times its intended size, silently. Every repeat
//     below is therefore asserted as a NUMBER OF TILES against the surface's
//     own tile size — the one form of the assertion that bug could not pass.
//   * COLOUR COMPENSATION. A map multiplies the base colour, so grass (mean
//     0.955) and brick (0.948) land under the hex a human typed unless the
//     builder lifts them. The lawn is the largest single surface in the game
//     and it is the colour this area is named for.
// ---------------------------------------------------------------------------
describe('the Cozy Neighborhood — surfaces', () => {
  it('builds with no options at all, which is what every other world test does', () => {
    expect(() => build(new THREE.Scene())).not.toThrow();
    // `water` is accepted and deliberately unused (the area declares no
    // `waters`), so passing the full walk.js options object is also a no-op.
    expect(() => build(new THREE.Scene(), { water: { quality: 'high', reducedMotion: false } }))
      .not.toThrow();
  });

  it('lays the lawn in grass, compensated back onto its authored colour', () => {
    const g = planesOfWidth(built(), 120)[0];
    expect(g).toBeTruthy();
    expect(g.material.roughness).toBe(surfaceProps('grass').roughness);
    expect(g.material.metalness).toBe(0);
    expect(g.material.map?.name).toBe('surface:grass');
    // NEIGHBORHOOD_LAWN (0x6aa456 since polish-sheen) lifted by 1/0.955 —
    // builder.ground does this itself so the hex in neighborhood.js stays the
    // one a human picked. If this ever equals 0x6aa456 the compensation has
    // been dropped and the lawn is 4.5% dark.
    expect(g.material.color).toEqual(new THREE.Color(0x6fac5a));
  });

  it('derives the lawn repeat from the plane’s real size', () => {
    const map = planesOfWidth(built(), 120)[0].material.map;
    expect([map.repeat.x, map.repeat.y]).toEqual([40, 40]); // 120m / grass's 3.0m tile
  });

  it('names its shared tiles so endWalk’s teardown leaves them alone', () => {
    // render/textures.js memoises tiles for the app's lifetime while endWalk
    // traverses the scene disposing every material's `.map`; walk.js tells the
    // two apart by this prefix. If it changes, the tiles start being freed and
    // re-uploaded once per walk, and this is the case that says so.
    expect(planesOfWidth(built(), 120)[0].material.map.name.startsWith('surface:')).toBe(true);
  });

  it('grits both streets rather than paving them', () => {
    const roads = planesOfWidth(built(), 5);
    expect(roads).toHaveLength(2);
    for (const r of roads) {
      expect(r.material.map?.name).toBe('surface:gravel'); // road aggregate
      expect(r.material.roughness).toBe(surfaceProps('gravel').roughness);
      // 5m x 100m over gravel's 1.4m tile. These numbers CHANGED when the
      // streets moved off 'sand' (0.8m tile, [6, 125]) — a deliberate
      // consequence of a coarser tile, not a fit to whatever came out:
      // 5/1.4 = 3.57 -> 4 across, 100/1.4 = 71.4 -> 71 along.
      expect([r.material.map.repeat.x, r.material.map.repeat.y]).toEqual([4, 71]);
      // Derived, not typed — the same assertion in the form that the old
      // repeatFor namespace bug could not have passed.
      expect(r.material.map.repeat.x).toBe(Math.round(5 / tileMetres('gravel')));
      expect(r.material.map.repeat.y).toBe(Math.round(100 / tileMetres('gravel')));
    }
  });

  it('paves all four sidewalks in DRY setts, four slabs kerb to kerb', () => {
    const walks = planesOfWidth(built(), 1.2);
    expect(walks).toHaveLength(4);
    for (const w of walks) {
      expect(w.material.map?.name).toBe('surface:cobble');
      // 'cobble' and 'wetStone' share one tile and differ ONLY in roughness.
      // 0.8 is a dry pavement; 0.42 would be the Docks' rained-on quay, which
      // is the wrong weather for an area whose sky is 0x9fd4e8.
      expect(w.material.roughness).toBe(surfaceProps('cobble').roughness);
      expect(w.material.roughness).not.toBe(surfaceProps('wetStone').roughness);
      // exactly one 1.2m tile across a 1.2m walk => four 30cm slabs
      expect([w.material.map.repeat.x, w.material.map.repeat.y]).toEqual([1, 83]);
    }
  });

  it('builds no tiles at all on the low tier, keeping the light response', () => {
    const before = getTextureTier();
    try {
      setTextureTier('low');
      const scene = built();
      for (const m of [...planesOfWidth(scene, 120), ...planesOfWidth(scene, 5), ...planesOfWidth(scene, 1.2)]) {
        expect(m.material.map).toBeNull();   // zero texture bytes on a phone
      }
      // two floats are free, so the surfaces still differ from each other
      expect(planesOfWidth(scene, 1.2)[0].material.roughness).toBe(surfaceProps('cobble').roughness);
    } finally {
      setTextureTier(before);
    }
  });

  it('builds three brick houses and five painted ones', () => {
    const scene = built();
    // A house is the only Group here whose first child is a 5 x 3 x 4 box.
    const bodies = scene.children
      .filter((o) => o.isGroup)
      .map((g) => g.children[0])
      .filter((c) => c?.isMesh && c.geometry?.type === 'BoxGeometry'
        && c.geometry.parameters.width === 5 && c.geometry.parameters.height === 3);
    expect(bodies).toHaveLength(8);
    const bricks = bodies.filter((c) => c.material.map?.name === 'surface:brick');
    const painted = bodies.filter((c) => c.material.map?.name === 'surface:siding');
    expect(bricks).toHaveLength(3);
    expect(painted).toHaveLength(5);
    // The three brick bodies (two buff, one warm red), lifted by 1/0.948 — brick's mean. The five paint
    // colours are left exactly as authored, because siding's 0.988 is noise.
    expect(bricks.map((c) => c.material.color.getHex()).sort())
      .toEqual([0xf5e4ba, 0xffeccb, 0xc2755d].sort());
    expect(painted.map((c) => c.material.color.getHex()).sort())
      .toEqual([0xd6c2ea, 0xbfe0cc, 0xf4cfb8, 0xd9e8bc, 0xcfc8f0].sort());
  });
});

// ---------------------------------------------------------------------------
// Wind. The Docks pilot registered nothing (it has neither a tree nor a
// fence), so this is the first area that actually exercises the rig, and the
// count below is the one number that says the plumbing reached every loop.
// ---------------------------------------------------------------------------
// v1.2: the hemisphere fill's ground term (game/walk.js) — the down-facing
// half of every object in the area picks this colour up. It is the LAWN's hex,
// because the neighbourhood is grass wall to wall, and it is asserted as a
// literal rather than read off the ground mesh on purpose: ground() lifts grass
// by 1/0.955 to compensate for its map, so the mesh's material colour is
// deliberately NOT the number a human typed, and the bounce should track what
// was typed.
describe('the Cozy Neighborhood — the hemisphere fill’s bounce', () => {
  it('returns the lawn’s own colour as its ground bounce', () => {
    expect(build(new THREE.Scene()).groundBounce).toBe(0x6aa456); // NEIGHBORHOOD_LAWN (polish-sheen)
  });
});

describe('the Cozy Neighborhood — wind', () => {
  const counting = () => {
    const registered = [];
    return { registered, add: (obj, opts) => registered.push({ obj, opts }) };
  };

  it('registers every tree, bush and flower patch — and nothing else', () => {
    const wind = counting();
    build(new THREE.Scene(), { wind });
    // 12 trees (8 street + 4 scatter) + 10 bushes (4 + 6) + 12 flower patches
    // (8 beside the houses + 4 flowerbeds) = 34. The five fence runs are
    // deliberately still: four of them carry a perch at y 0.85.
    expect(wind.registered).toHaveLength(34);
  });

  it('registers nothing when it is handed no wind — a bare build is unchanged', () => {
    // Nothing to assert but the absence of a throw: this is the path every
    // other world test and every headless consumer takes.
    expect(() => build(new THREE.Scene())).not.toThrow();
  });

  it('sways by rotation only, so no collider or perch this area declared moves', () => {
    const wind = createWind();
    const scene = new THREE.Scene();
    const area = build(scene, { wind });
    const before = scene.children.map((o) => [o.position.x, o.position.z]);
    wind.update(4.2);
    expect(scene.children.map((o) => [o.position.x, o.position.z])).toEqual(before);
    // and something is actually moving, or the check above proves nothing
    expect(scene.children.some((o) => o.rotation.x !== 0 || o.rotation.z !== 0)).toBe(true);
    // the two records that read a tree's position: its collider and its fork
    expect(area.colliders.some((c) => c.x === -6 && c.z === -40)).toBe(true);
    expect(area.perches.some((p) => p.x === -6 && p.z === -40 && p.kind === 'tree')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// NBH-3: worn pavements and the wet sheen on the puddles (world/neighborhoodwet.js)
// ---------------------------------------------------------------------------
describe('the Cozy Neighborhood — worn pavements and puddle sheen (NBH-3)', () => {
  const strips = (scene) => planesOfWidth(scene, 1.2).filter((m) => m.geometry.parameters.height === 100);
  const rainy = (raining = true) => ({ condition: 'rain', isRaining: () => raining });
  const walkIn = (weather, extra = {}) => {
    const scene = new THREE.Scene();
    const area = build(scene);
    const life = area.life({ scene, weather, ...extra });
    return { scene, area, life, sheen: scene.getObjectByName('puddleSheen') };
  };
  const ringOf = (sheen) => {
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
    sheen.material.onBeforeCompile(sh);
    return sh.uniforms.uT;
  };

  it('wears the four pavement strips in the shader, the same way on every build, and only them', async () => {
    const wornUniforms = () => strips(built()).map((m) => JSON.stringify(m.userData.wearUniforms));
    const a = wornUniforms();
    expect(a).toHaveLength(4);
    expect(wornUniforms()).toEqual(a);
    const ms = strips(built());
    // each strip has its own material (one shared program), with the wear spots of its doors and its two crossings
    expect(new Set(ms.map((m) => m.material)).size).toBe(4);
    for (const m of ms) {
      const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>' };
      m.material.onBeforeCompile(sh);
      expect(sh.fragmentShader).toContain('wWorn');
      expect(sh.fragmentShader).toContain('wCrk');
      const spots = sh.uniforms.uWearAt.value.filter((v) => Math.abs(v) < 1e3);
      expect(spots.length).toBeGreaterThanOrEqual(4);
      expect(spots).toContain(4.4);
      expect(spots).toContain(-4.4);
    }
    // the z1 strip's doors stand at z -30, -15, 15, 30
    const z1 = ms.find((m) => m.userData.wearUniforms.uSide.value === 1 && m.userData.wearUniforms.uAxis.value === 0);
    for (const z of [-30, -15, 15, 30]) expect(z1.userData.wearUniforms.uWearAt.value).toContain(z);
    const { path } = await import('../src/world/builder.js');
    // a street is untouched
    const street = planesOfWidth(built(), 5)[0].geometry.attributes.color.array;
    const fresh = path(0, -50, 0, 50, 5, { surface: 'gravel' }).geometry.attributes.color.array;
    expect([...street]).toEqual([...fresh]);
  });

  it('adds nothing solid on a clear walk: no mesh, no collider, no path row', () => {
    const scene = new THREE.Scene();
    const area = build(scene);
    const meshes = scene.children.length;
    const colliders = JSON.stringify(area.colliders);
    area.life({ scene, weather: { condition: 'clear', isRaining: () => false } });
    // the chimney smoke is the one thing a clear walk adds, and it is not solid
    expect(scene.children.filter((o) => o.name !== 'neighborhoodSmoke').length).toBe(meshes);
    expect(JSON.stringify(area.colliders)).toBe(colliders);
  });

  it('builds the sheen only on a rainy walk: one noCast mesh above its disc, and the puddle is still no water rig', () => {
    expect(walkIn({ condition: 'clear', isRaining: () => false }).sheen).toBeUndefined();
    expect(walkIn(undefined).sheen).toBeUndefined();
    const { scene, area, sheen } = walkIn(rainy());
    expect(scene.children.filter((o) => o.name === 'puddleSheen')).toHaveLength(1);
    expect(sheen.userData.noCast).toBe(true);
    expect(sheen.castShadow).toBe(false);
    expect(sheen.material.blending).toBe(THREE.NormalBlending);
    expect(sheen.material.depthWrite).toBe(false);
    const discs = scene.children.filter((o) => o.userData.puddle);
    expect(discs).toHaveLength(area.puddles.length);
    for (const d of discs) {
      expect(d.geometry.type).toBe('CircleGeometry');
      expect(d.geometry.parameters.segments).toBe(12);
    }
    // every sheen vertex sits above the disc, by a hair that is still more than the depth buffer can lose
    const pos = sheen.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(pos.getY(i)).toBeGreaterThan(discs[0].position.y + 0.004);
    expect(sheen.renderOrder).toBeGreaterThan(discs[0].renderOrder);
    expect(sheen.renderOrder).toBeLessThan(0);
    // faces up
    const idx = sheen.geometry.index.array;
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, idx[k]));
    expect(b.clone().sub(a).cross(c.clone().sub(a)).y).toBeGreaterThan(0);
  });

  it('darkens the pavements while it rains and dries them after, and gives the puddle a damp ring wider than itself', () => {
    const state = { raining: true };
    const { scene, area, life, sheen } = walkIn({ condition: 'rain', isRaining: () => state.raining });
    const wetOf = () => strips(scene).map((m) => m.userData.wearUniforms.uWet.value);
    expect(wetOf()).toEqual([0, 0, 0, 0]);
    for (let i = 0; i < 60; i++) life.update(0.1);
    for (const w of wetOf()) expect(w).toBeGreaterThan(0.8);
    state.raining = false;
    for (let i = 0; i < 4000; i++) life.update(0.1);
    expect(wetOf()).toEqual([0, 0, 0, 0]);
    // the sheen fan reaches past the disc's rim
    const pos = sheen.geometry.attributes.position;
    const p = area.puddles[0];
    let far = 0;
    for (let i = 0; i < pos.count; i++) far = Math.max(far, Math.hypot(pos.getX(i) - p.x, pos.getZ(i) - p.z));
    expect(far).toBeGreaterThan(p.r * 1.5);
    life.dispose();
    expect(wetOf()).toEqual([0, 0, 0, 0]);
  });

  it('is dry as today in dry weather, wetter in the rain, and dry again later', async () => {
    const { sheenLevel } = await import('../src/world/neighborhoodwet.js');
    expect(sheenLevel(0)).toBe(0);
    expect(sheenLevel(1)).toBeGreaterThan(sheenLevel(0.3));
    const state = { raining: true };
    const { sheen, life } = walkIn({ condition: 'rain', isRaining: () => state.raining });
    expect(sheen.visible).toBe(false);
    for (let i = 0; i < 60; i++) life.update(0.1);
    expect(sheen.visible).toBe(true);
    const wet = sheen.userData.wet;
    expect(wet).toBeGreaterThan(0.8);
    state.raining = false;
    for (let i = 0; i < 20; i++) life.update(0.1);
    expect(sheen.userData.wet).toBeLessThan(wet);
    for (let i = 0; i < 4000; i++) life.update(0.1);
    expect(sheen.userData.wet).toBe(0);
    expect(sheen.visible).toBe(false);
  });

  it('moves its ring only while it rains, and holds it still under reduced motion', () => {
    const state = { raining: true };
    const moving = walkIn({ condition: 'rain', isRaining: () => state.raining });
    const t0 = ringOf(moving.sheen).value;
    moving.life.update(0.5);
    const t1 = ringOf(moving.sheen).value;
    expect(t1).not.toBe(t0);
    state.raining = false;
    moving.life.update(0.5);
    expect(ringOf(moving.sheen).value).toBe(t1);
    const still = walkIn(rainy(), { reducedMotion: true });
    const s0 = ringOf(still.sheen).value;
    still.life.update(0.5);
    still.life.update(0.5);
    expect(ringOf(still.sheen).value).toBe(s0);
  });

  it('goes with the walk and draws no random number', () => {
    const real = Math.random;
    const scene = new THREE.Scene();
    const area = build(scene);
    Math.random = () => { throw new Error('Math.random'); };
    try {
      const life = area.life({ scene, weather: rainy() });
      expect(scene.getObjectByName('puddleSheen')).toBeDefined();
      life.dispose();
      expect(scene.getObjectByName('puddleSheen')).toBeUndefined();
    } finally {
      Math.random = real;
    }
  });
});

// ---------------------------------------------------------------------------
// Chimney smoke over the street houses (world/neighborhoodsmoke.js)
// ---------------------------------------------------------------------------
describe('the Cozy Neighborhood — chimney smoke', () => {
  const walk = (opts = {}) => {
    const scene = new THREE.Scene();
    const area = build(scene);
    const before = scene.children.length;
    const life = area.life({ scene, ...opts });
    return { scene, area, life, before, smoke: scene.getObjectByName('neighborhoodSmoke') };
  };
  const matrices = (m) => Array.from(m.instanceMatrix.array);

  it('puffs over the six chimneys, deterministically, above the roofs, one draw, no light', () => {
    const a = walk();
    const b = walk();
    expect(a.smoke.count).toBe(24);
    expect(matrices(a.smoke)).toEqual(matrices(b.smoke));
    expect(a.scene.children.length).toBe(a.before + 1);
    expect(a.smoke.castShadow).toBe(false);
    expect(a.smoke.userData.noCast).toBe(true);
    expect(a.smoke.isLight).toBeUndefined();
    const e = a.smoke.instanceMatrix.array;
    for (let i = 0; i < a.smoke.count; i++) {
      expect(Math.abs(e[i * 16 + 12])).toBeLessThan(16);
      expect(Math.abs(e[i * 16 + 14])).toBeLessThan(33);
      expect(e[i * 16 + 13]).toBeGreaterThanOrEqual(4.9);
    }
  });

  it('moves with the walk, and a dusk walk draws it too', () => {
    const { life, smoke } = walk({ dusk: true });
    expect(smoke).toBeDefined();
    const start = matrices(smoke);
    life.update(1.5);
    expect(matrices(smoke)).not.toEqual(start);
  });

  it('draws half on the low tier and none on lite or bare', () => {
    expect(walk({ tier: { name: 'low' } }).smoke.count).toBe(12);
    expect(walk({ tier: { name: 'lite' } }).smoke).toBeUndefined();
    expect(walk({ tier: { shadows: false } }).smoke).toBeUndefined();
  });

  it('freezes in the same frame under reduced motion', () => {
    const a = walk({ reducedMotion: true });
    const first = matrices(a.smoke);
    a.life.update(2);
    a.life.update(5);
    expect(matrices(a.smoke)).toEqual(first);
    expect(matrices(walk({ reducedMotion: true }).smoke)).toEqual(first);
  });

  it('adds no collider, and takes itself away on dispose', () => {
    const scene = new THREE.Scene();
    const area = build(scene);
    const colliders = JSON.stringify(area.colliders);
    const life = area.life({ scene });
    expect(JSON.stringify(area.colliders)).toBe(colliders);
    life.dispose();
    expect(scene.getObjectByName('neighborhoodSmoke')).toBeUndefined();
  });
});
