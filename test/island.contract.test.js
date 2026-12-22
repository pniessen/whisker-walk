// The Island: the one contract for its dressing (src/world/island.js ISLAND_DRESSING). Test diet step 5 (docs/test-diet.md): replaces test/islanddressing.test.js. New passes add rows here, not a new file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const I = await import('../src/world/island.js');
const { segDist } = await import('../src/segdist.js');
const { ISLAND_DRESSING, ISLAND_LAND, BRIDGE_DECK, ISLAND_BEAUTY, ISLAND_PUDDLES } = I;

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

const N = await import('../src/world/islandnature.js');
const { inWater } = await import('../src/world/water.js');
describe('water and weather beauty pass (src/world/islandnature.js, the nature kit)', () => {
  const waters = [
    { id: 'lake', kind: 'rect', ...I.LAKE_BOX, islands: [ISLAND_LAND], shallow: 1 },
    { id: 'lake-bay', kind: 'rect', ...I.BAY_BOX, islands: [ISLAND_LAND], shallow: 1 },
  ];
  const spots = N.islandNatureSpots();
  const make = (tier, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const n = N.createIslandNature({ scene, tier, reducedMotion });
    return { scene, n };
  };
  const tris = (scene) => {
    let t = 0;
    scene.traverse((m) => { if (m.isMesh) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    return t;
  };
  const drawn = (scene) => { let d = 0; scene.traverse((m) => { if (m.isMesh && m.visible) d++; }); return d; };
  const positions = (scene) => { const out = []; scene.traverse((m) => { if (m.isMesh) out.push(Array.from(m.geometry.attributes.position.array)); }); return out; };
  it('is seeded: the same spots and the same drawing every time', () => {
    expect(N.islandNatureSpots()).toEqual(spots);
    const a = make('high'), b = make('high');
    a.n.update(14); b.n.update(14);
    expect(positions(a.scene)).toEqual(positions(b.scene));
  });
  it('puts every pad, weed clump and ring in the water, off the bridge, the island and every collider', () => {
    expect(spots.pads.length).toBeGreaterThan(10);
    const cols = colliders();
    for (const p of [...spots.pads, ...spots.weed, ...spots.heads]) {
      expect(inWater(waters, p.x, p.z), `${p.x},${p.z} is in the water`).toBe(true);
      expect(Math.hypot(p.x - ISLAND_LAND.x, p.z - ISLAND_LAND.z)).toBeGreaterThan(ISLAND_LAND.r);
      expect(deck(p), 'off the bridge').toBeGreaterThan(2.5);
    }
    for (const w of spots.pads) {
      for (const c of cols) expect(Math.hypot(c.x - w.x, c.z - w.z)).toBeGreaterThan(c.r);
      for (const r of records) expect(Math.hypot(r.x - w.x, r.z - w.z)).toBeGreaterThan(1);
    }
  });
  it('is small: at most 2 draw calls and 2,500 triangles on high, LOW at most half, LITE nothing, no light', () => {
    const hi = make('high'), lo = make('low'), li = make('lite');
    expect(drawn(hi.scene)).toBeLessThanOrEqual(2);
    expect(tris(hi.scene)).toBeGreaterThan(500);
    expect(tris(hi.scene)).toBeLessThanOrEqual(2500);
    expect(tris(lo.scene)).toBeGreaterThan(0);
    expect(tris(lo.scene)).toBeLessThanOrEqual(tris(hi.scene) * 0.55); // about half (the kit rounds an odd count up)
    expect(tris(li.scene)).toBe(0);
    expect(drawn(li.scene)).toBe(0);
    let lights = 0;
    hi.scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
  });
  it('holds one still frame under reduced motion, whatever the clock says', () => {
    const a = make('high', true), b = make('high', true);
    a.n.update(3); b.n.update(97.4);
    expect(positions(a.scene)).toEqual(positions(b.scene));
  });
});
