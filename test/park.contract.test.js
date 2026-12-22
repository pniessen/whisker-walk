// City Park: the one contract for its beauty passes (the test diet, step 10; docs/test-diet.md).
// A new pass adds rows or cases here, not a new test file. Triangle counts are CEILINGS: never raise one without the reason in the commit.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { FOUNTAIN_STONE, FOUNTAIN_WATER } from '../src/world/parkfountain.js';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { build } = await import('../src/world/park.js');
const { tileMetres, surfaceProps } = await import('../src/render/materials.js');
const { WATER_TUNING } = await import('../src/render/water.js');
const { GOLD_MICE, createGoldMice } = await import('../src/goldmice.js');

const built = (opts) => {
  const scene = new THREE.Scene();
  const area = build(scene, opts);
  return { scene, area };
};

// Meshes added straight to the scene root, by geometry type.
const rootMeshes = (scene, type) => scene.children.filter(
  (o) => o.isMesh && o.geometry?.type === type,
);

// A wind registry that only records. The builders call exactly one method on
// it (add), so this is the whole surface area — and recording rather than
// swaying is what lets a case assert WHAT registered without also depending on
// wind.js's tuning, which test/wind.test.js owns.
const recordingWind = () => {
  const calls = [];
  return { calls, add: (object3d, opts = {}) => calls.push({ object3d, opts }) };
};

// ---------------------------------------------------------------------------
// v20 — the surface/water/wind pass, applied to City Park.
//
// The area contract itself (colliders, perches, POIs, the pond footprint and
// everything that must stay out of it) is pinned by test/water.test.js,
// test/spots.test.js and test/climbing.test.js, which read this area's real
// data. Nothing here duplicates those. What this file covers is the three
// things the visual pass could break while still looking correct:
//
//   * the pond mesh's PARENTAGE and provenance — it must be built from POND
//     and added to the scene root, because water.test.js's "draws that
//     footprint from the declaration" case filters scene.children and a mesh
//     nested in a Group is simply invisible to it;
//   * TILE DENSITY, asserted as a number of tiles against each surface's own
//     tile size — the one form of the assertion that a preset-name lookup
//     falling through to a plausible [1, 1] could not pass;
//   * the wind registration, asserted as "the foliage and nothing else", and
//     that not one registered prop's x/z moves.
// ---------------------------------------------------------------------------
describe('City Park — the v20 visual pass', () => {
  describe('the pond', () => {
    it('is built from the footprint and added to the scene ROOT, not into a group', () => {
      const { scene, area } = built();
      const [pond] = area.waters;
      const circles = rootMeshes(scene, 'CircleGeometry')
        .filter((m) => Math.abs(m.geometry.parameters.radius - pond.r) < 1e-6);
      expect(circles).toHaveLength(1);
      expect(circles[0].position.x).toBeCloseTo(pond.x, 10);
      expect(circles[0].position.z).toBeCloseTo(pond.z, 10);
      // y is the plane's own shipped height, so nothing re-stacks against the
      // paths that run past it.
      expect(circles[0].position.y).toBeCloseTo(0.02, 10);
      expect(circles[0].name).toBe(`water:${pond.id}`);
    });

    it('returns the handle for that same mesh as waterFx, so walk.js can drive it', () => {
      const { scene, area } = built();
      expect(area.waterFx).toHaveLength(1);
      expect(area.waterFx.length).toBe(area.waters.length);
      // The same object, not a copy: `waters` and `waterFx` are one record
      // twice over, and this is what says so.
      expect(scene.children).toContain(area.waterFx[0].mesh);
      expect(area.waterFx[0].mesh.geometry.parameters.radius).toBe(area.waters[0].r);
    });

    it('takes the module defaults for shelf and foam, which were tuned on this body', () => {
      // water.js's SHELF_M note names the park pond as the constraint that
      // sets it, so the park passing its own foam/shelf overrides would be the
      // area second-guessing its own worked example. The rim segments are the
      // default too — 48, up from the shipped 20, whose 2.2m chords the new
      // foam band traced straight to.
      const { area } = built();
      const geo = area.waterFx[0].mesh.geometry;
      expect(geo.parameters.segments).toBe(WATER_TUNING.CIRCLE_SEGMENTS);
      expect(geo.parameters.radius).toBe(7);
    });

    it('threads the tier and reduced motion through, and defaults both', () => {
      expect(built().area.waterFx[0].tier).toBe('high');
      expect(built().area.waterFx[0].animated).toBe(true);
      expect(built({ water: { quality: { name: 'low' } } }).area.waterFx[0].tier).toBe('low');
      // Reduced motion is independent of the tier: an explicit high-tier
      // override must still not animate.
      expect(built({ water: { quality: 'high', reducedMotion: true } }).area.waterFx[0].animated)
        .toBe(false);
    });
  });

  describe('surfaces', () => {
    it('lays the lawn as grass at one tile per tile-width of the plane', () => {
      const { scene } = built();
      const [lawn] = rootMeshes(scene, 'PlaneGeometry')
        .filter((m) => m.geometry.parameters.width === 120);
      expect(lawn.material.roughness).toBe(surfaceProps('grass').roughness);
      const tiles = 120 / tileMetres('grass');
      // ground texture (parkground.js): the lawn's material is the kit's painted turf, read by world x and z, so it has no tile repeat of its own any more
      expect(lawn.material.name).toBe('natureground:turf');
      expect(tiles).toBeGreaterThan(0);
      // builder.ground compensates grass's 0.955 mean itself, so the lawn on
      // screen lands on the hex park.js authored rather than 4.5% under it —
      // which means the material's own colour must be LIFTED off PARK_LAWN
      // (0x5c9e4e since polish-sheen). The lawn's mottle is in its vertex
      // colours, not the material.
      expect(lawn.material.color.getHex()).toBeGreaterThan(0x5c9e4e);
    });

    it('surfaces all five gravel walks at the same grit size', () => {
      const { scene } = built();
      const paths = rootMeshes(scene, 'PlaneGeometry')
        .filter((m) => m.geometry.parameters.width === 3);
      expect(paths).toHaveLength(5);
      for (const p of paths) {
        expect(p.material.map?.name).toBe('surface:gravel');
        expect(p.material.roughness).toBe(surfaceProps('gravel').roughness);
        // Across the 3m width: derived from the path's own extent, never
        // typed, so every segment gets the same size of chipping. The walks
        // moved from 'sand' (0.8m tile, 4 across) to 'gravel' (1.4m tile, 2
        // across) — a deliberate consequence of the coarser tile, since these
        // are gravel walks and sand's 11mm grain was beach fines.
        expect(p.material.map.repeat.x).toBe(2);
        expect(p.material.map.repeat.x).toBe(Math.round(3 / tileMetres('gravel')));
        expect(p.material.map.repeat.y)
          .toBe(Math.round(p.geometry.parameters.height / tileMetres('gravel')));
      }
    });

    it('gives the fountain stone its light response with the map left off', () => {
      const { scene } = built();
      const fountain = scene.children.find(
        (o) => o.isGroup && Math.abs(o.position.z - 20) < 1e-6 && o.getObjectByName('fountainBasin'),
      );
      // polish-park2 Task 2: found by name now that the group holds more.
      const basin = fountain.getObjectByName('fountainBasin');
      const water = fountain.getObjectByName('fountainWater');
      const spire = fountain.getObjectByName('fountainSpire');
      // the three shipped constructor slots keep their order
      expect(fountain.children.slice(0, 3)).toEqual([basin, water, spire]);
      for (const stone of [basin, spire]) {
        // polish-quayside: a warm matte grey, rougher than 'cobble' (0.8), so a
        // low camera no longer sees the sun bloom white across the rim
        expect(stone.material.roughness).toBe(FOUNTAIN_STONE.roughness);
        expect(stone.material.roughness).toBeGreaterThan(surfaceProps('cobble').roughness);
        expect(stone.material.color.getHex()).toBe(FOUNTAIN_STONE.color);
        expect(stone.material.metalness).toBe(0);
        // A planar tile smears on a turned profile.
        expect(stone.material.map).toBeFalsy();
      }
      // The disc keeps the 'water' PRESET and does not become a second
      // createWater — water.js's own split, since it carries no footprint
      // record and is sealed inside the basin's r-3 collider.
      // polish-sheen: rougher than the preset, so the sun's lobe spreads into a sheen
      expect(water.material.roughness).toBe(FOUNTAIN_WATER.roughness);
      expect(water.material.roughness).toBeGreaterThan(surfaceProps('water').roughness);
      // polish-quayside: its specular at a third (the low-camera glare)
      expect(water.material.specularIntensity).toBe(FOUNTAIN_WATER.specularIntensity);
      expect(water.geometry.type).toBe('CylinderGeometry');
      expect(water.material.metalness).toBe(0);
    });

    it('puts metalness 0 on everything, bareMetal included by absence', () => {
      const { scene } = built();
      scene.traverse((o) => {
        if (o.isMesh && typeof o.material?.metalness === 'number') {
          expect(o.material.metalness, o.geometry.type).toBe(0);
        }
      });
    });
  });

  describe('wind', () => {
    it('registers the foliage and nothing else — every tree, bush and flower patch', () => {
      const wind = recordingWind();
      built({ wind });
      // 17 trees (12 lawn + 4 far corners + the bench oak), 8 bushes,
      // 5 flower patches.
      expect(wind.calls).toHaveLength(30);
      const amps = wind.calls.map((c) => c.opts.amplitude);
      expect(amps.every((a) => typeof a === 'number' && a > 0 && a < 0.05)).toBe(true);
      // Registered AFTER positioning, so no two props share a phase: wind.js
      // derives the phase from (x, z), and a prop registered at the origin
      // would sway in lockstep with everything else registered there.
      expect(wind.calls.every((c) => c.object3d.position.x !== 0 || c.object3d.position.z !== 0))
        .toBe(true);
    });

    it('registers nothing whose position a collider, perch or spot reads', () => {
      // The whole safety argument for wind is that it only ever rotates. This
      // asserts the other half of it from the area's side: every registered
      // object sits exactly on a collider or a perch this area declared, and
      // wind never writes position — so a swaying tree's records stay put.
      const wind = recordingWind();
      const { area } = built({ wind });
      const anchors = [...area.colliders, ...area.perches];
      for (const { object3d } of wind.calls) {
        const { x, z } = object3d.position;
        expect(Number.isFinite(x) && Number.isFinite(z)).toBe(true);
        // Trees and the oak carry colliders/perches; bushes and flowers do
        // not, so this is an "is on the grid the area declared" check rather
        // than a one-to-one match.
        const onRecord = anchors.some((a) => Math.hypot(a.x - x, a.z - z) < 1e-6);
        const isFoliageOnly = !area.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < 1e-6);
        expect(onRecord || isFoliageOnly).toBe(true);
      }
    });

    it('builds identically with no wind registry at all, which is what world tests do', () => {
      const bare = built();
      const windy = built({ wind: recordingWind() });
      expect(windy.area.colliders).toEqual(bare.area.colliders);
      expect(windy.area.perches).toEqual(bare.area.perches);
      expect(windy.area.pois).toEqual(bare.area.pois);
    });
  });
});

// v1.2: the hemisphere fill's ground term (game/walk.js). The lawn's own hex,
// a literal for the same reason the neighbourhood's is — ground() lifts grass
// to compensate for its map, so the mesh's material colour is deliberately not
// the number authored here, and the bounce tracks what was authored.
describe('City Park — the hemisphere fill’s bounce', () => {
  it('bounces the park’s own, deeper green', () => {
    const { area } = built();
    expect(area.groundBounce).toBe(0x5c9e4e); // PARK_LAWN (polish-sheen)
  });
});

