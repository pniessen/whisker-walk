// The Island: the one contract for its dressing (src/world/island.js ISLAND_DRESSING). Test diet step 5 (docs/test-diet.md): replaces test/islanddressing.test.js. New passes add rows here, not a new file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const I = await import('../src/world/island.js');
const { segDist } = await import('../src/segdist.js');
const { ISLAND_DRESSING, ISLAND_LAND, BRIDGE_DECK, ISLAND_BEAUTY, ISLAND_PUDDLES } = I;
const F = await import('../src/world/islandfar.js');

const records = [
  ...I.ISLAND_POIS, ...I.ISLAND_SCENICS, ...I.ISLAND_COLLECTIBLES, ...I.ISLAND_GOLD, ...I.ISLAND_PERCHES,
  ...I.MEETING_STONES, ...I.ISLAND_BUSHES, ...I.ISLAND_PUDDLES, ...I.ISLAND_MOMENTS,
];
const deck = (p) => segDist(p.x, p.z, BRIDGE_DECK.x1, BRIDGE_DECK.z1, BRIDGE_DECK.x2, BRIDGE_DECK.z2);

function colliders() {
  return I.buildIsland(new THREE.Scene(), {}).colliders;
}
const logPoints = () => {
  const { x, z, length, yaw } = ISLAND_DRESSING.log;
  const d = [Math.sin(yaw), Math.cos(yaw)];
  return [-0.5, -0.25, 0, 0.25, 0.5].map((t) => ({ x: x + d[0] * length * t, z: z + d[1] * length * t }));
};

describe('island dressing spots', () => {
  const cols = colliders();
  const groups = {
    ferns: ISLAND_DRESSING.ferns, toadstools: ISLAND_DRESSING.toadstools,
    log: logPoints(), reeds: ISLAND_DRESSING.reeds,
  };
  it('has the counts the plan asks for', () => {
    expect(ISLAND_DRESSING.ferns.length).toBeGreaterThanOrEqual(6);
    expect(ISLAND_DRESSING.ferns.length).toBeLessThanOrEqual(8);
    expect(ISLAND_DRESSING.toadstools.length).toBeGreaterThanOrEqual(3);
    expect(ISLAND_DRESSING.toadstools.length).toBeLessThanOrEqual(4);
    expect(ISLAND_DRESSING.reeds.length).toBeGreaterThan(10);
  });
  for (const [name, spots] of Object.entries(groups)) {
    const reed = name === 'reeds';
    it(`${name}: inside the land, clear of colliders, records and the deck`, () => {
      for (const p of spots) {
        expect(Math.hypot(p.x - ISLAND_LAND.x, p.z - ISLAND_LAND.z)).toBeLessThanOrEqual(ISLAND_LAND.r - 0.8 + 1e-9);
        if (!reed) for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThanOrEqual(c.r + 1.6);
        for (const r of records) expect(Math.hypot(p.x - r.x, p.z - r.z)).toBeGreaterThanOrEqual(reed ? 2.5 : 2);
        expect(deck(p)).toBeGreaterThanOrEqual(reed ? 2.5 : 1.5);
      }
    });
  }
});

describe('ISL-1 beauty: stones, puddle, and bridge', () => {
  it('stone beauty spots lie on stones', () => {
    for (const p of ISLAND_BEAUTY.stoneFoot) {
      expect(ISLAND_BEAUTY.stoneTop).toContainEqual(expect.objectContaining({ x: p.x, z: p.z }));
    }
  });
  it('bridge leaves lie on the deck between island and shore', () => {
    for (const p of ISLAND_BEAUTY.bridgeLeaves) {
      const d = deck(p);
      expect(d).toBeLessThanOrEqual(BRIDGE_DECK.halfW + 1); // on the deck
    }
  });
  it('puddle edge spot lies on the puddle', () => {
    expect(Math.hypot(ISLAND_BEAUTY.puddleEdge.x - ISLAND_PUDDLES[0].x, ISLAND_BEAUTY.puddleEdge.z - ISLAND_PUDDLES[0].z)).toBeLessThanOrEqual(ISLAND_PUDDLES[0].r + 0.1);
  });
});

describe('island dressing meshes', () => {
  const build = () => {
    const scene = new THREE.Scene();
    I.buildIsland(scene, {});
    return scene;
  };
  const names = ['islandFerns', 'islandToadstools', 'islandLog', 'islandReeds2', 'islandBridgeLeaves'];
  const tris = (o) => {
    let t = 0;
    o.traverse((m) => {
      if (m.isMesh) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    });
    return t;
  };
  it('is named, and every mesh is out of the shadow pass', () => {
    const scene = build();
    for (const n of names) {
      const o = scene.getObjectByName(n);
      expect(o, n).toBeTruthy();
      let meshes = 0;
      o.traverse((m) => {
        if (!m.isMesh) return;
        meshes++;
        expect(m.castShadow).toBe(false);
        expect(m.userData.noCast).toBe(true);
      });
      expect(meshes).toBeGreaterThan(0);
    }
  });
  it('is deterministic, and small', () => {
    const a = build();
    const b2 = build();
    let total = 0;
    for (const n of names) {
      const ga = a.getObjectByName(n);
      const gb = b2.getObjectByName(n);
      total += tris(ga);
      const pa = [];
      const pb = [];
      ga.traverse((m) => { if (m.isMesh) pa.push(Array.from(m.geometry.attributes.position.array)); });
      gb.traverse((m) => { if (m.isMesh) pb.push(Array.from(m.geometry.attributes.position.array)); });
      expect(pa).toEqual(pb);
    }
    expect(total).toBeLessThanOrEqual(1500);
  });
});

