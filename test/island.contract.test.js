// The Island: the one contract for its dressing (src/world/island.js ISLAND_DRESSING). Test diet step 5 (docs/test-diet.md): replaces test/islanddressing.test.js. New passes add rows here, not a new file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const I = await import('../src/world/island.js');
const { segDist } = await import('../src/segdist.js');
const AshMod = await import('../src/world/islandash.js');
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

describe('the Old Ash, big plants (islandash.js)', () => {
  const make = (quality, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const isle = I.buildIsland(scene, { water: { quality, reducedMotion } });
    return { scene, isle, crowns: isle.ash, wood: scene.getObjectByName('oldAsh').getObjectByName('oldAshWood') };
  };
  const trisOf = (p) => p.object.children.reduce((n, m) => n + (m.isInstancedMesh ? m.count * p.stats.trianglesEach : 0), 0);
  const pos = (m) => Array.from(m.geometry.attributes.position.array);
  const crownSpots = () => AshMod.ashCrowns(ISLAND_LAND.x, ISLAND_LAND.z);
  it('is one tree: the old post and ball are gone, the bole and limbs and three kit crowns stand in their place', () => {
    const { scene, crowns, wood } = make('high');
    const ash = scene.getObjectByName('oldAsh');
    expect(ash.children.filter((c) => c.name !== 'oldAshWood' && c.geometry?.type !== 'CylinderGeometry')).toEqual([]);
    expect(wood).toBeTruthy();
    expect(crowns.stats.count).toBe(3);
    expect(crowns.stats.draws).toBeLessThanOrEqual(2);
  });
  it('is the same every time (seeded, no random number)', () => {
    expect(pos(make('high').wood)).toEqual(pos(make('high').wood));
    expect(crownSpots()).toEqual(crownSpots());
  });
  it('keeps every crown on every setting: HIGH full, LOW the cheap shape (at most half), LITE the far shape', () => {
    const hi = make('high').crowns, lo = make('low').crowns, lite = make('lite').crowns;
    for (const p of [hi, lo, lite]) expect(p.stats.count).toBe(3);
    expect(trisOf(lo)).toBeLessThanOrEqual(trisOf(hi) / 2);
    expect(trisOf(lite)).toBeLessThanOrEqual(3 * 60);
    expect(trisOf(hi)).toBeLessThanOrEqual(3 * 900);
  });
  it('stands inside the land, its crowns clear of the deck, the bole no wider at its foot than its collider', () => {
    for (const c of crownSpots()) {
      expect(Math.hypot(c.x - ISLAND_LAND.x, c.z - ISLAND_LAND.z)).toBeLessThan(2.5);
      expect(deck(c)).toBeGreaterThan(5);
    }
    const p = make('high').wood.geometry.attributes.position, s = 2.6;
    let foot = 0;
    for (let i = 0; i < p.count; i++) if (p.getY(i) * s < 0.3) foot = Math.max(foot, Math.hypot(p.getX(i), p.getZ(i)) * s);
    expect(foot).toBeLessThanOrEqual(1.15);
    expect(colliders().some((c) => c.r >= 1.0)).toBe(true);
  });
  it('holds one still frame under reduced motion', () => {
    const { crowns } = make('high', true);
    const u = () => crowns.object.children[0].material.userData.plantUniforms.uTime.value;
    const a = u();
    crowns.update(1, { x: 0, z: 0 });
    crowns.update(9, { x: 1, z: 1 });
    expect(u()).toBe(a);
  });
});