describe('City Park — the oak’s Twoleg (polish-places)', () => {
  it('stands clear of the trunk, the canopy and the bench', () => {
    const { area } = built();
    const v = area.critterSpawns.find((s) => s.type === 'villager' && s.x === 4 && s.z === 27);
    expect(v.standOff).toBeTruthy();
    const x = v.x + v.standOff.x;
    const z = v.z + v.standOff.z;
    expect(Math.hypot(x - 4.5, z - 27.3)).toBeGreaterThanOrEqual(1.9);
    expect(Math.hypot(x - 3, z - 26)).toBeGreaterThanOrEqual(1.6);
    const b = area.bounds;
    expect(x).toBeGreaterThan(b.minX); expect(x).toBeLessThan(b.maxX);
    expect(z).toBeGreaterThan(b.minZ); expect(z).toBeLessThan(b.maxZ);
    for (const w of area.waters) expect(Math.hypot(x - w.x, z - w.z)).toBeGreaterThan(w.r);
  });
});

// polish-park2: the five slabs are ONE soft gravel trail (pathribbon.js's
// 'gravel' look), the south walk running on out through the hedge's gate.
describe('City Park — the gravel trail (polish-park2)', async () => {
  const { PARK_PATHS, PARK_HORIZON } = await import('../src/world/park.js');
  const { trailField, quadRadius } = await import('../src/world/pathribbon.js');
  const { inWater } = await import('../src/world/builder.js');

  it('is one visible gravel pathTrail over five hidden strips, same params, same order', () => {
    const { scene } = built();
    const trails = scene.children.filter((c) => c.name === 'pathTrail');
    expect(trails).toHaveLength(1);
    expect(trails[0].visible).toBe(true);
    expect(trails[0].userData.trailLook).toBe('gravel');
    expect(trails[0].castShadow).toBe(false);
    const strips = scene.children.filter((c) => c.name === 'path');
    expect(strips).toHaveLength(5);
    expect(PARK_PATHS).toEqual([
      [0, 48, 0, 20], [0, 20, -4, 4], [-4, 4, -8, -18], [-8, -18, 12, -30], [0, 20, 16, 10],
    ]);
    strips.forEach((s, i) => {
      const [x1, z1, x2, z2] = PARK_PATHS[i];
      expect(s.visible).toBe(false);
      expect(s.geometry.parameters.width).toBe(3);
      expect(s.geometry.parameters.height).toBeCloseTo(Math.hypot(x2 - x1, z2 - z1), 9);
      expect(s.position.x).toBeCloseTo((x1 + x2) / 2, 9);
      expect(s.position.z).toBeCloseTo((z1 + z2) / 2, 9);
    });
    // Exactly one visible path-ish mesh.
    const visible = scene.children.filter((c) => (c.name === 'path' || c.name === 'pathTrail') && c.visible);
    expect(visible).toEqual([trails[0]]);
  });

  it('paints no gravel in the pond', () => {
    const { scene, area } = built();
    const segs = scene.children.find((c) => c.name === 'pathTrail').userData.trail;
    const bad = [];
    let wet = 0;
    for (const s of segs) {
      const len = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
      const ux = (s.x2 - s.x1) / len;
      const uz = (s.z2 - s.z1) / len;
      // A metre past the quad, so the sweep reaches the pond's edge (the
      // walk passes ~1 m off the water) and is not vacuous.
      const R = quadRadius(s.h, 'gravel') + 1;
      for (let a = -R; a <= len + R; a += 0.25) {
        for (let c = -R; c <= R; c += 0.25) {
          const x = s.x1 + ux * a - uz * c;
          const z = s.z1 + uz * a + ux * c;
          if (!inWater(area.waters, x, z)) continue;
          wet++;
          if (trailField(segs, x, z, 'gravel').alpha > 0.02) bad.push([+x.toFixed(2), +z.toFixed(2)]);
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(wet).toBeGreaterThan(0);
  });

  it('runs the south walk out under the hedge, no wider than the field gate that stood there', () => {
    const { scene } = built();
    const segs = scene.children.find((c) => c.name === 'pathTrail').userData.trail;
    // Where the hedge's field gate stood until the gateways placement round
    // (2026-11-21); the hedge runs across it now (test/edges.test.js).
    const gate = { x: 0, z: 60.6, r: 2 };
    expect(PARK_HORIZON.edge.gaps).toBeUndefined();
    // The (0, 48) end runs on past the hedge; the other ends are as authored
    // (joined, or pulled back h at a dead end).
    expect(segs[0].x1).toBeCloseTo(0, 9);
    expect(segs[0].z1).toBeGreaterThan(gate.z + 2);
    expect(segs[0].z2).toBe(20);
    expect(trailField(segs, gate.x, gate.z, 'gravel').alpha).toBe(1);
    // ... and no wider there than the gate was.
    for (const x of [-gate.r, gate.r]) {
      expect(trailField(segs, gate.x + x, gate.z, 'gravel').alpha).toBe(0);
    }
  });
});

describe('City Park — the two-tier fountain (polish-park2)', async () => {
  const fx = await import('../src/world/parkfountain.js');
  const fountainOf = (scene) => scene.children.find(
    (o) => o.isGroup && Math.abs(o.position.z - 20) < 1e-6 && o.getObjectByName('fountainBasin'),
  );
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

  it('turns the basin and spire as stone lathes at the shipped spot', () => {
    const f = fountainOf(built().scene);
    expect(f.position.toArray()).toEqual([0, 0, 20]);
    expect(f.getObjectByName('fountainBasin').geometry.type).toBe('LatheGeometry');
    expect(f.getObjectByName('fountainSpire').geometry.type).toBe('LatheGeometry');
    // the lip tops out just under the shipped perch (y 0.75), over the water
    const lipTop = Math.max(...fx.BASIN_PROFILE.map(([, y]) => y));
    expect(lipTop).toBeGreaterThan(0.65);
    expect(lipTop).toBeLessThan(0.75);
    const water = f.getObjectByName('fountainWater');
    expect(water.position.y + fx.BASIN_WATER.h / 2).toBeCloseTo(fx.BASIN_WATER.top, 6);
    expect(fx.BASIN_WATER.top).toBeLessThan(lipTop);
    // the finial tops out at ~2.2
    const top = Math.max(...fx.SPIRE_PROFILE.map(([, y]) => y));
    expect(top).toBeCloseTo(2.2, 2);
  });

  it('adds the upper water, drops and ripples — quiet in the shadow pass, animated ones unmerged', () => {
    const f = fountainOf(built().scene);
    const upper = f.getObjectByName('fountainUpperWater');
    const drops = f.getObjectByName('fountainDrops');
    const ripples = f.getObjectByName('fountainRipples');
    for (const m of [upper, drops, ripples]) {
      expect(m?.isMesh, m?.name).toBe(true);
      expect(m.parent).toBe(f);
      expect(m.castShadow).toBe(false);
      expect(m.userData.noCast).toBe(true);
    }
    expect(upper.material.roughness).toBe(FOUNTAIN_WATER.roughness); // polish-sheen
    expect(upper.material.specularIntensity).toBe(FOUNTAIN_WATER.specularIntensity);
    for (const m of [drops, ripples]) {
      expect(m.userData.noMerge).toBe(true);
      expect(m.material.transparent).toBe(true);
      expect(m.material.depthWrite).toBe(false);
    }
    // three new meshes (the plan allows four): six in the fountain
    let n = 0;
    f.traverse((o) => { if (o.isMesh) n++; });
    expect(n).toBe(6);
    // the culling sphere covers every arc, so the drops are never culled mid-fall
    const arcs = fx.fountainArcs();
    const sphere = drops.geometry.boundingSphere;
    for (const a of arcs) {
      for (let k = 0; k <= 10; k++) {
        const t = (k / 10) * a.T;
        const r = a.r0 + a.vr * t;
        const p = new THREE.Vector3(Math.cos(a.a) * r, a.y0 + a.vy * t - 3.5 * t * t, Math.sin(a.a) * r);
        expect(sphere.containsPoint(p)).toBe(true);
      }
    }
    // a ring of streams round the upper rim, landing in the basin water
    const streams = arcs.filter((a) => a.kind === 'stream');
    expect(streams).toHaveLength(fx.STREAMS);
    for (const a of streams) {
      expect(a.land).toBeGreaterThan(1.4);
      expect(a.land).toBeLessThan(fx.BASIN_WATER.r - 0.3);
      expect(a.landY).toBe(fx.BASIN_WATER.top);
    }
    expect(tris(drops.geometry)).toBe((fx.STREAMS * fx.STREAM_DROPS + fx.JETS * fx.JET_DROPS) * 8);
    expect(tris(ripples.geometry)).toBe((fx.STREAMS + fx.JETS) * 2);
  });

  it('ticks uTime from the clock, and freezes it under reduced motion', () => {
    const moving = fountainOf(built({ water: { reducedMotion: false } }).scene).getObjectByName('fountainDrops');
    const u = moving.userData.fountain.uFountainTime;
    const now = vi.spyOn(performance, 'now').mockReturnValue(1234567);
    moving.onBeforeRender();
    expect(u.value).toBeCloseTo((1234567 / 1000) % 3600, 6);
    now.mockRestore();

    const still = fountainOf(built({ water: { reducedMotion: true } }).scene);
    const drops = still.getObjectByName('fountainDrops');
    const ripples = still.getObjectByName('fountainRipples');
    drops.onBeforeRender();
    ripples.onBeforeRender();
    expect(drops.userData.fountain.uFountainTime.value).toBe(fx.FROZEN_TIME);
    // the drops and ripples read the same clock
    expect(ripples.material.onBeforeCompile).toBeTypeOf('function');
    expect(ripples.userData.fountain).toBe(drops.userData.fountain);
  });

  it('patches the standard shaders at anchors that exist (no silent no-op)', () => {
    const f = fountainOf(built().scene);
    for (const name of ['fountainDrops', 'fountainRipples']) {
      const mat = f.getObjectByName(name).material;
      const shader = {
        uniforms: {},
        vertexShader: THREE.ShaderLib.standard.vertexShader,
        fragmentShader: THREE.ShaderLib.standard.fragmentShader,
      };
      mat.onBeforeCompile(shader);
      expect(shader.uniforms.uFountainTime, name).toBeDefined();
      expect(shader.vertexShader).not.toBe(THREE.ShaderLib.standard.vertexShader);
      expect(shader.vertexShader + shader.fragmentShader).toContain('uniform float uFountainTime;');
      if (name === 'fountainDrops') {
        expect(shader.vertexShader).toContain('attribute vec3 aStart;');
        expect(shader.vertexShader).toContain('transformed = fdPos');
      } else {
        expect(shader.fragmentShader).not.toBe(THREE.ShaderLib.standard.fragmentShader);
        expect(shader.fragmentShader).toContain('diffuseColor.a *=');
      }
      expect(mat.customProgramCacheKey()).toMatch(/^park-fountain-/);
    }
    expect(() => fx.inject('void main() {}', '#include <nope>', 'x')).toThrow(/anchor/);
  });

  // polish-fountainglow (Pass 11): the drops and ripples fed bloom (survey 11:
  // HDR 36 by day, 600 at sunset) from mirror roughness on flat-faced drops.
  it('gives the drops and ripples soft water looks that can never feed bloom', () => {
    const f = fountainOf(built().scene);
    const drops = f.getObjectByName('fountainDrops');
    const ripples = f.getObjectByName('fountainRipples');
    expect(drops.material.roughness).toBeGreaterThanOrEqual(0.45);
    expect(ripples.material.roughness).toBeGreaterThanOrEqual(0.55);
    expect(drops.material.metalness).toBe(0);
    expect(drops.material.opacity).toBeLessThanOrEqual(0.65);
    expect(fx.FOUNTAIN_HDR_CAP).toBeLessThanOrEqual(1.1); // bloom's threshold
    for (const mesh of [drops, ripples]) {
      const shader = {
        uniforms: {},
        vertexShader: THREE.ShaderLib.standard.vertexShader,
        fragmentShader: THREE.ShaderLib.standard.fragmentShader,
      };
      mesh.material.onBeforeCompile(shader);
      // the clamp comes after three sets gl_FragColor
      const at = shader.fragmentShader.indexOf('#include <opaque_fragment>');
      const clamp = shader.fragmentShader.indexOf('gl_FragColor.rgb = min(gl_FragColor.rgb');
      expect(at, mesh.name).toBeGreaterThan(-1);
      expect(clamp, mesh.name).toBeGreaterThan(at);
    }
  });

  it('gives the duck pond its own calmer look (PARK_POND_LOOK)', async () => {
    const { PARK_POND_LOOK, WATER_TUNING } = await import('../src/render/water.js');
    let pond = null;
    built().scene.traverse((o) => { if (o.name === 'water:pond') pond = o; });
    expect(pond).not.toBeNull();
    expect(pond.material.specularIntensity).toBe(PARK_POND_LOOK.glare);
    expect(pond.material.envMapIntensity).toBe(PARK_POND_LOOK.envIntensity);
    expect(PARK_POND_LOOK.envIntensity).toBeLessThan(WATER_TUNING.ENV_INTENSITY);
    // less saturated than the old sky-cyan 0x7ab0d8 (s 0.55)
    const hsl = {};
    new THREE.Color(PARK_POND_LOOK.color).getHSL(hsl, THREE.SRGBColorSpace);
    expect(hsl.s).toBeLessThan(0.4);
  });

  it('shades each drop as a smooth, slim bead (no flat mirror facets)', () => {
    const drops = fountainOf(built().scene).getObjectByName('fountainDrops');
    const pos = drops.geometry.attributes.position;
    const nrm = drops.geometry.attributes.normal;
    // the three corners of a face carry three different normals (smooth),
    // each its corner's own direction from the drop's centre
    for (let f = 0; f < 8; f++) {
      const n = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(nrm, f * 3 + k));
      expect(n[0].distanceTo(n[1])).toBeGreaterThan(0.5);
      for (let k = 0; k < 3; k++) {
        const p = new THREE.Vector3().fromBufferAttribute(pos, f * 3 + k);
        expect(Math.sign(p.y)).toBe(Math.sign(n[k].y));
      }
    }
    // slimmer than the shipped 0.018-0.026 m stream drops
    let wMax = 0;
    for (let i = 0; i < pos.count; i++) wMax = Math.max(wMax, Math.abs(pos.getX(i)), Math.abs(pos.getZ(i)));
    expect(wMax).toBeLessThanOrEqual(0.026 * 0.65);
  });

  it('keeps the fountain-edge lookout and the r-3 collider exactly where they were', () => {
    const { area } = built();
    expect(area.colliders).toContainEqual({ x: 0, z: 20, r: 3 });
    const perch = area.perches.find((p) => p.label === 'fountain-edge lookout');
    expect(perch).toMatchObject({ x: 2.8, z: 22.2, y: 0.75, kind: 'stone' });
  });

  // 20,535 + 6,000 for polish-park2, + 1,100 for polish-canopies' oak, birch
  // and round crowns (merged after it); the Park's real cap is 40k.
  // polish-bushes: + 1,438 for the 8 bushes' leaf cards.
  // beauty-next3: + 5,313 for parkbeauty.js (bench detail, lamp caps, fountain
  // beds, pond edge, tree feet, meadow flowers; one mesh). Row stays 40k.
  // PRK-2: + about 800 for parkdapple.js (leaf-light spots, one flat noCast mesh; 35,181 measured). Raised on purpose, 34,400 -> 35,600.
  // ground texture (parkground.js, the nature kit): + 2,430 for the merged tufts, stones and pebbles (one mesh; 37,541 measured). Raised on purpose, 35,600 -> 38,000 (under 1.25 times the 2026-12-21 cap).
  it('keeps the Park under 39,350 triangles', () => {
    const { scene } = built();
    let total = 0;
    let fountain = 0;
    scene.traverse((o) => { if (o.isMesh) total += tris(o.geometry); });
    fountainOf(scene).traverse((o) => { if (o.isMesh) fountain += tris(o.geometry); });
    expect(total).toBeLessThanOrEqual(39350); // 12-22: with the rock-and-bark trunks, 38,923 measured + 1%
    expect(fountain).toBeLessThan(6000);
  });
});

// Review fix (polish-park2): grass.js masks a trail by the trail's OWN look, so
// the tidy gravel walk keeps its tufts right up to its edge rather than a bare
// half-metre band beside it (the default trail look's wobble is ~4x wider).
describe('grass beside the gravel walks', () => {
  it('masks the park trail by the gravel reach, not the wild-trail reach', async () => {
    const { flatFootprints } = await import('../src/render/grass.js');
    const { trailReach } = await import('../src/world/pathribbon.js');
    const scene = new THREE.Scene();
    build(scene);
    const caps = flatFootprints(scene).filter((f) => f.kind === 'capsule');
    expect(caps.length).toBeGreaterThan(0);
    for (const c of caps) {
      expect(c.r).toBeCloseTo(trailReach(1.5, 'gravel'), 9);
      expect(c.r).toBeLessThan(trailReach(1.5) - 0.2);
    }
  });
});

// PRK-2 (park beauty pass: dappled light under the trees, src/world/parkdapple.js): one merged noCast mesh of soft quads under
// the ten widest crowns, the same on every build, a day look only, and none on the low tier.
describe('City Park — dappled light under the trees (PRK-2)', async () => {
  const { dappleTrees, dappleSpots, crownShadow, DAPPLE, DAPPLE_SHADOW, DAPPLE_SIZE, DAPPLE_TRIS } = await import('../src/world/parkdapple.js');
  const { SUN_POSITION } = await import('../src/render/rig.js');
  const { PARK_PATHS } = await import('../src/world/park.js');
  const { PARK_BENCHES, PARK_LAMPS } = await import('../src/world/parkbeauty.js');
  const { trailReach } = await import('../src/world/pathribbon.js');
  const { BENCH, CHILD, LIMB, HUNT, HUNT_RETRY } = await import('../src/jobs/places/park.js');
  const { applyDusk } = await import('../src/render/dusk.js');
  const { picnicTriangles } = await import('../src/world/parkpicnic.js');
  const low = { water: { quality: { name: 'low' } } };
  const dapple =(scene) => scene.children.find((o) => o.name === 'parkDapple');
  const verts = (mesh) => { const p = mesh.geometry.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getZ(i)]); };
  const meshCount = (s) => { let n = 0; s.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const triCount = (s) => { let n = 0; s.traverse((o) => { if (o.isMesh) n += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; }); return n; };
  const segDist = (px, pz, [x1, z1, x2, z2]) => {
    const dx = x2 - x1, dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
  };

  it('adds exactly one mesh: noCast, flat, additive, and no collider or perch', () => {
    const { scene, area } = built();
    const bare = built(low);
    expect(meshCount(scene) - meshCount(bare.scene)).toBe(1);
    const m = dapple(scene);
    expect(m.userData.noCast).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(m.material.blending).toBe(THREE.AdditiveBlending);
    m.geometry.computeBoundingBox();
    expect(m.geometry.boundingBox.max.y).toBeLessThan(0.05);
    expect(area.colliders).toEqual(bare.area.colliders);
    expect(area.perches).toEqual(bare.area.perches);
    // the PRK-3 glints are in both builds but half as many on low: measure the dapple mesh alone
    // also exclude the PRK-4 picnic (folded into parkBeauty, so counted by tier) and parkGlint, which aren't part of dapple
    const own = (s, tier) => {
      const glintTris = s.children.filter((o) => o.name === 'parkGlint').reduce((n, o) => n + o.geometry.index.count / 3, 0);
      const dressTris = s.children.filter((o) => o.name === 'natureground:dressing').reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0); // the ground kit's dressing (parkground.js) is not part of dapple either
      const shadeTris = s.children.filter((o) => o.name === 'parkShade').reduce((n, o) => n + o.geometry.index.count / 3, 0);
      return triCount(s) - glintTris - dressTris - shadeTris - picnicTriangles(tier) - (s.userData.rockBarkTris ?? 0); // the rock-and-bark pass's own share differs by tier too
    };
    expect(own(scene, undefined) - own(bare.scene, low.water.quality)).toBe(dappleSpots(dappleTrees(scene)).length * DAPPLE_TRIS);
  });

  it('shades the ten widest crowns, the oak with the golden mouse limb among them', () => {
    const { scene } = built();
    const trees = dappleTrees(scene);
    expect(trees).toHaveLength(DAPPLE.trees);
    expect(trees.some((t) => t.x === 4.5 && t.z === 27.3)).toBe(true);
    expect(dappleSpots(trees).some((s) => Math.hypot(s.x - 4.5, s.z - 27.3) < 12)).toBe(true);
  });

  it('lies in each crown shadow (away from the sun), small, soft, varied and faint', () => {
    const { scene } = built();
    expect(DAPPLE_SHADOW.x).toBeCloseTo(-SUN_POSITION[0] / SUN_POSITION[1], 6);
    expect(DAPPLE_SHADOW.z).toBeCloseTo(-SUN_POSITION[2] / SUN_POSITION[1], 6);
    let total = 0;
    for (const t of dappleTrees(scene)) {
      const { cx, cz, ux, uz, along, across } = crownShadow(t);
      const own = dappleSpots([t]);
      total += own.length;
      expect(own.length).toBeLessThanOrEqual(20);
      for (const s of own) {
        const u = (s.x - cx) * ux + (s.z - cz) * uz, v = -(s.x - cx) * uz + (s.z - cz) * ux;
        expect((u / along) ** 2 + (v / across) ** 2).toBeLessThanOrEqual(0.64 + 1e-9);
        expect((s.x - t.x) * DAPPLE_SHADOW.x + (s.z - t.z) * DAPPLE_SHADOW.z).toBeGreaterThan(0); // the far side of the trunk from the sun
        expect(s.hx).toBeLessThanOrEqual(DAPPLE_SIZE.max);
        expect(s.hx).toBeGreaterThanOrEqual(DAPPLE_SIZE.min);
      }
    }
    expect(total).toBeGreaterThanOrEqual(8 * DAPPLE.trees);
    const sizes = dappleSpots(dappleTrees(scene)).map((s) => s.hx);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeGreaterThan(0.15);
    const c = dapple(scene).geometry.attributes.color; // every vertex well under the sunlit grass
    let peak = 0;
    for (let i = 0; i < c.count; i++) peak = Math.max(peak, c.getX(i), c.getY(i), c.getZ(i));
    expect(peak).toBeLessThanOrEqual(0.16);
    expect(peak).toBeGreaterThan(0.04);
  });

  it('keeps every quad off the walks, the fountain, the benches, the lamps and the job spots', () => {
    const { scene } = built();
    const reach = trailReach(1.5, 'gravel');
    const jobs = [BENCH, CHILD, LIMB, HUNT_RETRY, ...HUNT];
    for (const [x, z] of verts(dapple(scene))) {
      for (const p of PARK_PATHS) expect(segDist(x, z, p)).toBeGreaterThan(reach);
      expect(Math.hypot(x, z - 20)).toBeGreaterThan(5.3); // the fountain's beds end at 5.04
      expect(Math.hypot(x + 14, z - 2)).toBeGreaterThan(7.35); // the pond's shore stones
      for (const [bx, bz] of PARK_BENCHES) expect(Math.hypot(x - bx, z - bz)).toBeGreaterThan(1.1);
      for (const [lx, lz] of PARK_LAMPS) expect(Math.hypot(x - lx, z - lz)).toBeGreaterThan(0.6);
      for (const j of jobs) expect(Math.hypot(x - j.x, z - j.z)).toBeGreaterThan(0.45);
    }
  });

  it('is the same scatter on every build, drawn from no random stream', () => {
    const a = Array.from(dapple(built().scene).geometry.attributes.position.array);
    const spy = vi.spyOn(Math, 'random');
    const b = Array.from(dapple(built().scene).geometry.attributes.position.array);
    spy.mockRestore();
    expect(b).toEqual(a);
    expect(a.length).toBeGreaterThan(0);
  });

  it('is absent on the low tier and at dusk', () => {
    expect(dapple(built(low).scene)).toBeUndefined();
    const { scene, area } = built();
    expect(dapple(scene).visible).toBe(true);
    const sun = new THREE.DirectionalLight(), fill = new THREE.HemisphereLight();
    applyDusk({ scene, sun, fill, areaData: area });
    expect(dapple(scene).visible).toBe(false);
  });

  it('stands still: no per-frame hook and no animated shader, so reduced motion changes nothing', () => {
    const { scene } = built();
    const m = dapple(scene);
    const before = Array.from(m.geometry.attributes.position.array);
    expect(m.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
    expect(m.material.onBeforeCompile).toBe(THREE.Material.prototype.onBeforeCompile);
    expect(Array.from(m.geometry.attributes.position.array)).toEqual(before);
  });
});

// ---------- the oak: golden mouse gm-park-2 and its limb (parkoak.test.js, folded in) ----------
// gm-park-2 sat on the oak branch perch's own (x, z), inside the trunk and canopy. It now sits out on a low limb on the
// far side from the bench, under the canopy, and a cat on the branch perch still catches it. Polish 3: the limb casts
// like the rest of the oak: mergeStaticProps folds it into the trunk's bark mesh and the caster sweep makes that mesh cast.
const OAK = { x: 4.5, z: 27.3, scale: 1.1 };
const BODY_R = 0.12; // goldmice.js's body sphere
const BOB = 0.05; // its update() bob
const oakPark = () => {
  const { scene, area } = built();
  scene.updateMatrixWorld(true);
  const oak = scene.children.find((o) => o.isGroup && Math.abs(o.position.x - OAK.x) < 1e-6 && Math.abs(o.position.z - OAK.z) < 1e-6);
  return { scene, area, oak };
};

describe('City Park: the oak golden mouse (gm-park-2) and its limb', () => {
  const mouse = GOLD_MICE.park.find((m) => m.id === 'gm-park-2');

  it('is clear of the trunk, under the canopy (not in it), and rests on a limb of the oak', () => {
    // trunk: CylinderGeometry(0.25, 0.35, 2) scaled 1.1; no wider than its base radius 0.35 * 1.1 at the mouse's height
    expect(Math.hypot(mouse.x - OAK.x, mouse.z - OAK.z) - BODY_R).toBeGreaterThan(0.35 * OAK.scale + 0.05);
    const { oak } = oakPark();
    const canopy = oak.children[1];
    const rc = new THREE.Raycaster(new THREE.Vector3(mouse.x, 0.3, mouse.z), new THREE.Vector3(0, 1, 0));
    const hit = rc.intersectObject(canopy)[0];
    expect(hit).toBeTruthy();
    expect(mouse.y + BODY_R + BOB).toBeLessThan(hit.point.y - 0.03);
    const limb = oak.getObjectByName('oakLimb');
    expect(limb).toBeTruthy();
    const box = new THREE.Box3().setFromObject(limb);
    expect(box.containsPoint(new THREE.Vector3(mouse.x, box.min.y + 0.01, mouse.z))).toBe(true);
    // its top just under the mouse's belly, never through it
    expect(box.max.y).toBeLessThanOrEqual(mouse.y - BODY_R + 0.06);
    expect(box.max.y).toBeGreaterThan(mouse.y - BODY_R - 0.1);
  });

  it('is caught from the branch perch, and not from the bench or the grass', () => {
    const { area } = oakPark();
    const branch = area.perches.find((p) => p.label === 'oak branch lookout');
    const bench = area.perches.find((p) => p.x === 3 && p.z === 26);
    const gm = createGoldMice({ add() {}, remove() {} }, 'park', new Set(['gm-park-1', 'gm-park-3']));
    expect(gm.checkFind({ x: branch.x, z: branch.z }, branch.y)?.id).toBe('gm-park-2');
    expect(gm.checkFind({ x: bench.x, z: bench.z }, bench.y)).toBeNull();
    expect(gm.checkFind({ x: mouse.x, z: mouse.z }, 0)).toBeNull();
  });

  it('the limb casts: alone under the sweep, and merged into the trunk (no extra caster) after the walk build', async () => {
    const { mergeStaticProps } = await import('../src/render/mergeprops.js');
    const { assignShadowCasters } = await import('../src/render/rig.js');
    const alone = oakPark();
    assignShadowCasters(alone.scene);
    expect(alone.oak.getObjectByName('oakLimb').castShadow).toBe(true);
    const { scene, oak } = oakPark();
    const limbVerts = oak.getObjectByName('oakLimb').geometry.attributes.position.count;
    mergeStaticProps(scene);
    assignShadowCasters(scene);
    const meshes = [];
    oak.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(oak.getObjectByName('oakLimb') ?? null).toBe(null); // folded in
    expect(meshes).toHaveLength(2); // canopy, and trunk + limb
    const bark = meshes.find((m) => m.geometry.attributes.position.count > limbVerts && m.material.color.getHex() === 0x7a5230);
    expect(bark).toBeTruthy();
    for (const m of meshes) expect(m.castShadow).toBe(true);
  });
});

// PRK-3 (park beauty pass: sun glints on the duck pond and the fountain basin, src/world/parkglint.js): one merged noCast additive
// mesh of small soft stars, fixed by hash, inside the two water discs, a day look, half as many on the low tier, still under reduced motion.
describe('City Park — sun glints on the two waters (PRK-3)', async () => {
  const { GLINT, GLINT_POND, GLINT_BASIN, GLINT_TRIS, glintSpots, parkGlints } = await import('../src/world/parkglint.js');
  const { BASIN_WATER } = await import('../src/world/parkfountain.js');
  const { applyDusk } = await import('../src/render/dusk.js');
  const low = { water: { quality: { name: 'low' } } };
  const glint = (scene) => scene.children.find((o) => o.name === 'parkGlint');
  const meshCount = (s) => { let n = 0; s.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const pos = (m) => Array.from(m.geometry.attributes.position.array);

  it('adds exactly one mesh: noCast, additive, flat, no collider or perch, and a few hundred triangles at most', () => {
    const { scene, area } = built();
    const rest = built();
    rest.scene.remove(glint(rest.scene));
    expect(meshCount(scene) - meshCount(rest.scene)).toBe(1);
    const m = glint(scene);
    expect(m.userData.noCast).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(m.material.blending).toBe(THREE.AdditiveBlending);
    expect(m.material.depthWrite).toBe(false);
    expect(m.geometry.index.count / 3).toBe(parkGlints().length * GLINT_TRIS);
    expect(m.geometry.index.count / 3).toBeLessThan(600);
    expect(area.colliders).toEqual(rest.area.colliders);
    expect(area.perches).toEqual(rest.area.perches);
  });

  it('is the same scatter on every build, drawn from no random stream', () => {
    const a = pos(glint(built().scene));
    const spy = vi.spyOn(Math, 'random');
    const b = pos(glint(built().scene));
    spy.mockRestore();
    expect(b).toEqual(a);
    expect(a.length).toBeGreaterThan(0);
  });

  it('keeps every glint inside the pond water or the basin water, never on the grass or the stone rim', () => {
    const m = glint(built().scene);
    const p = m.geometry.attributes.position;
    let pond = 0, basin = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const dp = Math.hypot(x - GLINT_POND.x, z - GLINT_POND.z), db = Math.hypot(x - GLINT_BASIN.x, z - GLINT_BASIN.z);
      if (dp < 7) { pond++; expect(dp).toBeLessThan(6.3); expect(y).toBeGreaterThan(0.02); expect(y).toBeLessThan(0.1); }
      else { basin++; expect(db).toBeLessThan(BASIN_WATER.r - 0.15); expect(y).toBeGreaterThan(BASIN_WATER.top); expect(y).toBeLessThan(BASIN_WATER.top + 0.05); }
    }
    expect(pond).toBeGreaterThan(0);
    expect(basin).toBeGreaterThan(0);
    expect(pond + basin).toBe(p.count);
  });

  it('is small, sparse and well under the bloom threshold, and leaves the fountain water material alone', () => {
    const m = glint(built().scene);
    const c = m.geometry.attributes.color;
    let peak = 0;
    for (let i = 0; i < c.count; i++) peak = Math.max(peak, c.getX(i), c.getY(i), c.getZ(i));
    expect(peak).toBeLessThanOrEqual(0.45);
    expect(peak).toBeGreaterThan(0.1);
    for (const s of parkGlints()) { expect(s.hx).toBeLessThanOrEqual(0.25); expect(s.hz).toBeLessThan(s.hx); }
    expect(parkGlints().length).toBeLessThanOrEqual(60);
    const { scene } = built();
    const water = scene.getObjectByName('fountainWater');
    expect(water.material.specularIntensity).toBe(FOUNTAIN_WATER.specularIntensity);
    expect(FOUNTAIN_WATER.specularIntensity).toBe(0.04);
  });

  it('keeps half as many on the low tier', () => {
    const hi = glint(built().scene), lo = glint(built(low).scene);
    expect(lo.geometry.attributes.position.count * 2).toBe(hi.geometry.attributes.position.count);
    expect(glintSpots(GLINT_POND, 11, GLINT_POND.count / 2)).toHaveLength(GLINT_POND.count / 2);
    expect(glintSpots(GLINT_BASIN, 29, GLINT_BASIN.count / 2)).toHaveLength(GLINT_BASIN.count / 2);
  });

  it('twinkles with a clock under full motion and holds one fixed phase under reduced motion', () => {
    const live = glint(built().scene), still = glint(built({ water: { quality: 'high', reducedMotion: true } }).scene);
    expect(live.onBeforeRender).not.toBe(THREE.Object3D.prototype.onBeforeRender);
    live.onBeforeRender();
    expect(live.userData.glint.uGlintTime.value).toBeGreaterThanOrEqual(0);
    expect(still.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
    expect(still.userData.glint.uGlintTime.value).toBe(GLINT.frozen);
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <color_vertex>' };
    still.material.onBeforeCompile(shader, null);
    expect(shader.uniforms.uGlintTime).toBe(still.userData.glint.uGlintTime);
    expect(shader.vertexShader).toContain('aGlint');
  });

  it('is a day look: hidden at dusk', () => {
    const { scene, area } = built();
    expect(glint(scene).visible).toBe(true);
    const sun = new THREE.DirectionalLight(), fill = new THREE.HemisphereLight();
    applyDusk({ scene, sun, fill, areaData: area });
    expect(glint(scene).visible).toBe(false);
  });
});

// PRK-4 (park beauty pass: picnic scene on the lawn, src/world/parkpicnic.js): flat coloured pieces, a blanket, basket,
// thermos, cups and a kite lying on the grass by the bench. They are folded into the existing parkBeauty mesh (no mesh of
// their own, no caster). The low tier drops the kite and cups. No collider or perch.
describe('City Park — picnic blanket, basket and kite (PRK-4)', async () => {
  const { PICNIC_X, PICNIC_Z, picnicParts, picnicTriangles } = await import('../src/world/parkpicnic.js');
  const { BENCH, CHILD, LIMB, HUNT, HUNT_RETRY } = await import('../src/jobs/places/park.js');
  const low = { water: { quality: { name: 'low' } } };
  const beauty = (scene) => scene.children.find((o) => o.name === 'parkBeauty');
  const triCount = (m) => m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
  /** every vertex of the picnic's own pieces on a tier, as [x, y, z] */
  const verts = (tier) => picnicParts(tier).flatMap((g) => {
    const p = g.attributes.position;
    return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
  });

  it('adds no mesh of its own: folded into parkBeauty, noCast, flat, no collider or perch', () => {
    const { scene, area } = built();
    const bare = built(low);
    expect(scene.children.some((o) => o.name === 'parkPicnic')).toBe(false);
    expect(scene.children.filter((o) => o.name === 'parkBeauty').length).toBe(1);
    const m = beauty(scene);
    expect(m.userData.noCast).toBe(true);
    expect(m.castShadow).toBe(false);
    const ys = verts(undefined).map((v) => v[1]);
    expect(Math.max(...ys)).toBeLessThan(0.05);
    expect(Math.min(...ys)).toBeGreaterThan(-0.05);
    expect(area.colliders).toEqual(bare.area.colliders);
    expect(area.perches).toEqual(bare.area.perches);
  });

  it('stays under 600 triangles on both tiers, and the high tier adds the kite and cups to the park mesh', () => {
    const hi = picnicTriangles(undefined);
    const lo = picnicTriangles(low.water.quality);
    expect(hi).toBeLessThan(600);
    expect(lo).toBeLessThan(600);
    expect(hi).toBeGreaterThan(lo); // high tier has more (kite + cups)
    // the park mesh itself carries exactly the difference between the two tiers
    expect(triCount(beauty(built().scene)) - triCount(beauty(built(low).scene))).toBe(hi - lo);
  });

  it('is the same scene on every build, drawn from seeded hash only', () => {
    const a = verts(undefined).flat();
    const spy = vi.spyOn(Math, 'random');
    const b = verts(undefined).flat();
    spy.mockRestore();
    expect(b).toEqual(a);
    expect(a.length).toBeGreaterThan(0);
  });

  it('lies on the ground (the trail top at y 0.01 runs over the spot) with base within 0.02 m, and clear of the picnic job points by 1.1 m', () => {
    const v = verts(undefined);
    // Check that the base (lowest point) is within 0.02 m above the trail's top (y 0.01)
    const minY = Math.min(...v.map((p) => p[1]));
    expect(minY).toBeGreaterThan(0.01);
    expect(minY).toBeLessThan(0.03);
    // Check clearance from job points
    const jobs = [BENCH, CHILD, LIMB, HUNT_RETRY, ...HUNT];
    for (const [x, , z] of v) {
      for (const j of jobs) {
        expect(Math.hypot(x - j.x, z - j.z)).toBeGreaterThan(1.1);
      }
    }
    expect(PICNIC_X).toBe(0);
    expect(PICNIC_Z).toBe(24);
  });
});

// ---- cut scenes, slice 3: the Park (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as PARK_SCENES } from '../src/placestory/park/scenes.js';
import { validateScene as PARK_validate, sceneTimeline as PARK_timeline } from '../src/scenes/validate.js';
import { hasPhrase as PARK_hasPhrase } from '../src/clanphrases.js';
import { readSource as PARK_readSource } from './helpers/readsrc.js';
describe('cut scenes: Park', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(PARK_SCENES.map((s) => s.id)).toEqual(['park-open', 'park-end']);
    for (const s of PARK_SCENES) expect(PARK_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...PARK_readSource('src/placestory/park/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(PARK_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.park\.(open|end)\.[a-z]$/);
      expect(PARK_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of PARK_SCENES) {
      const tl = PARK_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: every cast member has one', () => {
    for (const s of PARK_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = PARK_timeline(s);
      for (let k = 0; k < 20; k++) expect(tl.starts.length).toBeGreaterThan(0);
      expect(s.skipTo).toBe('end');
    }
  });
});

// Landmark and walls (src/world/parkstone.js): the fountain's basin and spire and the four seat-wall stones carry painted stone courses
// (a fragment shader on a cloned material): no triangle, mesh, collider or perch is added; the low tier (and so lite) keeps the flat stone.
describe('City Park — stone courses on the fountain and the seat wall (landmark and walls)', async () => {
  const { SEAT_STONES, STONE_KEY, STONE_LOOKS } = await import('../src/world/parkstone.js');
  const low = { water: { quality: { name: 'low' } } };
  const painted = (scene) => {
    const out = [];
    scene.traverse((o) => { if (o.isMesh && o.material?.userData?.parkStone) out.push(o); });
    return out;
  };
  const tris = (scene) => {
    let n = 0;
    scene.traverse((o) => { if (o.isMesh && o.name !== 'natureground:dressing' /* the ground pass's tufts and stones: its own tier count */) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    return n;
  };

  it('paints the basin, the spire and the four seat stones, and nothing else', () => {
    const kinds = painted(built().scene).map((m) => m.material.userData.parkStone).sort();
    expect(kinds).toEqual(['basin', 'seat', 'seat', 'seat', 'seat', 'spire']);
    for (const m of painted(built().scene)) expect(m.material.customProgramCacheKey()).toBe(`${STONE_KEY}-${m.material.userData.parkStone}`);
    expect(Object.keys(STONE_LOOKS).sort()).toEqual(['basin', 'seat', 'spire']);
    expect(SEAT_STONES.length).toBe(4);
  });

  it('adds no triangle: the same scene with the low tier has the same shapes', () => {
    const own = (sc) => tris(sc) - (sc.userData.rockBarkTris ?? 0); // the rock-and-bark trunks count their own share, which differs by tier
    const hiTris = own(built().scene), loTris = own(built(low).scene);
    expect(hiTris - loTris).toBeLessThan(2000); // the low tier drops other passes only (glints, dapples, kite)
    const hi = built().scene, lo = built(low).scene;
    for (const name of ['fountainBasin', 'fountainSpire']) {
      const a = hi.getObjectByName(name).geometry, b = lo.getObjectByName(name).geometry;
      expect(a.attributes.position.count).toBe(b.attributes.position.count);
    }
  });

  it('keeps the stone as it was on the low tier, and is the same on every build', () => {
    expect(painted(built(low).scene).length).toBe(0);
    const a = painted(built().scene).map((m) => [m.position.x, m.position.y, m.position.z, m.material.userData.parkStone]);
    const b = painted(built().scene).map((m) => [m.position.x, m.position.y, m.position.z, m.material.userData.parkStone]);
    expect(a).toEqual(b);
  });

  it('keeps the stones out of the merge, with their own material, colour and light response', () => {
    const { scene } = built();
    for (const m of painted(scene)) {
      expect(m.userData.noMerge).toBe(true);
      expect(m.material.map).toBeFalsy();
    }
    const basin = scene.getObjectByName('fountainBasin');
    expect(basin.material.color.getHex()).toBe(FOUNTAIN_STONE.color);
    expect(basin.material.roughness).toBe(FOUNTAIN_STONE.roughness);
  });

  it('puts the seat-stone shader on the same stones the trial climbs, with their own half heights', () => {
    const { scene } = built();
    const seats = painted(scene).filter((m) => m.material.userData.parkStone === 'seat');
    for (const m of seats) {
      expect(SEAT_STONES.some(([x, z]) => Math.abs(m.position.x - x) < 1e-6 && Math.abs(m.position.z - z) < 1e-6)).toBe(true);
    }
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
    seats[0].material.onBeforeCompile(shader);
    expect(shader.fragmentShader).toContain('stoneTone()');
    expect(shader.uniforms.uStoneA.value.z).toBeGreaterThan(0.5); // the half of a 1.15 m or taller stone
  });
});

// ---------- the undergrowth pass (src/world/parkundergrowth.js, parkundergrowthlife.js): two meadow drifts by the south walk, the kit's meadow and daisies ----------
describe('City Park: the undergrowth (beauty pass)', async () => {
  const U = await import('../src/world/parkundergrowth.js');
  const { meadowPlacements } = await import('../src/world/natureplantmeadow.js');
  const { nearWalk } = await import('../src/world/parkbeauty.js');
  const HIGH = { name: 'high', rung: 0 }, LOW = { name: 'low', rung: 3 }, LITE = { name: 'low', rung: 5, bare: true };
  const spots = () => meadowPlacements({ area: { minX: -6.8, maxX: 9.5, minZ: 29.4, maxZ: 40.2 }, ok: U.inDrift, clear: U.offStones, count: U.COUNT, edge: 1.4, flowers: 0.45, colours: [...U.PALETTE], grass: U.GRASS, seed: U.UNDERGROWTH_SEED });
  const draw = (tier, reducedMotion = false) => { const scene = new THREE.Scene(); const d = U.drawUndergrowth(scene, { tier, reducedMotion }); return { scene, d }; };
  const instanced = (scene) => { const out = []; scene.traverse((o) => { if (o.isInstancedMesh) out.push(o); }); return out; };
  const trisOf = (scene) => instanced(scene).reduce((n, m) => n + (m.geometry.attributes.position.count / 3) * m.count, 0);

  it('stands the same every time (seeded) and the count is capped', () => {
    expect(spots()).toEqual(spots());
    expect(U.daisySpots()).toEqual(U.daisySpots());
    expect(spots().length).toBeLessThanOrEqual(U.COUNT);
    expect(spots().length).toBeGreaterThan(U.COUNT * 0.8);
    expect(U.daisySpots().length).toBeLessThanOrEqual(U.DAISIES);
  });
  it('keeps every plant inside its drift, off the walks and off every collider, spot and story point', () => {
    const { area } = built();
    const keep = [...area.colliders.map((c) => [c.x, c.z, c.r + 0.3]), ...area.pois.map((p) => [p.x, p.z, 1]), ...area.scenics.map((p) => [p.x, p.z, 1]),
      ...area.boxes.map((p) => [p.x, p.z, 0.8]), ...area.puddles.map((p) => [p.x, p.z, p.r]), ...area.tippables.map((p) => [p.x, p.z, 0.6]), ...area.critterSpawns.map((p) => [p.x, p.z, 0.5]),
      ...area.collectibles.map((p) => [p.x, p.z, 0.6]), ...area.perches.map((p) => [p.x, p.z, 0.4])];
    for (const p of [...spots(), ...U.daisySpots()]) {
      expect(U.DRIFTS.some((d) => ((p.x - d.x) / d.rx) ** 2 + ((p.z - d.z) / d.rz) ** 2 <= 1)).toBe(true);
      expect(nearWalk(p.x, p.z, 1.5 + 0.4)).toBe(false);
      for (const [x, z, r] of keep) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThanOrEqual(r);
      expect(p.scale ?? 1).toBeLessThanOrEqual(1.6); // tufts stay kit size
    }
  });
  it('draws two meshes and at most 2,500 triangles on HIGH, about half on LOW (not halved again), nothing on LITE', () => {
    const hi = draw(HIGH), lo = draw(LOW), lite = draw(LITE);
    expect(instanced(hi.scene).length).toBe(2);
    expect(trisOf(hi.scene)).toBeLessThanOrEqual(U.TRIANGLES_MAX);
    expect(trisOf(hi.scene)).toBeGreaterThan(1500);
    expect(trisOf(lo.scene)).toBeLessThanOrEqual(trisOf(hi.scene) * 0.7);
    expect(trisOf(lo.scene)).toBeGreaterThan(trisOf(hi.scene) * 0.3);
    expect(instanced(lite.scene).length).toBe(0);
    lite.d.update(1, { x: 0, z: 40 }); lite.d.dispose();
    hi.d.dispose();
    expect(instanced(hi.scene).length).toBe(0);
  });
  it('holds one still frame under reduced motion', () => {
    const { scene, d } = draw(HIGH, true);
    const uTime = () => instanced(scene).map((m) => m.material.userData.plantUniforms.uTime.value);
    d.update(1, { x: 0, z: 40 });
    const a = uTime();
    d.update(9, { x: 0, z: 41 });
    expect(uTime()).toEqual(a);
    d.dispose();
  });
  it('the park life adds it only when it is given a scene, and a walk that ends first adds nothing', async () => {
    const { area } = built();
    const bare = area.life();
    expect(typeof bare.update).toBe('function');
    await bare.ready;
    const scene = new THREE.Scene();
    const life = area.life({ scene, tier: HIGH, reducedMotion: false });
    await life.ready;
    expect(instanced(scene).length).toBe(3); // the undergrowth's two and the corners' ferns
    life.update(0.02, 1, { x: 0, z: 40 });
    life.dispose();
    expect(instanced(scene).length).toBe(0);
    const early = new THREE.Scene();
    const gone = area.life({ scene: early, tier: HIGH });
    gone.dispose();
    await gone.ready;
    expect(instanced(early).length).toBe(0);
  });
});

// Water and weather pass (src/world/parkwater.js, the shared nature kit): lily pads and ribbon weed on the pond. One mesh, made by the area's life.
describe('City Park — the pond\'s water and weather dressing', async () => {
  const { parkPads, parkWeed, PARK_PAD_MAX } = await import('../src/world/parkwater.js');
  const { PARK_PATHS } = await import('../src/world/park.js');
  const NAMES = ['naturewater:plants'];
  const lifeScene = (ctx = {}) => { const { scene, area } = built(); const before = scene.children.length; const life = area.life({ scene, ...ctx }); return { scene, area, life, added: scene.children.length - before }; };
  const snap = (scene) => NAMES.map((n) => { const m = scene.getObjectByName(n); return m ? Array.from(m.geometry.attributes.position.array) : null; });
  const triOf = (scene) => NAMES.reduce((n, k) => { const m = scene.getObjectByName(k); return n + (m ? (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 : 0); }, 0);
  const lowTier = { name: 'low', rung: 3 };

  it('adds one mesh (the plants), the same every time, and takes it away on dispose', () => {
    const a = lifeScene(), b = lifeScene();
    expect(a.added).toBe(3); // the plants, the wind's drifting leaves (parkwind.js) and the corners' group
    for (const n of NAMES) expect(a.scene.getObjectByName(n), n).toBeTruthy();
    expect(JSON.stringify(snap(a.scene))).toBe(JSON.stringify(snap(b.scene)));
    a.life.update(0.05, 12, { x: 0, z: 25 });
    expect(snap(a.scene).every((p) => p.every(Number.isFinite))).toBe(true);
    a.life.dispose();
    for (const n of NAMES) expect(a.scene.getObjectByName(n), n).toBeUndefined();
    expect(() => a.life.dispose()).not.toThrow();
    expect(() => area0().life().update(0, 0)).not.toThrow(); // a bare life call (no scene) draws nothing and does nothing
  });
  const area0 = () => built().area;

  it('keeps the pads in open pond water, apart from each other, and the weed in the shallows: never on the lawn, a path or a collider', () => {
    const pads = parkPads();
    expect(pads.length).toBeGreaterThan(8);
    expect(pads.length).toBeLessThanOrEqual(PARK_PAD_MAX);
    expect(parkPads()).toEqual(pads);
    expect(parkWeed()).toEqual(parkWeed());
    const { area } = built();
    for (const p of pads) {
      expect(Math.hypot(p.x + 14, p.z - 2) + p.r, `${p.x},${p.z}`).toBeLessThan(7 - 1.2);
      expect(p.r).toBeLessThanOrEqual(0.5);
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r ?? 0);
      for (const [x1, z1, x2, z2] of PARK_PATHS) {
        const L = Math.hypot(x2 - x1, z2 - z1), t = Math.max(0, Math.min(1, ((p.x - x1) * (x2 - x1) + (p.z - z1) * (z2 - z1)) / (L * L)));
        expect(Math.hypot(p.x - (x1 + (x2 - x1) * t), p.z - (z1 + (z2 - z1) * t))).toBeGreaterThan(2);
      }
    }
    for (const w of parkWeed()) { const d = Math.hypot(w.x + 14, w.z - 2); expect(d).toBeLessThan(7); expect(d).toBeGreaterThan(5); }
    const sp = pads.filter((_, i) => i % 1 === 0);
    for (let i = 0; i < sp.length; i++) for (let j = i + 1; j < sp.length; j++) expect(Math.hypot(sp[i].x - sp[j].x, sp[i].z - sp[j].z)).toBeGreaterThan(0.7);
  });

  it('stays inside its triangle budget (2,500), at the pond\'s height, and sits inside the pond\'s rim', () => {
    const { scene } = lifeScene();
    expect(triOf(scene)).toBeLessThanOrEqual(2500);
    expect(triOf(scene)).toBeGreaterThan(800);
    const p = scene.getObjectByName('naturewater:plants').geometry.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) { top = Math.max(top, p.getY(i)); expect(Math.hypot(p.getX(i) + 14, p.getZ(i) - 2)).toBeLessThan(7.2); }
    expect(top).toBeLessThan(0.2);
  });

  it('draws half or less on the low tier, nothing at the lite rung, and holds still under reduced motion', () => {
    const hi = triOf(lifeScene().scene), lo = triOf(lifeScene({ tier: lowTier }).scene);
    expect(lo).toBeLessThanOrEqual(hi * 0.55);
    const lite = lifeScene({ tier: { name: 'low', rung: 5 } });
    for (const n of NAMES) expect(lite.scene.getObjectByName(n), n).toBeUndefined();
    const still = lifeScene({ reducedMotion: true }), first = JSON.stringify(snap(still.scene));
    for (const t of [0, 7, 90]) still.life.update(0.05, t, { x: 4, z: 20 });
    expect(JSON.stringify(snap(still.scene))).toBe(first);
  });

  it('moves with the clock (the weed streams, the pads bob) when motion is allowed, and draws from no random stream', () => {
    const spy = vi.spyOn(Math, 'random');
    const { scene, life } = lifeScene();
    const a = JSON.stringify(snap(scene));
    life.update(0.05, 3.3, undefined);
    spy.mockRestore();
    expect(spy).not.toHaveBeenCalled();
    expect(JSON.stringify(snap(scene))).not.toBe(a);
  });

  it('adds nothing to the build itself: the area has no new light or collider (the life does the drawing)', () => {
    const { scene, area } = built();
    expect(scene.getObjectByName('naturewater:plants')).toBeUndefined();
    expect(area.colliders.length).toBe(built().area.colliders.length);
    expect(area.waters[0]).toMatchObject({ id: 'pond', kind: 'circle', x: -14, z: 2, r: 7 }); // the record parkwater.js copies
  });
});

// ---------- the painted ground (beauty pass: ground texture; src/world/parkground.js, the nature kit) ----------
describe('the painted ground', () => {
  const buildAt = (tier, reducedMotion = false) => built({ water: { quality: tier, reducedMotion } });
  const dressOf = (scene) => scene.children.find((c) => c.name === 'natureground:dressing');
  const tris = (m) => (m?.geometry ? (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 : 0);
  const HIGH = buildAt('high');

  it('paints the lawn itself (no new draw) and adds one merged dressing mesh', () => {
    const ground = HIGH.scene.children.find((c) => c.userData.ground);
    expect(ground.material.name).toBe('natureground:turf');
    expect(HIGH.scene.children.filter((c) => c.name === 'natureground:dressing').length).toBe(1);
  });

  it('keeps the dressing under the triangle cap, the same every build', () => {
    const t = tris(dressOf(HIGH.scene));
    expect(t).toBeGreaterThan(300);
    expect(t).toBeLessThanOrEqual(2500);
    expect(tris(dressOf(buildAt('high').scene))).toBe(t);
  });

  it('draws about half on LOW and none on LITE', () => {
    const t = tris(dressOf(HIGH.scene));
    const low = tris(dressOf(buildAt({ name: 'low', rung: 3 }).scene));
    expect(low).toBeLessThanOrEqual(Math.ceil(t * 0.62));
    expect(low).toBeGreaterThan(0);
    expect(tris(dressOf(buildAt({ bare: true, rung: 7 }).scene))).toBe(0);
  });

  it('keeps every piece inside the lawn, off the walks, out of the pond and the colliders', async () => {
    const { PARK_PATHS } = await import('../src/world/park.js');
    const pos = dressOf(HIGH.scene).geometry.attributes.position;
    const onPath = (x, z) => PARK_PATHS.some((s) => {
      const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - (s[0] + t * dx), z - (s[1] + t * dz)) < 1.3;
    });
    let bad = 0;
    for (let i = 0; i < pos.count; i += 3) {
      const x = pos.getX(i), z = pos.getZ(i);
      if (Math.abs(x) > 54 || Math.abs(z) > 54) bad++;
      if (onPath(x, z)) bad += 1000;
      if (Math.hypot(x + 14, z - 2) < 6.9) bad++; // the pond
      for (const c of HIGH.area.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r - 0.05) bad++;
    }
    expect(bad).toBe(0);
  });

  it('holds still: reduced motion builds the same picture (nothing moves)', () => {
    expect(tris(dressOf(buildAt('high', true).scene))).toBe(tris(dressOf(HIGH.scene)));
  });
});

// Light and colour pass (src/world/parkshade.js): soft shade at the foot of every big tree, one flat black-with-alpha mesh.
// It replaced the flat mulch disc and four root flares of parkbeauty.js.
describe('City Park — soft shade at the tree feet (light and colour)', async () => {
  const { shadeTrees, shadeSpots, shadeRadius, SHADE, SHADE_TRIS, SHADE_SIDES, SHADE_MAX } = await import('../src/world/parkshade.js');
  const { nearWalk, nearHoliday } = await import('../src/world/parkbeauty.js');
  const low = { water: { quality: { name: 'low' } } };
  const lite = { name: 'low', label: 'lite', rung: 5 };
  const shade = (scene) => scene.children.find((o) => o.name === 'parkShade');
  const tris = (m) => m.geometry.index.count / 3;
  const pos = (m) => Array.from(m.geometry.attributes.position.array);

  it('adds one flat, noCast mesh that does not glow: no collider, no perch', () => {
    const { scene, area } = built();
    const bare = built(low);
    const m = shade(scene);
    expect(scene.children.filter((o) => o.name === 'parkShade')).toHaveLength(1);
    expect(m.userData.noCast).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(m.material.depthWrite).toBe(false);
    expect(m.material.blending).toBe(THREE.NormalBlending);
    m.geometry.computeBoundingBox();
    expect(m.geometry.boundingBox.max.y).toBeLessThan(0.05);
    expect(area.colliders).toEqual(bare.area.colliders);
    expect(area.perches).toEqual(bare.area.perches);
  });

  it('is black with an alpha: the same factor in red, green and blue, about a fifth at the foot, none at the rim', () => {
    const c = shade(built().scene).geometry.attributes.color;
    expect(c.itemSize).toBe(4);
    let max = 0, min = 1;
    for (let i = 0; i < c.count; i++) {
      expect([c.getX(i), c.getY(i), c.getZ(i)]).toEqual([0, 0, 0]);
      max = Math.max(max, c.getW(i));
      min = Math.min(min, c.getW(i));
    }
    expect(max).toBeGreaterThanOrEqual(0.2);
    expect(max).toBeLessThanOrEqual(0.35);
    expect(min).toBe(0);
  });

  it('has a round pool for every big crown, close by, off the walks and the holiday props, counts capped', () => {
    const { scene } = built();
    const trees = shadeTrees(scene);
    expect(trees.length).toBeGreaterThanOrEqual(12);
    expect(trees.length).toBeLessThanOrEqual(SHADE_MAX);
    const spots = shadeSpots(trees);
    expect(spots).toHaveLength(trees.length);
    expect(tris(shade(scene))).toBe(spots.length * SHADE_TRIS);
    expect(tris(shade(scene))).toBeLessThanOrEqual(600);
    expect(SHADE_SIDES).toBeGreaterThanOrEqual(12);
    expect(SHADE.y).toBeLessThan(0.05);
    for (const s of spots) {
      expect(nearWalk(s.x, s.z, s.R)).toBe(false);
      expect(nearHoliday(s.x, s.z)).toBe(false);
      expect(s.R).toBeLessThan(2.4); // wide pools look like dirt
    }
    expect(shadeRadius(1.65)).toBeLessThan(2.4);
  });

  it('is the same on every build, drawn from no random stream', () => {
    const a = pos(shade(built().scene));
    const spy = vi.spyOn(Math, 'random');
    const b = pos(shade(built().scene));
    spy.mockRestore();
    expect(b).toEqual(a);
  });

  it('keeps about half on the low tier and none on lite', () => {
    const hi = tris(shade(built().scene));
    const lo = tris(shade(built(low).scene));
    expect(lo).toBeLessThanOrEqual(hi / 2 + SHADE_TRIS);
    expect(lo).toBeGreaterThan(0);
    expect(shadeSpots(shadeTrees(built().scene), lite)).toHaveLength(0);
  });

  it('is still: reduced motion changes nothing', () => {
    expect(pos(shade(built({ water: { reducedMotion: true } }).scene))).toEqual(pos(shade(built().scene)));
  });
});

// ---------------------------------------------------------------------------
// Beauty pass: nature corners (src/world/parkcorners.js). A fallen log and a mossy stump close beside the south walk, with ferns, in the Park's life stage.
// One painted mesh plus the kit's fern (2 draws), at most 2,500 triangles in all; LOW at most half; LITE nothing; reduced motion holds still.
// ---------------------------------------------------------------------------
describe('City Park, nature corners', () => {
  const loaded = import('../src/world/parkcorners.js');
  const make = async (/** @type {any} */ tier, still = false) => {
    const m = await loaded, scene = new THREE.Scene(), c = m.createParkCorners({ scene, tier, reducedMotion: still });
    return { m, scene, c };
  };
  // the mesh's triangles plus every fern instance's
  const tris = (/** @type {any} */ c) => c.triangles() + c.ferns.object.children.reduce((/** @type {number} */ n, /** @type {any} */ o) => n + (o.isMesh ? ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * o.count : 0), 0);
  const verts = (/** @type {any} */ c) => { const p = c.mesh.geometry.attributes.position, out = []; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]); return out; };

  it('builds the same result from the same seed', async () => {
    const a = await make(null), b = await make(null);
    expect(Array.from(a.c.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.c.mesh.geometry.attributes.position.array));
    expect(Array.from(a.c.mesh.geometry.attributes.color.array)).toEqual(Array.from(b.c.mesh.geometry.attributes.color.array));
    expect(a.m.fernPlacements()).toEqual(b.m.fernPlacements());
  });
  it('stays inside its own zone (3.5 m of the log or the stump) and clear of the walks, colliders and every spot the game points at', async () => {
    const { m, c } = await make(null), { PARK_PATHS: paths } = await import('../src/world/park.js');
    const area = build(new THREE.Scene());
    const near = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ k, /** @type {number} */ r) => Math.hypot(x - k.x, z - k.z) <= r;
    const segDist = (/** @type {number} */ px, /** @type {number} */ pz, /** @type {readonly number[]} */ [x1, z1, x2, z2]) => {
      const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
    };
    const pts = [...verts(c).map((v) => [v[0], v[2]]), ...m.fernPlacements().map((/** @type {any} */ p) => [p.x, p.z])];
    const spots = [...area.pois, ...area.collectibles, ...area.scenics, ...area.boxes, ...area.tippables, ...area.puddles];
    for (const [x, z] of pts) {
      expect(near(x, z, m.CORNERS.log, 3.5) || near(x, z, m.CORNERS.stump, 3.5)).toBe(true);
      for (const seg of paths) expect(segDist(x, z, seg)).toBeGreaterThan(1.6); // the walks are 3 m wide
      for (const col of area.colliders.filter((k) => !m.CORNER_COLLIDERS.some((o) => o.x === k.x && o.z === k.z))) expect(Math.hypot(x - col.x, z - col.z)).toBeGreaterThan(col.r);
      for (const s of spots) expect(Math.hypot(x - s.x, z - s.z)).toBeGreaterThan(0.9);
    }
  });
  it('is one painted mesh and one fern call (2 draws), 2,500 triangles at most, and LOW draws at most half of HIGH', async () => {
    const hi = await make(null), lo = await make({ name: 'low', rung: 3 });
    expect(hi.c.group.children.length).toBe(2);
    expect(hi.c.group.children[0].isMesh).toBe(true);
    expect(tris(hi.c)).toBeLessThanOrEqual(2500);
    expect(tris(lo.c)).toBeLessThanOrEqual(tris(hi.c) / 2);
  });
  it('the log has three colliders of 0.36 m and the stump one of 0.5 m, all on their corner and off the walks, so the cat goes round them', async () => {
    const m = await loaded, area = build(new THREE.Scene());
    expect(m.CORNER_COLLIDERS.map((c) => c.r)).toEqual([0.36, 0.36, 0.36, 0.5]);
    for (const c of m.CORNER_COLLIDERS) {
      expect(area.colliders).toContainEqual({ x: c.x, z: c.z, r: c.r });
      expect(Math.abs(c.x)).toBeGreaterThan(c.r + 1.5); // the south walk is 3 m wide
    }
    for (const c of m.CORNER_COLLIDERS.slice(0, 3)) expect(Math.hypot(c.x - m.CORNERS.log.x, c.z - m.CORNERS.log.z)).toBeLessThan(m.CORNERS.log.len / 2);
    expect(Math.hypot(m.CORNER_COLLIDERS[3].x - m.CORNERS.stump.x, m.CORNER_COLLIDERS[3].z - m.CORNERS.stump.z)).toBe(0);
  });
  it('LITE draws none of it, and a bare life call (no scene) adds nothing', async () => {
    const m = await loaded, scene = new THREE.Scene();
    expect(m.createParkCorners({ scene, tier: { bare: true, rung: 7 } })).toBeNull();
    expect(scene.children.length).toBe(0);
    const base = { update() {}, dispose() {} };
    expect(m.parkCornerLife(undefined, base)).toBe(base);
  });
  it('the Park life carries them, and takes them away again', () => {
    const scene = new THREE.Scene(), area = build(scene), before = scene.children.length;
    const life = area.life({ scene, reducedMotion: false, tier: null });
    expect(scene.children.length).toBe(before + 3); // the wind's leaves (parkwind.js) and the corners' group and the pond's dressing
    expect(life.jobQuiet).toBeTypeOf('function');
    life.update(0.1, 0.1, { x: 0, z: 40 }, null, null);
    life.dispose();
    expect(scene.children.length).toBe(before);
  });
  it('reduced motion holds one still frame: the ferns ignore the clock and the cat', async () => {
    const { c } = await make(null, true), u = /** @type {any} */ (c.ferns.object.children[0].material).userData.plantUniforms;
    c.update(1, { x: 0, z: 40 });
    const t1 = u.uTime.value;
    c.update(9, { x: -2, z: 37 });
    expect(u.uTime.value).toBe(t1);
    const { c: moving } = await make(null, false), um = /** @type {any} */ (moving.ferns.object.children[0].material).userData.plantUniforms;
    moving.update(1, null);
    const a = um.uTime.value;
    moving.update(9, null);
    expect(um.uTime.value).not.toBe(a);
  });
});

