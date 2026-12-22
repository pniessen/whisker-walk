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

// "rock and bark" (src/world/islandrock.js): the island's stone and wood re-shaped in place (no new mesh, collider or light).
describe('rock and bark (islandrock.js)', async () => {
  const R = await import('../src/world/islandrock.js');
  const { pinesLife } = await import('../src/world/pinesjob.js');
  const NAMES = ['oldAsh', 'watchRock', 'ashBoulder', 'watchRockStep', 'meetingRing', 'islandLog'];
  const fresh = () => { const scene = new THREE.Scene(); const isle = I.buildIsland(scene, {}); return { scene, isle }; };
  const meshCount = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh && o.visible) n++; }); return n; };
  const boxOf = (o) => new THREE.Box3().setFromObject(o, true); // from the vertices, not from a mesh box (a merged log + stub has a loose one)
  const geoIds = (scene) => NAMES.map((n) => { const g = []; scene.getObjectByName(n).traverse((m) => { if (m.isMesh) g.push(m.geometry.uuid); }); return g.join(); });
  const WATCH = { rTop: 0.75, rBottom: 0.9, height: 1.9 };
  const all = (d) => [R.watchGeometry(WATCH, d), R.boulderGeometry(28, 31.2, d), R.stoneGeometry(28, 34, d), R.ashGeometry(2.6, d), R.logGeometry(2.2, -0.49, d)];

  it('draws the same thing every time: same seed, same geometry', () => {
    const a = all(1);
    const b = all(1);
    a.forEach((g, i) => {
      expect(Array.from(g.getAttribute('position').array)).toEqual(Array.from(b[i].getAttribute('position').array));
      expect(Array.from(g.getAttribute('color').array)).toEqual(Array.from(b[i].getAttribute('color').array));
    });
  });

  it('is capped: at most 2,500 triangles, and no new draw call (the island meshes are re-shaped, never added)', () => {
    const { scene } = fresh();
    const before = meshCount(scene);
    const rock = R.createIslandRock(scene, R.rockDetail(null));
    expect(rock.swapped).toBeGreaterThanOrEqual(6);
    expect(rock.triangles).toBeGreaterThan(1500);
    expect(rock.triangles).toBeLessThanOrEqual(R.ROCK_CAPS.triangles);
    expect(R.ROCK_CAPS.newDrawCalls).toBe(0);
    expect(meshCount(scene)).toBeLessThanOrEqual(before); // the limb and the branch stub fold into the trunk and the log
    rock.dispose();
    expect(meshCount(scene)).toBe(before);
  });

  it('LOW draws at most half, LITE none', () => {
    const full = R.createIslandRock(fresh().scene, 1).triangles;
    const low = R.createIslandRock(fresh().scene, R.rockDetail({ name: 'low' })).triangles;
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    const lite = R.createIslandRock(fresh().scene, R.rockDetail({ name: 'lite' }));
    expect(lite.triangles).toBe(0);
    expect(lite.swapped).toBe(0);
    expect(R.rockDetail({ rung: 3 })).toBe(0.5);
    expect(R.rockDetail(null)).toBe(1);
  });

  it('stays in its zone: inside each old mesh footprint, tops at the perch heights, nothing moves, no collider added', () => {
    for (const detail of [1, 0.5]) {
      const { scene, isle } = fresh();
      const old = Object.fromEntries(NAMES.map((n) => [n, boxOf(scene.getObjectByName(n))]));
      const pos = Object.fromEntries(NAMES.map((n) => [n, scene.getObjectByName(n).position.toArray().join()]));
      const rock = R.createIslandRock(scene, detail);
      for (const n of NAMES) {
        const o = scene.getObjectByName(n);
        expect(o.position.toArray().join(), n).toBe(pos[n]);
        if (n === 'oldAsh') continue; // the crown is the old crown; the trunk is checked below
        const nu = boxOf(o);
        expect(nu.min.x, n).toBeGreaterThanOrEqual(old[n].min.x - 0.1);
        expect(nu.max.x, n).toBeLessThanOrEqual(old[n].max.x + 0.1);
        expect(nu.min.z, n).toBeGreaterThanOrEqual(old[n].min.z - 0.1);
        expect(nu.max.z, n).toBeLessThanOrEqual(old[n].max.z + 0.1);
        expect(nu.max.y, n).toBeLessThanOrEqual(old[n].max.y + 0.06);
      }
      // the tops a cat stands on: the Watch Rock's flat top, the boulders' tops, the stones' tops
      for (const [name, x, z] of [['watchRock', 38, 28], ['ashBoulder', 28, 31.2], ['watchRockStep', 37, 29]]) {
        const perch = isle.perches.find((p) => Math.hypot(p.x - x, p.z - z) < 0.01);
        const top = boxOf(scene.getObjectByName(name)).max.y;
        expect(top, name).toBeGreaterThanOrEqual(perch.y - 0.02);
        expect(top, name).toBeLessThanOrEqual(perch.y + 0.06);
      }
      const ringTop = boxOf(scene.getObjectByName('meetingRing')).max.y;
      expect(ringTop).toBeGreaterThanOrEqual(0.395);
      expect(ringTop).toBeLessThanOrEqual(0.41);
      // the trunk stays inside its collider (r 1.0)
      const ash = scene.getObjectByName('oldAsh');
      let maxR = 0;
      ash.traverse((m) => {
        if (!m.isMesh || !m.visible || m.position.y !== 0) return; // the trunk and limb mesh (the crown sits up at its own height)
        const p = m.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.9 && p.getZ(i) < 0.3) maxR = Math.max(maxR, Math.hypot(p.getX(i), p.getZ(i)) * ash.scale.x);
      });
      expect(maxR).toBeLessThanOrEqual(1.0 + 1e-6);
      expect(isle.colliders).toHaveLength(1 + 2 + 1 + 6); // the pass adds none: the ash, two boulders, the Watch Rock, six stones
      rock.dispose();
    }
  });

  it('keeps the limb the golden mouse sits out on: still in the tree frame, thin end out, top at 2.0 m and a hair', () => {
    const { scene } = fresh();
    const rock = R.createIslandRock(scene, 1);
    const ash = scene.getObjectByName('oldAsh');
    const s = ash.scale.x;
    let limbTop = -1;
    ash.traverse((m) => {
      if (!m.isMesh || !m.visible || m.position.y !== 0) return; // the trunk and limb mesh (the crown sits up at its own height)
      const p = m.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.9 / s) limbTop = Math.max(limbTop, p.getY(i) * s);
    });
    expect(limbTop).toBeGreaterThan(1.95);
    expect(limbTop).toBeLessThanOrEqual(2.2);
    rock.dispose();
  });

  it('adds no light and holds still: nothing moves with the clock, so reduced motion shows the same frame; dispose gives the old shapes back', () => {
    const { scene } = fresh();
    const was = geoIds(scene);
    const life = pinesLife({ scene, standFade: null, shafts: null, moments: [] })({ scene, reducedMotion: true, tier: null });
    let lights = 0;
    scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(geoIds(scene)).not.toEqual(was);
    scene.updateMatrixWorld(true);
    const frame = () => { const g = []; scene.traverse((m) => { if (m.isMesh) g.push(m.matrixWorld.toArray().join() + m.geometry.getAttribute('position').array.slice(0, 9).join() + m.visible); }); return g; };
    const f0 = frame();
    for (let i = 0; i < 40; i++) life.update(1 / 30, i / 30, { x: 28, z: 28 }, { position: { y: 0 } }, undefined);
    scene.updateMatrixWorld(true);
    expect(frame()).toEqual(f0);
    life.dispose();
    expect(geoIds(scene)).toEqual(was);
  });

  it('works on the merged tree a walk really has (the trunk, the limb and the log stub merged by mergeStaticProps)', async () => {
    const { mergeStaticProps } = await import('../src/render/mergeprops.js');
    const { scene } = fresh();
    mergeStaticProps(scene);
    const rock = R.createIslandRock(scene, 1);
    expect(rock.swapped).toBeGreaterThanOrEqual(6);
    expect(rock.triangles).toBeLessThanOrEqual(R.ROCK_CAPS.triangles);
    rock.dispose();
  });
});