describe('the far view and the air (src/world/islandfar.js)', () => {
  const WALK = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }; // the Pines' walk (pines.js BOUNDS)
  const trisOf = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const withGround = () => {
    const scene = new THREE.Scene();
    const g = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial());
    g.userData.ground = true;
    scene.add(g);
    return { scene, g };
  };
  const draw = (tier, still = false) => { const { scene, g } = withGround(); const state = F.addIslandFar(scene, { tier, still }); return { scene, g, state }; };
  const far = (scene) => scene.children.filter((o) => o.name.startsWith('island:far-'));

  it('levels: high by default, low for the low tier, lite for a bare or very low rung', () => {
    expect(F.farLevel(null)).toBe('high');
    expect(F.farLevel('high')).toBe('high');
    expect(F.farLevel('low')).toBe('low');
    expect(F.farLevel({ name: 'high' })).toBe('high');
    expect(F.farLevel({ name: 'low' })).toBe('low');
    expect(F.farLevel({ name: 'high', rung: 3 })).toBe('low');
    expect(F.farLevel({ name: 'high', rung: 7 })).toBe('lite');
    expect(F.farLevel({ bare: true })).toBe('lite');
  });
  it('is the same every time (same seed, same result)', () => {
    const a = F.ridgeGeometry(F.RIDGES), b2 = F.ridgeGeometry(F.RIDGES);
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b2.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b2.attributes.color.array));
    expect(F.cloudPlan('high')).toEqual(F.cloudPlan('high'));
    const c = F.cloudGeometry(F.cloudPlan('high')), d = F.cloudGeometry(F.cloudPlan('high'));
    expect(Array.from(c.attributes.position.array)).toEqual(Array.from(d.attributes.position.array));
  });
  it('lies far outside the walk: every ridge and cloud point is at least 95 m from its edge, so none is on a path, a job spot or a story point', () => {
    const away = (x, z) => Math.hypot(Math.max(WALK.minX - x, 0, x - WALK.maxX), Math.max(WALK.minZ - z, 0, z - WALK.maxZ));
    for (const geo of [F.ridgeGeometry(F.RIDGES), F.cloudGeometry(F.cloudPlan('high'))]) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) expect(away(p.getX(i), p.getZ(i))).toBeGreaterThanOrEqual(95);
    }
    for (const rec of records) expect(Math.hypot(rec.x, rec.z)).toBeLessThan(F.RIDGES[0].r - 95);
  });
  it("keeps the island's big tree its sky: the ridge toward the south-east is lower than the rest", () => {
    for (const h of F.RIDGES) {
      let max = 0;
      for (let i = 0; i < 360; i++) max = Math.max(max, F.crestAt(h, (i / 360) * Math.PI * 2));
      expect(F.crestAt(h, 2.4)).toBeLessThan(max * 0.8);
      expect(max).toBeLessThanOrEqual(h.hi);
    }
  });
  it('is two non-casting meshes, under 2,500 triangles, with no light', () => {
    const { scene, state } = draw('high');
    const meshes = far(scene);
    expect(meshes.map((m) => m.name)).toEqual(['island:far-ridges', 'island:far-clouds']);
    expect(state.ridges).toBe(3);
    expect(state.clouds).toBe(4);
    let total = 0;
    for (const m of meshes) {
      expect(m.castShadow).toBe(false);
      expect(m.receiveShadow).toBe(false);
      expect(m.userData.noCast).toBe(true);
      total += trisOf(m);
    }
    expect(total).toBeLessThanOrEqual(2500);
    expect(state.triangles).toBe(total);
    scene.traverse((o) => expect(o.isLight).toBeFalsy());
  });
  it('LOW draws at most half, LITE draws none', () => {
    const hi = draw('high').state.triangles;
    const low = draw('low');
    expect(low.state.triangles).toBeLessThanOrEqual(hi / 2);
    expect(far(low.scene).length).toBe(2);
    const lite = draw({ name: 'high', rung: 7 });
    expect(far(lite.scene).length).toBe(0);
    expect(lite.state.triangles).toBe(0);
  });
  it('gives the ground its moving cloud shadow, and holds still under reduced motion', () => {
    const { scene, g, state } = draw('high');
    expect(g.material.customProgramCacheKey()).toContain('island-cloudshade');
    const sky = scene.getObjectByName('island:far-clouds');
    sky.onBeforeRender();
    expect(sky.rotation.y).toBeGreaterThanOrEqual(0);
    expect(state.clock.value).toBeGreaterThanOrEqual(F.STILL_T);
    const still = draw('high', true);
    const clouds = still.scene.getObjectByName('island:far-clouds');
    clouds.onBeforeRender();
    expect(still.state.clock.value).toBe(F.STILL_T);
    expect(clouds.rotation.y).toBe(0);
  });
  it("never glows: the ridges follow the fog's brightness and are never brighter than the day", () => {
    const { scene } = draw('high');
    const ridges = scene.getObjectByName('island:far-ridges');
    scene.fog = new THREE.Fog(0xc8d0c4, 40, 130);
    ridges.onBeforeRender();
    expect(ridges.material.color.r).toBeCloseTo(1, 2);
    scene.fog = new THREE.Fog(0x1a2030, 40, 130);
    ridges.onBeforeRender();
    expect(ridges.material.color.r).toBeLessThan(0.5);
  });
  it('buildIsland draws it by tier and adds no collider or perch', () => {
    const on = new THREE.Scene(), off = new THREE.Scene();
    const a = I.buildIsland(on, { tier: { name: 'high' } }), c = I.buildIsland(off, { tier: { name: 'high', rung: 7 } });
    expect(on.getObjectByName('island:far-ridges')).toBeTruthy();
    expect(off.getObjectByName('island:far-ridges')).toBeFalsy();
    expect(a.colliders).toEqual(c.colliders);
    expect(a.perches).toEqual(c.perches);
  });
});