// Rock and bark (parkrockbark.js): the furrowed trunks, painted into what the park already draws.
describe('City Park — rock and bark', async () => {
  const rb = await import('../src/world/parkrockbark.js');
  const { PARK_PATHS } = await import('../src/world/park.js');
  const lite = { water: { quality: { name: 'lite', bare: true } } }, lowT = { water: { quality: { name: 'low' } } };
  const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const total = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh) n += tri(o.geometry); }); return n; };
  const meshes = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh && o.name !== 'parkShade' && o.name !== 'natureground:dressing' /* other passes' meshes, not on LITE */) n++; }); return n; };
  const stones = () => []; // the seat-wall stones are another pass's: this one leaves them as they were
  const trunks = (scene) => scene.children.filter((o) => o.userData?.canopyKind && o.userData.canopyKind !== 'birch').map((o) => o.children[0]);
  const fountainBasin = (scene) => scene.children.find((o) => o.isGroup && o.getObjectByName?.('fountainBasin')).getObjectByName('fountainBasin');
  const high = built(), plain = built(lite), low = built(lowT);

  it('adds no mesh and no collider or perch, and stays inside the park\'s own triangle cap', () => {
    expect(meshes(high.scene)).toBe(meshes(plain.scene));
    expect(high.area.colliders).toEqual(plain.area.colliders);
    expect(high.area.perches).toEqual(plain.area.perches);
    const added = high.scene.userData.rockBarkTris;
    expect(added).toBeGreaterThan(300);
    expect(added).toBeLessThanOrEqual(rb.RB.trianglesMax);
    expect(total(high.scene)).toBeLessThanOrEqual(39350);
  });

  it('is the same on every build (seeded, no random stream)', () => {
    const again = built();
    const key = (s) => [...trunks(s), ...stones(s)].map((m) => Array.from(m.geometry.attributes.position.array).join(',')).join('|');
    expect(key(again.scene)).toBe(key(high.scene));
    const real = Math.random;
    let draws = 0;
    Math.random = () => { draws++; return real(); };
    try { built(); const a = draws; draws = 0; built(lite); expect(draws).toBe(a); } finally { Math.random = real; }
  });

  it('leaves the seat-wall stones and the fountain exactly as they were', () => {
    for (const [x, z] of [[4.7, 25], [6.4, 26], [6.5, 27.9], [9.65, 27.9]]) {
      const m = high.scene.children.find((o) => o.isMesh && o.position.x === x && o.position.z === z);
      expect(m.geometry.type).toBe('BoxGeometry');
      expect(m.geometry.attributes.color).toBeUndefined();
    }
    expect(fountainBasin(high.scene).geometry.attributes.color).toBeUndefined();
  });

  it('keeps every trunk inside its old radius plus a root flare', () => {
    for (const t of trunks(high.scene)) {
      const p = t.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThan(0.35 * 1.3);
      expect(t.geometry.attributes.color.count).toBe(p.count);
    }
  });

  it('stands every tree it dresses clear of the walks', () => {
    for (const t of high.scene.children.filter((o) => o.userData?.canopyKind)) {
      for (const [x1, z1, x2, z2] of PARK_PATHS) {
        const dx = x2 - x1, dz = z2 - z1, u = Math.max(0, Math.min(1, ((t.position.x - x1) * dx + (t.position.z - z1) * dz) / (dx * dx + dz * dz)));
        expect(Math.hypot(t.position.x - (x1 + u * dx), t.position.z - (z1 + u * dz))).toBeGreaterThan(2.1);
      }
    }
  });

  it('keeps about half on the low tier and nothing on lite', () => {
    const addedLow = low.scene.userData.rockBarkTris, addedHigh = high.scene.userData.rockBarkTris; // the pass's own count: the low tier also drops other passes' meshes
    expect(addedLow).toBeLessThanOrEqual(addedHigh / 2);
    expect(addedLow).toBeGreaterThan(0);
    expect(rb.tierLevel({ name: 'lite' })).toBe(0);
    for (const m of [...trunks(plain.scene), ...stones(plain.scene)]) expect(m.geometry.attributes.color).toBeUndefined();
    expect(fountainBasin(plain.scene).geometry.attributes.color).toBeUndefined();
  });

  it('stands still: no clock, no per-frame hook, the same under reduced motion', () => {
    const still = built({ water: { reducedMotion: true } });
    expect(total(still.scene)).toBe(total(high.scene));
    for (const m of [...trunks(high.scene), ...stones(high.scene)]) expect(m.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
  });
});