describe('The Island: wild animals (islandanimals.js, the kit)', () => {
  it('places each animal 1 to 4 m from the walk, on dry island ground, clear of every solid thing', async () => {
    const A = await import('../src/world/islandanimals.js');
    expect(A.ISLAND_ANIMAL_PLACES.length).toBeGreaterThanOrEqual(2);
    expect(A.ISLAND_ANIMAL_PLACES.length).toBeLessThanOrEqual(3);
    for (const p of A.ISLAND_ANIMAL_PLACES) {
      const d = A.walkDist(p.x, p.z);
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(4);
      expect(A.islandAnimalFree(p.x, p.z)).toBe(true);
    }
  });
  it('builds within the caps: the triangle cap, at most two draw calls, LOW about half, LITE none', async () => {
    const A = await import('../src/world/islandanimals.js');
    const high = A.createIslandAnimals(new THREE.Scene(), { tier: { name: 'high', rung: 0 } });
    expect(high.triangles).toBeGreaterThan(0);
    expect(high.triangles).toBeLessThanOrEqual(A.ISLAND_ANIMALS_CAPS.triangles);
    expect(high.wild.info.drawCalls).toBeLessThanOrEqual(A.ISLAND_ANIMALS_CAPS.newDrawCalls);
    const low = A.createIslandAnimals(new THREE.Scene(), { tier: { name: 'low', rung: 3 } });
    expect(low.triangles).toBeLessThanOrEqual(Math.ceil(high.triangles / 2) + 1);
    const lite = A.createIslandAnimals(new THREE.Scene(), { tier: { name: 'lite', rung: 6 } });
    expect(lite.triangles).toBe(0);
    high.dispose(); low.dispose();
  });
  it('reduced motion holds one still frame, and dispose takes the animals away', async () => {
    const A = await import('../src/world/islandanimals.js');
    const scene = new THREE.Scene();
    const part = A.createIslandAnimals(scene, { reducedMotion: true, tier: { name: 'high', rung: 0 } });
    const frame = () => { const g = []; scene.updateMatrixWorld(true); scene.traverse((m) => { if (m.isMesh) g.push(m.matrixWorld.toArray().join()); }); return g; };
    const f0 = frame();
    for (let i = 0; i < 30; i++) part.update(1 / 30, i / 30, { x: 28, z: 28 });
    expect(frame()).toEqual(f0);
    part.dispose();
    expect(scene.children.includes(part.wild.object)).toBe(false);
  });
  it('draws from a seed only, never Math.random', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/islandanimals.js')).not.toMatch(/Math\.random/);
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
