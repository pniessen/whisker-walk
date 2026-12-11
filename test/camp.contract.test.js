// The Pines camp and the clan camps: the one contract for the camp bramble ring (campDressing), the den fade, the map's camp marks and CAMP_LOOKS
// (the test diet, steps 5 and 8; docs/test-diet.md). A new pass adds rows to the tables here, not a new test file.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

// addCamp gets the area's colliders as they stand when the world file calls
// it, not the finished list: the ring drawn in addCamp can only dodge what is
// already there. Record that list per area so the real-map test checks the
// ring addCamp will actually draw against every collider the finished map has.
const callTime = vi.hoisted(() => ({}));
vi.mock('../src/world/camp.js', async (importOriginal) => {
  const mod = await importOriginal();
  return {
    ...mod,
    addCamp: (scene, area, areaId) => {
      callTime[areaId] = area.colliders.map((c) => ({ ...c }));
      return mod.addCamp(scene, area, areaId);
    },
  };
});

const { campDressing, campLayout, CAMP_TURN, addCamp, CAMP_LOOKS, campLook, RING_CLUMP_TRIS, RING_LEAF_FIRST, RING_BERRY_TRIS, caneTris, HIGHROCK_TRIS, NEST_TRIS } = await import("../src/world/camp.js");
const { DISCS } = await import('../src/rivalclans.js');
const { roamHomes } = await import('../src/clancast.js');
const { clanWalkableFor } = await import('../src/world/clanground.js');
const { gorgeGround, WIDE_LEDGE_RECT, CAMP_DEN } = await import('../src/world/gorgeshape.js');

const CAMPS = ['woods', 'river', 'moor', 'pines'];
const WORLDS = {
  woods: () => import('../src/world/woods.js'),
  river: () => import('../src/world/river.js'),
  moor: () => import('../src/world/moor.js'),
  pines: () => import('../src/world/pines.js'),
};
const seatsOf = (L) => [L.seats.leader, L.seats.deputy, ...L.seats.elders, ...L.seats.kits];
const angleOff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