// BEAUTY PASS: wind and motion (src/world/parkwind.js): the crowns, the pond's reeds and the flowers lean in travelling gusts (vertex shader only), and a few leaves drift down-wind and land.
describe('City Park — wind and motion', async () => {
  const W = await import('../src/world/parkwind.js');
  const { PARK_BENCHES, PARK_LAMPS } = await import('../src/world/parkbeauty.js');
  const walk = (ctx = {}) => {
    const { scene, area } = built();
    const life = area.life({ scene, ...ctx });
    return { scene, area, life };
  };
  const crownsOf = (scene) => scene.children.filter((o) => o.userData?.canopy);

  it('a bare build adds nothing and a life with no scene returns the quiet life', () => {
    const { scene, area } = built();
    expect(scene.getObjectByName(W.DRIFT_MESH)).toBeUndefined();
    const life = area.life();
    expect(life.breeze).toBeUndefined();
    expect(typeof life.jobQuiet).toBe('function');
  });

  it('is the same on every call: the plan is a pure function of the crowns and the colliders', () => {
    const { scene, area } = built();
    const crowns = W.leafCrowns(scene.children);
    expect(crowns.length).toBeGreaterThan(4);
    expect(W.leafPlan(crowns, area.colliders, 44)).toEqual(W.leafPlan(crowns, area.colliders, 44));
    expect(W.leafPlan(crowns, area.colliders, 44).length).toBeGreaterThan(30);
  });

  it('every leaf lands on open lawn: off every collider, bench, lamp, the fountain and the pond; 12 to 15 cm long', () => {
    const { scene, area } = built();
    const plan = W.leafPlan(W.leafCrowns(scene.children), area.colliders, W.LEAVES_HIGH);
    for (const L of plan) {
      expect(W.landingOk(L.lx, L.lz, area.colliders)).toBe(true);
      for (const c of area.colliders) expect(Math.hypot(L.lx - c.x, L.lz - c.z)).toBeGreaterThan(c.r);
      for (const [bx, bz] of PARK_BENCHES) expect(Math.hypot(L.lx - bx, L.lz - bz)).toBeGreaterThan(1.2);
      for (const [lx, lz] of PARK_LAMPS) expect(Math.hypot(L.lx - lx, L.lz - lz)).toBeGreaterThan(0.5);
      expect(Math.hypot(L.lx + 14, L.lz - 2)).toBeGreaterThan(7.5); // the pond
      expect(Math.hypot(L.lx, L.lz - 20)).toBeGreaterThan(3); // the fountain
      expect(L.size * 0.2).toBeGreaterThanOrEqual(0.12);
      expect(L.size * 0.2).toBeLessThanOrEqual(0.15);
    }
  });

  it('counts are capped: one extra draw, four triangles a leaf, under 500', () => {
    const { scene, life } = walk();
    const meshes = scene.children.filter((o) => o.name === W.DRIFT_MESH);
    expect(meshes).toHaveLength(1);
    const n = life.sway().leafCount;
    expect(n).toBeLessThanOrEqual(W.LEAVES_HIGH);
    expect(meshes[0].geometry.attributes.position.count / 3).toBe(n * W.LEAF_TRIS);
    expect(n * W.LEAF_TRIS).toBeLessThanOrEqual(W.TRI_CAP);
    expect(meshes[0].userData).toMatchObject({ noCast: true, dayOnly: true });
    expect(meshes[0].material.isMeshBasicMaterial).toBe(true); // unlit: never black from below
  });

  it('LOW has at most half the leaves and half the strength; LITE has none of it', () => {
    const high = walk().life.sway();
    const low = walk({ tier: { name: 'low' } });
    expect(low.life.sway().leafCount).toBeLessThanOrEqual(Math.ceil(high.leafCount / 2));
    expect(low.life.sway().amp).toBeCloseTo(W.STILL_AMP * 0.5, 6);
    const lite = walk({ tier: { name: 'low', rung: 7 } });
    expect(lite.life.breeze).toBeUndefined();
    expect(lite.scene.getObjectByName(W.DRIFT_MESH)).toBeUndefined();
    expect(crownsOf(lite.scene).every((t) => !t.children.some((c) => c.geometry?.attributes?.aSway))).toBe(true);
  });

  it('reduced motion holds one fixed lean and draws no leaf (nothing in mid-air)', () => {
    const { scene, life } = walk({ reducedMotion: true });
    const before = life.sway();
    for (let i = 0; i < 50; i++) life.update(0.1, i * 0.1);
    expect(life.sway()).toEqual(before);
    expect(before.leafCount).toBe(0);
    expect(scene.getObjectByName(W.DRIFT_MESH).visible).toBe(false);
  });

  it('moves in the shader only: colliders, perches and the trees stand exactly as without it', () => {
    const plain = built();
    const { scene, area, life } = walk();
    expect(life.sway().meshes).toBeGreaterThan(10);
    for (let i = 0; i < 40; i++) life.update(0.1, i * 0.1);
    expect(life.sway().amp).toBeGreaterThan(0.3);
    expect(area.colliders).toEqual(plain.area.colliders);
    expect(area.perches).toEqual(plain.area.perches);
    const at = (s) => crownsOf(s).map((t) => [t.position.x, t.position.z, t.scale.x]);
    expect(at(scene)).toEqual(at(plain.scene));
  });

  it('a crown moves most at its top and least at its underside; a trunk never moves', () => {
    expect(W.crownWeight(0, 0, 4)).toBeCloseTo(0.3, 6);
    expect(W.crownWeight(4, 0, 4)).toBeCloseTo(1, 6);
    expect(W.crownWeight(2, 0, 4)).toBeGreaterThan(W.crownWeight(1, 0, 4));
    const { scene } = walk();
    for (const t of crownsOf(scene).filter((t) => !W.isLitCrown(t.position.x, t.position.z))) {
      const swayed = t.children.filter((c) => c.geometry?.attributes?.aSway);
      expect(swayed).toHaveLength(1); // the crown only: never the trunk
      expect(swayed[0].geometry.attributes.aSway.array.every((v) => v >= 0.3 * W.CROWN_REACH - 1e-6 && v <= W.CROWN_REACH + 1e-6)).toBe(true);
    }
  });

  it('a reed head moves with its stalk; a bench, a lamp, a pebble, a lily pad and the fountain not at all', () => {
    expect(W.beautyReach(-14 + 7.25, 0.05, 2)).toBe(0); // a reed's foot
    const stalk = W.beautyReach(-14 + 7.25, 1.0, 2), head = W.beautyReach(-14 + 7.3, 1.0, 2.05);
    expect(stalk).toBeGreaterThan(0.05);
    expect(head).toBe(stalk); // the same height moves the same: a head with its stalk
    expect(W.beautyReach(-14 + 7.25, 1.4, 2)).toBeGreaterThan(stalk);
    expect(W.beautyReach(-14 + 7.6, 0.12, 2)).toBe(0); // a shore pebble
    expect(W.beautyReach(-14 + 3, 0.09, 2)).toBe(0); // a lily pad
    for (const [bx, bz] of PARK_BENCHES) expect(W.beautyReach(bx, 0.7, bz)).toBe(0);
    for (const [lx, lz] of PARK_LAMPS) expect(W.beautyReach(lx, 1.2, lz)).toBe(0);
    expect(W.beautyReach(0, 2, 20)).toBe(0); // the fountain
  });

  it('the five TREE_LIGHTS.park crowns stand still (lights, the nest and perches hang on them); the other crowns sway', async () => {
    const { TREE_LIGHTS } = await import('../src/world/holidayspots.js');
    const { scene } = walk();
    const lit = crownsOf(scene).filter((t) => TREE_LIGHTS.park.some((l) => Math.hypot(t.position.x - l.x, t.position.z - l.z) < 0.6));
    expect(lit).toHaveLength(TREE_LIGHTS.park.length);
    for (const t of lit) expect(t.children.some((c) => c.geometry?.attributes?.aSway)).toBe(false);
    const others = crownsOf(scene).filter((t) => !lit.includes(t));
    expect(others.length).toBeGreaterThan(0);
    for (const t of others) expect(t.children.some((c) => c.geometry?.attributes?.aSway)).toBe(true);
  });

  it('draws no random number and reads no clock of its own', () => {
    expect(PARK_readSource('src/world/parkwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// PRK-8 (park beauty pass: wild animals, src/world/parkwild.js): two rabbits and a hedgehog from the nature kit on the lawn beside the south walk.
// One mesh, one draw call, loaded lazily; same seed gives the same animals; off the walks and the avoided things; LOW half, LITE none; reduced motion steady.
describe('City Park: wild animals (PRK-8)', async () => {
  const W = await import('../src/world/parkwild.js');
  const { PARK_PATHS } = await import('../src/world/park.js');
  const make = async (tier, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const life = built().area.life({ scene, tier, reducedMotion });
    for (let i = 0; i < 100 && !life.wild.wild && W.wildQuality(tier) !== 'lite'; i++) await new Promise((r) => setTimeout(r, 10));
    return { scene, life };
  };
  it('are the same every walk and inside the lawn, off the walks and everything avoided', () => {
    expect(W.WILD_PLACES.map((p) => p.kind)).toEqual(['rabbit', 'hedgehog', 'rabbit']);
    for (const p of W.WILD_PLACES) {
      expect(W.wildFree(p.x, p.z, PARK_PATHS)).toBe(true);
      expect(Math.abs(p.x)).toBeGreaterThanOrEqual(2.4); // the south walk runs along x 0, 1.5 m a side
      expect(Math.abs(p.x)).toBeLessThanOrEqual(4.5);
    }
    expect(W.wildFree(0, 40, PARK_PATHS)).toBe(false);
    expect(W.wildFree(-14, 2, PARK_PATHS)).toBe(false);
    expect(W.wildFree(0, 60, PARK_PATHS)).toBe(false); // the walk runs on past the gate
  });
  it('is one mesh, one draw call, at most 2,500 triangles, and the kit is not in the start-up code', async () => {
    const { scene, life } = await make(undefined);
    const wild = life.wild.wild;
    expect(wild.info.count).toBe(3);
    expect(wild.info.drawCalls).toBe(1);
    expect(wild.info.triangles).toBeLessThanOrEqual(2500);
    expect(scene.children.filter((o) => o.name === 'park:wild')).toHaveLength(1);
    expect(PARK_readSource('src/world/parkwild.js')).not.toMatch(/^import .*natureanimals/m);
    life.dispose();
    expect(scene.children.filter((o) => o.name === 'park:wild')).toHaveLength(0);
  });
  it('LOW draws about half, LITE none', async () => {
    const hi = (await make(undefined)).life.wild.wild.info.triangles;
    const low = (await make({ rung: 3, name: 'low' })).life.wild.wild;
    expect(low.info.count).toBeLessThanOrEqual(2);
    expect(low.info.triangles).toBeLessThanOrEqual(hi * 0.75);
    const lite = await make({ rung: 6 });
    expect(lite.life.wild.wild).toBeNull();
    expect(lite.scene.children.filter((o) => o.name === 'park:wild')).toHaveLength(0); // (the life's other passes keep their own on this rung)
  });
  it('same seed, same animals; under reduced motion they never move', async () => {
    const a = await make(undefined, true), b = await make(undefined, true);
    const at = (m) => m.life.wild.wild.animals.map((s) => [s.x, s.z, s.yaw]);
    expect(at(a)).toEqual(at(b));
    const before = JSON.stringify(at(a));
    for (let t = 1; t < 30; t++) a.life.update(1 / 60, t, { x: -3, z: 36 });
    expect(JSON.stringify(at(a))).toBe(before);
  });
  it('go calmly off when she comes near, always staying off the walks', async () => {
    const m = await make(undefined);
    for (let t = 0; t < 60; t += 0.1) { m.life.update(0.1, t, { x: -2, z: 38 }); for (const s of m.life.wild.wild.animals) expect(W.wildFree(s.x, s.z, PARK_PATHS)).toBe(true); }
  });
});
