// The Island: the one contract for its dressing (src/world/island.js ISLAND_DRESSING). Test diet step 5 (docs/test-diet.md): replaces test/islanddressing.test.js. New passes add rows here, not a new file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const I = await import('../src/world/island.js');
const { segDist } = await import('../src/segdist.js');
const G = await import('../src/world/islandground.js');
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

describe('island ground texture (the kit\'s painted turf, islandground.js)', () => {
  const world = () => {
    const sc = new THREE.Scene();
    const { colliders } = I.buildIsland(new THREE.Scene(), {});
    return {
      world: { land: ISLAND_LAND, deck: BRIDGE_DECK, ring: I.MEETING_STONES, ash: { x: ISLAND_LAND.x, z: ISLAND_LAND.z, r: 1 }, watch: { x: 38, z: 28 }, solid: colliders, records: [...records, ...ISLAND_DRESSING.ferns, ...ISLAND_DRESSING.toadstools, ISLAND_DRESSING.log, ...ISLAND_DRESSING.reeds] },
      sc,
    };
  };
  const tris = (o) => { let t = 0; o.traverse((m) => { if (m.isMesh) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return t; };
  const paint = (tier) => { const { world: w, sc } = world(); const h = G.paintIslandGround(sc, w, tier); return { w, sc, h, ground: sc.getObjectByName('island:ground'), dress: sc.getObjectByName('island:dressing') }; };
  it('paints one round patch and one merged dressing mesh: 2 draws, under the pass cap', () => {
    const { ground, dress, sc } = paint(null);
    expect(ground).toBeTruthy(); expect(dress).toBeTruthy();
    expect(sc.children.length).toBe(2);
    expect(tris(ground) + tris(dress)).toBeLessThanOrEqual(2500);
    expect(ground.userData.ground).toBe(true);
  });
  it('the patch is the shore\'s circle, never wider than a hand past it (the lake stays uncovered)', () => {
    const { ground } = paint(null);
    const p = ground.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i) - ISLAND_LAND.x, p.getZ(i) - ISLAND_LAND.z)).toBeLessThanOrEqual(ISLAND_LAND.r + 0.2);
  });
  it('the dressing is the same every time', () => {
    const a = paint(null), b2 = paint(null);
    expect(Array.from(a.dress.children[0]?.geometry.attributes.position.array ?? a.dress.geometry.attributes.position.array)).toEqual(Array.from(b2.dress.children[0]?.geometry.attributes.position.array ?? b2.dress.geometry.attributes.position.array));
    expect(G.islandDressingPlacements(a.w)).toEqual(G.islandDressingPlacements(b2.w));
  });
  it('the dressing stands inside the zone, off the desire line, colliders, records and the deck', () => {
    const { w } = paint(null);
    const paths = G.islandPaths(w);
    const places = G.islandDressingPlacements(w);
    expect(places.length).toBeGreaterThan(30);
    for (const p of places) {
      expect(Math.hypot(p.x - ISLAND_LAND.x, p.z - ISLAND_LAND.z)).toBeLessThanOrEqual(ISLAND_LAND.r - 1.5);
      for (const g of paths) for (const s of g.segs) expect(segDist(p.x, p.z, s[0], s[1], s[2], s[3])).toBeGreaterThan(g.w / 2);
      for (const c of w.solid) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThanOrEqual(c.r + 0.5);
      for (const r of w.records) expect(Math.hypot(p.x - r.x, p.z - r.z)).toBeGreaterThanOrEqual(1.3);
      expect(deck(p)).toBeGreaterThanOrEqual(1.4);
    }
  });
  it('the counts are capped, LOW draws about half and LITE none of the dressing', () => {
    const high = tris(paint(null).dress), low = tris(paint({ name: 'low', rung: 3 }).dress), lite = paint({ bare: true, rung: 7 }).dress;
    expect(high).toBeLessThanOrEqual(1500);
    expect(low).toBeLessThanOrEqual(high * 0.65);
    expect(low).toBeGreaterThan(0);
    expect(lite.visible === false || tris(lite) === 0).toBe(true);
  });
  it('the desire line starts at the bridge landing and nothing moves (no update, so reduced motion is the same frame)', () => {
    const { w, h } = paint(null);
    const s = G.islandPaths(w)[0].segs[0];
    expect([s[0], s[1]]).toEqual([BRIDGE_DECK.x1, BRIDGE_DECK.z1]);
    expect(typeof h.dress.update).toBe('function');
    expect(h.dress.update(1, null)).toBeUndefined();
  });
});