describe('campDressing (pure)', () => {
  it('is null where there is no camp', () => {
    for (const a of ['neighborhood', 'park', 'seaside', 'docks', 'den', 'island', '__proto__', 42, undefined]) {
      expect(campDressing(a), String(a)).toBeNull();
    }
  });

  it('is the same every call, and a fresh object each time', () => {
    for (const a of [...CAMPS, 'gorge']) {
      const one = campDressing(a);
      const two = campDressing(a);
      expect(two).toEqual(one);
      expect(two).not.toBe(one);
      expect(two.nests).not.toBe(one.nests);
      if (one.ring) expect(two.ring.clumps[0]).not.toBe(one.ring.clumps[0]);
    }
  });

  it('does not change campLayout', () => {
    for (const a of [...CAMPS, 'gorge']) {
      const before = campLayout(a);
      campDressing(a);
      expect(campLayout(a)).toEqual(before);
    }
  });

  it('rings each flat camp with clumps in two staggered rows, leaving one gap away from the den', () => {
    for (const a of CAMPS) {
      const { cx, cz, r } = DISCS[a];
      const D = campDressing(a);
      const RING_R = r - 0.6;
      expect(D.ring.r).toBeCloseTo(RING_R, 9);
      expect(angleOff(D.ring.gap.a, CAMP_TURN[a] + Math.PI)).toBeLessThan(1e-9);
      expect(D.ring.gap.half).toBe(0.33);
      // ~0.36 m of arc apiece round the ring less the gap
      const arc = (2 * Math.PI - 2 * D.ring.gap.half) * RING_R;
      expect(D.ring.clumps.length, a).toBeGreaterThanOrEqual(Math.floor(arc / 0.36) - 2);
      expect(D.ring.clumps.length, a).toBeLessThanOrEqual(Math.ceil(arc / 0.36) + 1);
      for (const c of D.ring.clumps) {
        const at = `${a} ${c.x.toFixed(2)},${c.z.toFixed(2)}`;
        const d = Math.hypot(c.x - cx, c.z - cz);
        // the row's 0.16 m in or out, and 0.06 m of jitter
        expect(Math.abs(d - RING_R), at).toBeLessThanOrEqual(0.22 + 1e-9);
        expect(Math.sign(d - RING_R), at).toBe(c.row ? 1 : -1);
        expect(angleOff(Math.atan2(c.z - cz, c.x - cx), D.ring.gap.a), at).toBeGreaterThan(D.ring.gap.half);
        expect(c.s, at).toBeGreaterThanOrEqual(0.8);
        expect(c.s, at).toBeLessThanOrEqual(1.2);
        expect(c.h, at).toBeGreaterThanOrEqual(0.55);
        expect(c.h, at).toBeLessThanOrEqual(c.gate ? 0.95 : 0.8);
        expect(Number.isFinite(c.rot), at).toBe(true);
      }
    }
  });

  it('the ring is a continuous two-row wall', () => {
    for (const a of CAMPS) {
      const { cx, cz } = DISCS[a];
      const L = campLayout(a);
      const D = campDressing(a);
      // round the ring from one gap edge to the other
      const from = (c) => {
        const t = Math.atan2(c.z - cz, c.x - cx) - D.ring.gap.a;
        return ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      };
      const cs = [...D.ring.clumps].sort((p, q) => from(p) - from(q));
      // no clump dropped on an empty map: every seat and the den and rock
      // are well inside the ring
      const arc = (2 * Math.PI - 2 * D.ring.gap.half) * D.ring.r;
      expect(cs.length, a).toBe(Math.round(arc / 0.36));
      for (const c of cs) {
        for (const s of seatsOf(L)) expect(dist(c, s)).toBeGreaterThanOrEqual(0.5);
      }
      for (let i = 0; i < cs.length; i++) {
        expect(cs[i].row, `${a} ${i}`).toBe(i % 2);
        expect(cs[i].gate, `${a} ${i}`).toBe(i === 0 || i === cs.length - 1);
      }
      for (let i = 1; i < cs.length; i++) {
        const p = cs[i - 1];
        const q = cs[i];
        // a slot's step along the ring, rows 0.32 m apart across it: within
        // the 0.6 m a bramble strand bridges, so every neighbour is joined
        expect((from(q) - from(p)) * D.ring.r, `${a} ${i} along`).toBeLessThanOrEqual(0.45);
        expect(dist(p, q), `${a} ${i}`).toBeLessThanOrEqual(0.6);
      }
    }
  });

  it('keeps every clump 0.5 m or more from every seat and from the den and rock edges', () => {
    for (const a of CAMPS) {
      const L = campLayout(a);
      for (const c of campDressing(a).ring.clumps) {
        for (const s of seatsOf(L)) expect(dist(c, s)).toBeGreaterThanOrEqual(0.5);
        for (const p of [L.den, L.rock]) expect(dist(c, p) - p.r).toBeGreaterThanOrEqual(0.5);
      }
    }
  });

  it('drops the clumps a collider on the ring overlaps, and only those', () => {
    for (const a of CAMPS) {
      const { cx, cz } = DISCS[a];
      const free = campDressing(a);
      const pick = free.ring.clumps[Math.floor(free.ring.clumps.length / 2)];
      const post = { x: pick.x, z: pick.z, r: 0.4 };
      const D = campDressing(a, [post]);
      const dropped = free.ring.clumps.filter((c) => !D.ring.clumps.some((k) => k.x === c.x && k.z === c.z));
      expect(dropped.length, a).toBeGreaterThan(0);
      for (const c of D.ring.clumps) expect(dist(c, post)).toBeGreaterThanOrEqual(post.r + 0.25);
      for (const c of dropped) expect(dist(c, post)).toBeLessThan(post.r + 0.37);
      // the clumps that stay are the very same clumps: a collider never shifts the rest
      for (const c of D.ring.clumps) expect(free.ring.clumps).toContainEqual(c);
      // a collider far off changes nothing
      expect(campDressing(a, [{ x: cx + 40, z: cz, r: 2 }])).toEqual(free);
    }
  });

  it('keeps the clumps where they were before the canes (pinned: the woods camp\'s first clump)', () => {
    const c = campDressing('woods').ring.clumps[0];
    expect(c.x).toBeCloseTo(6.136697890743825, 9);
    expect(c.z).toBeCloseTo(-46.25797754581596, 9);
    expect(c.s).toBeCloseTo(0.9502911537885665, 9);
    expect(c.h).toBeCloseTo(0.7534708831517491, 9);
    expect(c.rot).toBeCloseTo(5.0095855002469465, 9);
    expect(campDressing('woods').ring.clumps.length).toBeLessThanOrEqual(84);
  });

  // A cane point's keep rules (polish-camps4 Task 3): near a kept clump, off
  // every seat, off the den's, the rock's and every collider's edge, and
  // outside the gap.
  // `placed`: the clumps before a collider dropped any (the canes' height cap)
  const checkCanes = (a, D, cols = [], placed = D.ring.clumps) => {
    const { cx, cz } = DISCS[a];
    const L = campLayout(a);
    for (const cane of D.ring.canes) {
      expect(cane.length, a).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < cane.length; i++) {
        const p = cane[i];
        const at = `${a} ${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
        for (const k of ['x', 'y', 'z', 'w']) expect(Number.isFinite(p[k]), at).toBe(true);
        expect(D.ring.clumps.some((c) => dist(p, c) <= 0.45), `${at} near a clump`).toBe(true);
        for (const s of seatsOf(L)) expect(dist(p, s), `${at} seat`).toBeGreaterThanOrEqual(0.4);
        for (const k of [L.den, L.rock, ...cols]) expect(dist(p, k) - k.r, `${at} edge`).toBeGreaterThanOrEqual(0.25);
        expect(angleOff(Math.atan2(p.z - cz, p.x - cx), D.ring.gap.a), `${at} gap`).toBeGreaterThan(D.ring.gap.half);
        // the tube tapers 0.03 -> 0.014 and stays between the ground and 1 m
        expect(p.w, at).toBeGreaterThanOrEqual(0.014 - 1e-9);
        expect(p.w, at).toBeLessThanOrEqual(0.03 + 1e-9);
        // it lies over the mounds: never more than 0.1 m above the tallest
        // clump within 0.45 m
        const top = Math.max(...placed.filter((c) => dist(p, c) <= 0.45).map((c) => c.h));
        expect(p.y, `${at} over the mounds`).toBeLessThanOrEqual(top + 0.1 + 1e-9);
        expect(p.y - p.w, at).toBeGreaterThanOrEqual(0);
        expect(p.y + p.w, at).toBeLessThanOrEqual(1.0);
        // points every ~0.4 m along the ground, arching gently: no step
        // climbs or falls more than 0.45 times its run
        if (i > 0) {
          const q = cane[i - 1];
          expect(Math.hypot(p.x - q.x, p.z - q.z), at).toBeLessThanOrEqual(0.5);
          expect(Math.abs(p.y - q.y), `${at} slope`).toBeLessThanOrEqual(0.45 * Math.hypot(p.x - q.x, p.z - q.z) + 1e-9);
          expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), at).toBeLessThanOrEqual(0.8);
        }
      }
    }
  };

  it('weaves bramble canes along the ring: arching over the lumps, across both rows', () => {
    for (const a of CAMPS) {
      const { cx, cz } = DISCS[a];
      const D = campDressing(a);
      expect(Array.isArray(D.ring.canes), a).toBe(true);
      expect(D.ring.canes.length, a).toBeGreaterThanOrEqual(4);
      checkCanes(a, D);
      const pts = D.ring.canes.flat();
      // they arch up over the lumps (polish-brambles: over the mounds' tops)
      // and come down into them (their feet hidden in the leaves)
      expect(Math.max(...pts.map((p) => p.y)), a).toBeGreaterThanOrEqual(0.7);
      expect(Math.min(...pts.map((p) => p.y)), a).toBeLessThanOrEqual(0.3);
      // they weave in and out across the two rows
      const rad = pts.map((p) => Math.hypot(p.x - cx, p.z - cz) - D.ring.r);
      expect(Math.min(...rad), a).toBeLessThan(-0.1);
      expect(Math.max(...rad), a).toBeGreaterThan(0.1);
      // they reach most of the way round
      const arc = (2 * Math.PI - 2 * D.ring.gap.half) * D.ring.r;
      expect(pts.length * 0.4, a).toBeGreaterThan(1.5 * arc);
    }
  });

  it('a collider on the ring breaks the canes there too, and moves nothing else', () => {
    for (const a of CAMPS) {
      const free = campDressing(a);
      const pick = free.ring.clumps[Math.floor(free.ring.clumps.length / 2)];
      const post = { x: pick.x, z: pick.z, r: 0.4 };
      const D = campDressing(a, [post]);
      checkCanes(a, D, [post], free.ring.clumps);
      // every point that stays is one the free camp had
      const key = (p) => `${p.x},${p.y},${p.z},${p.w}`;
      const had = new Set(free.ring.canes.flat().map(key));
      for (const p of D.ring.canes.flat()) expect(had.has(key(p)), a).toBe(true);
    }
  });

  it('clears a sandy floor inside the ring, and lays a nest under every elder and kit', () => {
    for (const a of CAMPS) {
      const { cx, cz } = DISCS[a];
      const L = campLayout(a);
      const D = campDressing(a);
      expect(D.clearing).toEqual({ x: cx, z: cz, r: D.ring.r - 0.7 });
      expect(D.clearing.r).toBeLessThan(D.ring.r);
      expect(D.nests).toEqual([...L.seats.elders, ...L.seats.kits].map((s) => ({ x: s.x, z: s.z, r: 0.4 })));
    }
  });

  it('puts the fresh-kill pile beside the rock, on the centre side, clear of every seat and the den', () => {
    for (const a of CAMPS) {
      const { cx, cz } = DISCS[a];
      const L = campLayout(a);
      const { kill } = campDressing(a);
      for (const s of seatsOf(L)) expect(dist(kill, s), `${a} seat`).toBeGreaterThanOrEqual(0.6);
      for (const p of [L.den, L.rock]) expect(dist(kill, p) - p.r, a).toBeGreaterThanOrEqual(0.3);
      expect(dist(kill, L.rock), `${a} beside the rock`).toBeLessThanOrEqual(1.6);
      const toCentre = Math.atan2(cz - L.rock.z, cx - L.rock.x);
      expect(angleOff(Math.atan2(kill.z - L.rock.z, kill.x - L.rock.x), toCentre), `${a} centre side`).toBeLessThan(Math.PI / 2);
    }
  });
});

describe('campDressing on the real maps', () => {
  const built = {};
  const buildAll = async () => {
    for (const a of CAMPS) {
      if (!built[a]) built[a] = (await WORLDS[a]()).build(new THREE.Scene());
    }
  };

  it('addCamp is called with the colliders the world file has so far', async () => {
    await buildAll();
    for (const a of CAMPS) expect(Array.isArray(callTime[a]), a).toBe(true);
  }, 120_000);

  it('no clump the camp draws meets any collider of the built map', async () => {
    await buildAll();
    for (const a of CAMPS) {
      const D = campDressing(a, callTime[a]);
      for (const c of D.ring.clumps) {
        for (const k of built[a].colliders) {
          expect(dist(c, k), `${a} clump ${c.x.toFixed(2)},${c.z.toFixed(2)} vs ${k.x},${k.z} r${k.r}`).toBeGreaterThanOrEqual(k.r + 0.25);
        }
      }
      // nor does a bramble cane
      for (const p of D.ring.canes.flat()) {
        for (const k of built[a].colliders) {
          expect(dist(p, k) - k.r, `${a} cane ${p.x.toFixed(2)},${p.z.toFixed(2)} vs ${k.x},${k.z} r${k.r}`).toBeGreaterThanOrEqual(0.25);
        }
      }
      // the pile is not in a collider either
      for (const k of built[a].colliders) expect(dist(D.kill, k) - k.r, `${a} pile`).toBeGreaterThanOrEqual(0.3);
    }
  }, 120_000);

  it('no clump is within 0.5 m of a roaming home', async () => {
    await buildAll();
    for (const a of CAMPS) {
      const homes = roamHomes(a, built[a], clanWalkableFor(built[a], a));
      expect(homes.length, a).toBeGreaterThan(0);
      for (const c of campDressing(a, callTime[a]).ring.clumps) {
        for (const h of homes) expect(dist(c, h), a).toBeGreaterThanOrEqual(0.5);
      }
    }
  }, 120_000);
});

describe('campDressing in the Gorge', () => {
  const inRect = (r, p) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ;

  it('has no ring and no clearing: the ledge is the camp', () => {
    const D = campDressing('gorge');
    expect(D.ring).toBeNull();
    expect(D.clearing).toBeNull();
  });

  it('lays a nest under every elder and kit, in the den', () => {
    const L = campLayout('gorge');
    const D = campDressing('gorge');
    expect(D.nests).toEqual([...L.seats.elders, ...L.seats.kits].map((s) => ({ x: s.x, z: s.z, r: 0.4 })));
    for (const n of D.nests) expect(inRect(CAMP_DEN, n)).toBe(true);
  });

  it('puts the fresh-kill pile on the Wide Ledge, at the seats\' level, clear of every seat and the rock', () => {
    const L = campLayout('gorge');
    const { kill } = campDressing('gorge');
    const ground = gorgeGround();
    expect(inRect(WIDE_LEDGE_RECT, kill)).toBe(true);
    expect(inRect(CAMP_DEN, kill)).toBe(false);
    expect(ground.y(kill.x, kill.z)).toBe(ground.y(L.seats.deputy.x, L.seats.deputy.z));
    expect(ground.y(kill.x, kill.z)).toBe(8);
    // flat under the whole pile
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2;
      expect(ground.y(kill.x + Math.cos(t) * 0.35, kill.z + Math.sin(t) * 0.35)).toBe(8);
    }
    for (const s of seatsOf(L)) expect(dist(kill, s)).toBeGreaterThanOrEqual(0.6);
    expect(dist(kill, L.rock) - L.rock.r).toBeGreaterThanOrEqual(0.6);
  });
});

const { ROCK } = await import('../src/placestory/longdry/pinesground.js');
const { createTreeFade, findFadeOccluders } = await import('../src/treefade.js');
const { CLAN_COLOURS } = await import('../src/clancast.js');
const { LAND } = await import('../src/territories.js');
const { CAMP_MARK } = await import('../src/ui/territorymap.js');

const ALL = [...CAMPS, 'gorge'];

// position.count of each camp geometry, recorded on the code before
// polish-camps3 (addCamp into a fresh Scene, { colliders: [] }; the Gorge with
// its ground). The clearing is 57 since polish-camps4 (two-ring fading disc; was 30).
// The rock is 3 * HIGHROCK_TRIS since polish-camps5 (the layered, mossy
// Highrock; was 348, 116 triangles). The nests are 1620 since polish-camps6
// (6 x 90 triangles: the moss cup and its bracken fronds; was 1260, 6 x 70,
// the polish-camps5 dome).
const BASE_VERTS = {
  woods: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  river: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  moor: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  pines: { campDen: 3474, campRock: 3 * HIGHROCK_TRIS, campNests: 1620, campClearing: 57 },
  gorge: { campBedding: 1620, campRock: 3 * HIGHROCK_TRIS },
};

const built = new Map(); // each camp is built once; the rows below only read it
const build = (a) => {
  if (!built.has(a)) {
    const scene = new THREE.Scene();
    addCamp(scene, a === 'gorge' ? { colliders: [], ground: gorgeGround() } : { colliders: [] }, a);
    built.set(a, scene);
  }
  return built.get(a);
};
const distinct = (xs) => new Set(xs).size === xs.length;
const lin = (hex) => new THREE.Color(hex);
const sameColor = (col, i, c) => Math.abs(col.getX(i) - c.r) < 1e-6
  && Math.abs(col.getY(i) - c.g) < 1e-6 && Math.abs(col.getZ(i) - c.b) < 1e-6;

describe('CAMP_LOOKS', () => {
  it('every clan camp has its own look', () => {
    expect(Object.isFrozen(CAMP_LOOKS)).toBe(true);
    for (const a of ALL) {
      const L = CAMP_LOOKS[a];
      expect(L, a).toBeDefined();
      expect(campLook(a)).toBe(L);
      for (const k of ['ring', 'den', 'floor', 'nest']) expect(L[k], `${a} ${k}`).toBeDefined();
      expect(Number.isInteger(L.rock)).toBe(true);
      expect(['sand', 'gravel', 'grass']).toContain(L.floor.surface);
    }
    expect(distinct(CAMPS.map((a) => CAMP_LOOKS[a].floor.color))).toBe(true);
    expect(distinct(ALL.map((a) => CAMP_LOOKS[a].rock))).toBe(true);
    expect(distinct(CAMPS.map((a) => CAMP_LOOKS[a].ring.greens[0]))).toBe(true);
    expect(campLook('legacy-x')).toEqual(CAMP_LOOKS.woods);
    expect(campLook(undefined)).toEqual(CAMP_LOOKS.woods);
    expect(campLook('__proto__')).toEqual(CAMP_LOOKS.woods);
  });

  it('addCamp paints the floor and the rock in the clan\'s colours', () => {
    for (const a of CAMPS) {
      const scene = build(a);
      const look = CAMP_LOOKS[a];
      const clearing = scene.getObjectByName('campClearing');
      for (const m of [clearing.material].flat()) {
        expect(m.color.getHex(), a).toBe(look.floor.color);
        expect(m.map?.name, a).toBe(`surface:${look.floor.surface}`);
      }
      expect(scene.getObjectByName('campRock').material.color.getHex(), a).toBe(look.rock);
    }
    expect(CAMP_LOOKS.river.floor.surface).toBe('gravel');
    expect(build('gorge').getObjectByName('campRock').material.color.getHex()).toBe(0xb8825a);
  }, 120_000);

  it('the ring carries the clan\'s specks as whole facets', () => {
    for (const a of CAMPS) {
      const look = CAMP_LOOKS[a];
      const col = build(a).getObjectByName('campRing').geometry.attributes.color;
      const tris = col.count / 3;
      // clump triangles (RING_CLUMP_TRIS a clump) come first in the merged ring,
      // the canes' after them
      const clumpTris = RING_CLUMP_TRIS * campDressing(a, []).ring.clumps.length;
      expect(tris, a).toBeGreaterThan(clumpTris);
      const specks = look.ring.specks.map(([hex, share]) => ({ c: lin(hex), share, n: 0 }));
      for (let t = 0; t < tris; t++) {
        for (const s of specks) {
          const hits = [0, 1, 2].filter((k) => sameColor(col, t * 3 + k, s.c)).length;
          expect(hits === 0 || hits === 3, `${a} tri ${t}: ${hits} speck corners`).toBe(true);
          if (hits === 3) {
            expect(t, `${a} speck on a cane triangle`).toBeLessThan(clumpTris);
            s.n++;
          }
        }
      }
      for (const s of specks) {
        expect(s.n, `${a} ${s.c.getHexString()}`).toBeGreaterThanOrEqual(1);
        expect(s.n / clumpTris, `${a} ${s.c.getHexString()}`).toBeLessThanOrEqual(1.5 * s.share);
      }
    }
  }, 120_000);

  it('each fruiting clump carries berries in the clan\'s fruit colours, the rest green buds', () => {
    // a corner whose colour is `base` times one factor in [lo, hi]
    const scaledAt = (col, i, base, lo, hi) => {
      const k = [col.getX(i) / base.r, col.getY(i) / base.g, col.getZ(i) / base.b];
      return k.every((v) => v >= lo - 1e-4 && v <= hi + 1e-4 && Math.abs(v - k[0]) < 1e-3);
    };
    for (const a of CAMPS) {
      const look = CAMP_LOOKS[a];
      const fruits = look.ring.fruit.map(([hex]) => lin(hex));
      // a clump out of fruit: its berries are buds, one of its greens × 0.7
      const buds = look.ring.greens.map((hex) => lin(hex).multiplyScalar(0.7));
      const col = build(a).getObjectByName('campRing').geometry.attributes.color;
      const n = campDressing(a, []).ring.clumps.length;
      let fruiting = 0;
      for (let c = 0; c < n; c++) {
        // the berries are the last RING_BERRY_TRIS triangles of each clump's
        const first = (c + 1) * RING_CLUMP_TRIS - RING_BERRY_TRIS;
        const verts = [];
        for (let v = first * 3; v < (first + RING_BERRY_TRIS) * 3; v++) verts.push(v);
        const fruit = verts.every((v) => fruits.some((f) => scaledAt(col, v, f, 0.9, 1.1)));
        const bud = buds.some((b) => verts.every((v) => sameColor(col, v, b)));
        expect(fruit !== bud, `${a} clump ${c}: fruit ${fruit}, bud ${bud}`).toBe(true);
        if (fruit) fruiting++;
      }
      expect(Math.abs(fruiting / n - look.ring.fruitShare), `${a} ${fruiting}/${n}`).toBeLessThanOrEqual(0.15);
    }
  }, 120_000);

  // polish-camps5: rounder berries and softly shaded crown lumps
  it('berries are at least 0.06 m across', () => {
    for (const a of CAMPS) {
      const pos = build(a).getObjectByName('campRing').geometry.attributes.position;
      const n = campDressing(a, []).ring.clumps.length;
      const vs = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => new THREE.Vector3());
      for (let c = 0; c < n; c++) {
        const first = ((c + 1) * RING_CLUMP_TRIS - RING_BERRY_TRIS) * 3;
        for (let b = 0; b < 3; b++) {
          for (let k = 0; k < 9; k++) vs[k].fromBufferAttribute(pos, first + b * 9 + k);
          let far = 0;
          for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) far = Math.max(far, vs[i].distanceTo(vs[j]));
          expect(far, `${a} clump ${c} berry ${b}`).toBeGreaterThanOrEqual(0.06);
        }
      }
    }
  }, 120_000);

  it('crown lump normals point away from their lump\'s centre', () => {
    const g = new THREE.Vector3();
    const v = new THREE.Vector3();
    const nv = new THREE.Vector3();
    for (const a of CAMPS) {
      const geo = build(a).getObjectByName('campRing').geometry;
      const pos = geo.attributes.position;
      const nor = geo.attributes.normal;
      const n = campDressing(a, []).ring.clumps.length;
      for (let c = 0; c < n; c++) {
        for (let k = 0; k < 3; k++) {
          const first = (c * RING_CLUMP_TRIS + 20 + k * 8) * 3;
          g.set(0, 0, 0);
          for (let i = 0; i < 24; i++) g.add(v.fromBufferAttribute(pos, first + i));
          g.multiplyScalar(1 / 24);
          for (let i = 0; i < 24; i++) {
            v.fromBufferAttribute(pos, first + i).sub(g).normalize();
            nv.fromBufferAttribute(nor, first + i);
            expect(nv.dot(v), `${a} clump ${c} lump ${k} vertex ${i}`).toBeGreaterThan(Math.cos(Math.PI / 3));
          }
        }
      }
    }
  }, 120_000);

  it('leaf cards face outward', () => {
    const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    for (const a of CAMPS) {
      const pos = build(a).getObjectByName('campRing').geometry.attributes.position;
      const cs = campDressing(a, []).ring.clumps;
      cs.forEach((c, ci) => {
        // after the core (20) and the crowns (24): nine one-triangle leaves (polish-campring)
        for (let l = 0; l < 9; l++) {
          const t = ci * RING_CLUMP_TRIS + RING_LEAF_FIRST + l;
          for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, t * 3 + k);
          const n = e1.subVectors(p[1], p[0]).cross(e2.subVectors(p[2], p[0]));
          const mx = (p[0].x + p[1].x + p[2].x) / 3 - c.x;
          const my = (p[0].y + p[1].y + p[2].y) / 3;
          const mz = (p[0].z + p[1].z + p[2].z) / 3 - c.z;
          expect(n.x * mx + n.y * my + n.z * mz, `${a} clump ${ci} leaf ${l}`).toBeGreaterThan(0);
        }
      });
    }
  }, 120_000);

  // polish-camps5: a low moss dome with bracken fronds round it; polish-camps6
  // made it a cup: a raised rim round a dark hollow
  it('each nest is a moss cup with a bracken rim, 90 triangles', () => {
    for (const a of ALL) {
      const scene = build(a);
      const nests = scene.getObjectByName(a === 'gorge' ? 'campBedding' : 'campNests');
      const pos = nests.geometry.attributes.position;
      const col = nests.geometry.attributes.color;
      const centres = a === 'gorge' ? null : campDressing(a, []).nests;
      const per = pos.count / 6;
      expect(NEST_TRIS, a).toBe(90);
      expect(per / 3, a).toBe(NEST_TRIS);
      const brk = lin(CAMP_LOOKS[a].nest.bracken);
      let bracken = false;
      for (let i = 0; i < pos.count; i++) {
        const k = [col.getX(i) / brk.r, col.getY(i) / brk.g, col.getZ(i) / brk.b];
        if (k.every((v) => v >= 0.85 - 1e-4 && v <= 1.1 + 1e-4 && Math.abs(v - k[0]) < 1e-3)) bracken = true;
      }
      expect(bracken, `${a} bracken`).toBe(true);
      for (let n = 0; n < 6; n++) {
        const lo = n * per;
        let cx = 0; let cz = 0; let minY = Infinity;
        for (let i = lo; i < lo + per; i++) { cx += pos.getX(i); cz += pos.getZ(i); minY = Math.min(minY, pos.getY(i)); }
        cx /= per; cz /= per;
        if (centres) { // flat camps: the dressing's own spot
          const c = centres.reduce((b, q) => (Math.hypot(q.x - cx, q.z - cz) < Math.hypot(b.x - cx, b.z - cz) ? q : b));
          cx = c.x; cz = c.z;
        }
        // every face turned up to the game camera (FrontSide): the 70 cup
        // faces and the 20 frond faces all have a geometric normal with y > 0
        const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        const e1 = new THREE.Vector3(); const e2 = new THREE.Vector3();
        let down = '';
        for (let t = 0; t < NEST_TRIS; t++) {
          for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, lo + t * 3 + k);
          const nrm = e1.subVectors(p[1], p[0]).cross(e2.subVectors(p[2], p[0]));
          if (!(nrm.y > 0) && !down) down = `${a} nest ${n} ${t < 70 ? 'cup' : 'frond'} face ${t} normal y ${nrm.y}`;
        }
        expect(down, `${a} nest ${n} faces up`).toBe('');
        const top = a === 'gorge' ? 0.5 : 1; // the ledge's pressed nests
        for (let i = lo; i < lo + per; i++) {
          const d = Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz);
          const h = pos.getY(i) - minY;
          expect(d, `${a} reach`).toBeLessThanOrEqual(0.35 + 0.12 + 0.03);
          expect(h, `${a} height`).toBeLessThanOrEqual(0.16 * top + 1e-4);
          if (d < 0.2) expect(h, `${a} middle`).toBeLessThanOrEqual(0.06 * top + 1e-4);
        }
        // a cup: the rim stands above the hollow, and the hollow is darker
        let rimY = -Infinity; let midY = 0; let midN = 0; let midL = 0; let rimL = 0; let rimN = 0;
        const lum = (i) => 0.2126 * col.getX(i) + 0.7152 * col.getY(i) + 0.0722 * col.getZ(i);
        for (let i = lo; i < lo + NEST_TRIS * 3 - 60; i++) { // the cup's corners, not the fronds'
          const d = Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz);
          if (d < 0.16) { midY += pos.getY(i); midL += lum(i); midN++; }
          if (d > 0.29 && d < 0.35) { rimY = Math.max(rimY, pos.getY(i)); rimL += lum(i); rimN++; }
        }
        expect(rimY - midY / midN, `${a} nest ${n} cup`).toBeGreaterThan(0.07 * top);
        expect(midL / midN, `${a} nest ${n} hollow`).toBeLessThan(0.7 * rimL / rimN);
      }
    }
  }, 120_000);

  it('the den and the nests take the clan\'s colours', () => {
    const denCols = {};
    for (const a of ALL) {
      const scene = build(a);
      if (a !== 'gorge') denCols[a] = Array.from(scene.getObjectByName('campDen').geometry.attributes.color.array);
      const nests = scene.getObjectByName(a === 'gorge' ? 'campBedding' : 'campNests');
      const col = nests.geometry.attributes.color;
      const moss = lin(CAMP_LOOKS[a].nest.moss);
      let found = false;
      for (let i = 0; i < col.count && !found; i++) {
        const k = [col.getX(i) / moss.r, col.getY(i) / moss.g, col.getZ(i) / moss.b];
        found = k.every((v) => v >= 0.8 - 1e-4 && v <= 1.15 + 1e-4 && Math.abs(v - k[0]) < 1e-3);
      }
      expect(found, a).toBe(true);
    }
    for (let i = 0; i < CAMPS.length; i++) {
      for (let j = i + 1; j < CAMPS.length; j++) {
        expect(denCols[CAMPS[i]], `${CAMPS[i]}/${CAMPS[j]}`).not.toEqual(denCols[CAMPS[j]]);
      }
    }
  }, 120_000);

  it('the ring canes and the den frame take the clan\'s colours', () => {
    // some vertex whose colour is `base` times one factor in [lo, hi]
    const scaled = (col, base, lo, hi) => {
      for (let i = 0; i < col.count; i++) {
        const k = [col.getX(i) / base.r, col.getY(i) / base.g, col.getZ(i) / base.b];
        if (k.every((v) => v >= lo - 1e-4 && v <= hi + 1e-4 && Math.abs(v - k[0]) < 1e-3)) return true;
      }
      return false;
    };
    const rings = {};
    for (const a of CAMPS) {
      const scene = build(a);
      const look = CAMP_LOOKS[a];
      const ring = scene.getObjectByName('campRing').geometry.attributes.color;
      rings[a] = Array.from(ring.array);
      expect(scaled(ring, lin(look.ring.strand), 0.85, 1.15), `${a} cane`).toBe(true);
      const den = scene.getObjectByName('campDen').geometry.attributes.color;
      expect(scaled(den, lin(look.den.frame), 0.8, 1.2), `${a} den frame`).toBe(true);
    }
    expect(rings.woods).not.toEqual(rings.pines);
  }, 120_000);

  it('no new vertices', () => {
    for (const a of ALL) {
      const scene = build(a);
      // the ring: RING_CLUMP_TRIS triangles a clump and caneTris a cane (6 a
      // segment, 3 a thorn; polish-brambles), no more than 19,500 vertices (polish-campring: +3 leaf cards a clump; was 18,600)
      if (a !== 'gorge') {
        const { clumps, canes } = campDressing(a, []).ring;
        const caneT = canes.reduce((n, c) => n + caneTris(c), 0);
        const ring = scene.getObjectByName('campRing').geometry.attributes.position.count;
        expect(ring, `${a} campRing`).toBe(3 * (RING_CLUMP_TRIS * clumps.length + caneT));
        expect(ring, `${a} campRing`).toBeLessThanOrEqual(19500);
      }
      for (const [name, n] of Object.entries(BASE_VERTS[a])) {
        expect(scene.getObjectByName(name).geometry.attributes.position.count, `${a} ${name}`).toBe(n);
      }
    }
  }, 120_000);

  it('the same camp twice is the same colours', () => {
    const a = build('moor').getObjectByName('campRing').geometry.attributes.color.array;
    const sc = new THREE.Scene();
    addCamp(sc, { colliders: [] }, 'moor');
    const b = sc.getObjectByName('campRing').geometry.attributes.color.array;
    expect(Array.from(a)).toEqual(Array.from(b));
  }, 120_000);
});

// ---------- the den and the camera (was campdenfade.test.js) ----------
function pinesScene() {
  const scene = new THREE.Scene();
  addCamp(scene, { colliders: [] }, 'pines');
  return scene;
}

describe('the Pines camp den and the camera', () => {
  it('is tagged for the camera fade, placed at the den, with its mesh still drawn at the den', () => {
    const scene = pinesScene();
    const L = campLayout('pines');
    const entries = findFadeOccluders(scene);
    const e = entries.find((q) => q.obj.name === 'campDen');
    expect(e).toBeTruthy();
    expect(Math.hypot(e.x - L.den.x, e.z - L.den.z)).toBeLessThan(1e-6);
    const box = new THREE.Box3().setFromObject(e.obj);
    expect(Math.abs((box.min.x + box.max.x) / 2 - L.den.x)).toBeLessThan(0.3);
    expect(Math.abs((box.min.z + box.max.z) / 2 - L.den.z)).toBeLessThan(0.3);
    expect(e.top).toBeGreaterThan(L.den.r * 0.8);
  });

  it('lies on the camera line behind the kittens\' rock, and fades there', () => {
    const scene = pinesScene();
    const L = campLayout('pines');
    // the den is within a cat-length of the rock's south side line (x), 2 m behind the rock
    expect(Math.abs(L.den.x - ROCK.x)).toBeLessThan(0.5);
    expect(L.den.z - ROCK.z).toBeGreaterThan(1.5);
    const fade = createTreeFade(findFadeOccluders(scene));
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
    cam.position.set(ROCK.x, 0.9, L.den.z + 1.4); // low, south of the den, looking north at the rock
    fade.update(1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z });
    const den = scene.getObjectByName('campDen');
    expect(fade.faded().has(den)).toBe(true);
  });
});

describe('the den and the real follow camera at the kittens\' rock (390 x 844)', () => {
  it('is faded, from every heading and zoom, while it would fill the lower screen', async () => {
    const { createPlayer } = await import('../src/player.js');
    const scene = pinesScene();
    const den = scene.getObjectByName('campDen');
    const fade = createTreeFade(findFadeOccluders(scene));
    const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    const player = createPlayer(camera, { addEventListener() {} }, { headless: true });
    const cat = new THREE.Group();
    cat.position.set(ROCK.x, 0.155, ROCK.z);
    player.setAvatar(cat, 3.5);
    const pos = den.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (const zoom of [0.5, 1, 1.5]) for (const yaw of [0, 0.5, -0.5, 1.5, 3.14]) {
      player.setViewYaw(yaw);
      player.setCameraZoom(zoom, { instant: true });
      player.enable();
      for (let i = 0; i < 5; i++) player.update(1 / 60, [], { minX: -999, maxX: 999, minZ: -999, maxZ: 999 }, []);
      camera.updateMatrixWorld(true);
      let low = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(den.matrixWorld).project(camera);
        if (v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && v.y < -0.2) low++;
      }
      for (let i = 0; i < 20; i++) fade.update(0.1, camera, { x: ROCK.x, y: 0.35, z: ROCK.z });
      // either it does not reach the bottom 40% of the screen, or it is faded
      expect(low === 0 || fade.faded().has(den), `zoom ${zoom} yaw ${yaw}`).toBe(true);
    }
  });

  it('comes back when she leaves', () => {
    const scene = pinesScene();
    const den = scene.getObjectByName('campDen');
    const fade = createTreeFade(findFadeOccluders(scene));
    const cam = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    cam.position.set(ROCK.x, 3, ROCK.z + 4.4);
    fade.update(1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z });
    expect(fade.faded().has(den)).toBe(true);
    cam.position.set(ROCK.x, 3, ROCK.z - 20);
    for (let i = 0; i < 10; i++) fade.update(0.1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z - 15 });
    expect(fade.faded().has(den)).toBe(false);
  });
});

// ---------- the camp marks on the territory map (was campmarks.test.js) ----------
function lum(hex) {
  const v = parseInt(hex.slice(1), 16);
  const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('camp marks on the territory map', () => {
  for (const [clan, colour] of Object.entries(CLAN_COLOURS)) {
    it(`${clan}'s dome (${colour}) stands out from its badge`, () => {
      expect(contrast(colour, CAMP_MARK.badge)).toBeGreaterThanOrEqual(3);
    });
    it(`${clan}'s badge edge stands out from its own land (${LAND[clan]})`, () => {
      expect(contrast(CAMP_MARK.edge, LAND[clan])).toBeGreaterThanOrEqual(3);
    });
    it(`the mine and ally rings have an edge that reads on ${clan}'s land`, () => {
      expect(contrast(CAMP_MARK.ringEdge, LAND[clan])).toBeGreaterThanOrEqual(3);
      // and the gold and white rings themselves read against that edge
      expect(contrast(CAMP_MARK.mine, CAMP_MARK.ringEdge)).toBeGreaterThanOrEqual(3);
      expect(contrast(CAMP_MARK.ally, CAMP_MARK.ringEdge)).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('camp mark markup', async () => {
  const { renderWorldMapHtml } = await import('../src/ui/territorymap.js');
  const { WORLD, COAST } = await import('../src/worldmap.js');
  it('draws ring edge, ring, badge, then the dome, in that order', () => {
    // A hand-built model region is enough: campHtml only reads r.camp.
    const html = renderWorldMapHtml({
      world: WORLD, coast: COAST, gateways: [],
      regions: [{ id: 'pines', x: 300, y: 200, r: 120, status: 'built', areaId: 'pines', name: 'Pines', line: '',
        camp: { x: 300, y: 200, color: CLAN_COLOURS.pines, mine: true, ally: false } }],
      river: [[0, 0], [10, 10], [20, 0]], lake: [[0, 0], [10, 10], [20, 0]], pond: { x: 0, y: 0, r: 1 },
      paths: {}, bridge: [[0, 0], [1, 1]], island: { status: 'soon', outline: [[0, 0], [1, 1], [2, 0]], name: 'i', line: '' },
      star: { x: 0, y: 0 },
    });
    const g = html.slice(html.indexOf('<g class="tm-camp'));
    const order = ['tm-camp-ring-edge', 'tm-camp-ring"', 'tm-camp-badge', 'tm-camp-dome'].map((c) => g.indexOf(c));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(g).toContain(`stroke="${CAMP_MARK.mine}"`);
  });
});
